import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import multer from 'multer';
import { promises as fs } from 'fs';
import path from 'path';
import { 
  getAIMentorResponse, 
  generateJournalPrompts, 
  analyzePathfinderResults,
  generateDailyChallenges,
  generateDailyInsight
} from "./openai";
import { 
  insertPathfinderResultSchema, 
  insertJournalEntrySchema,
  insertCommunityPostSchema,
  insertCommunityCommentSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  setupAuth(app);

  // Sets up a function to check authentication
  const checkAuth = (req: any, res: any, next: any) => {
    console.log("[AUTH CHECK] Session:", req.session);
    console.log("[AUTH CHECK] Is authenticated:", req.isAuthenticated());
    console.log("[AUTH CHECK] User:", req.user);
    
    if (!req.isAuthenticated()) {
      console.log("[AUTH CHECK] Authentication failed, returning 401");
      return res.status(401).json({ message: "Unauthorized" });
    }
    next();
  };

  // Define MentorMode type
  type MentorMode = 'balanced' | 'guidance' | 'reflection' | 'action';
  
  // AI Mentor routes
  // Configure multer for memory storage (for processing files in-memory)
  const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
      fileSize: 5 * 1024 * 1024, // 5MB limit
    },
    fileFilter: (req, file, cb) => {
      // Accept only images
      if (file.mimetype.startsWith('image/')) {
        cb(null, true);
      } else {
        cb(new Error('Only image files are allowed'));
      }
    }
  });
  
  app.post("/api/mentor/chat", checkAuth, upload.single('image'), async (req, res) => {
    try {
      console.log("[AI MENTOR] Chat request received");
      console.log("[AI MENTOR] Request body:", req.body);
      console.log("[AI MENTOR] File:", req.file ? `${req.file.originalname} (${req.file.size} bytes)` : "No file uploaded");
      
      const userId = req.user!.id;
      const message = req.body.message;
      const mentorMode = req.body.mentorMode as MentorMode | undefined;
      
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }
      
      // Get conversation history or create new one
      let conversation = await storage.getAiConversationByUserId(userId);
      let messages = conversation?.messages || [];
      
      // Add user message to history
      messages.push({ role: "user", content: message });
      
      // Setup options for AI response
      const options: any = {};
      
      // Add mentor mode if specified
      if (mentorMode) {
        options.mentorMode = mentorMode;
      }
      
      // Handle image if uploaded
      if (req.file) {
        const imageBase64 = req.file.buffer.toString('base64');
        options.imageBase64 = imageBase64;
      }
      
      // We need to limit the number of messages to avoid context limits
      // Keep only the last 10 messages for the API call
      const recentMessages = messages.slice(-10);
      
      // Get AI response with options
      const aiResponse = await getAIMentorResponse(recentMessages, options);
      
      // Add AI response to history
      messages.push({ role: "assistant", content: aiResponse });
      
      // Save updated conversation
      await storage.createOrUpdateAiConversation({
        userId,
        messages
      });
      
      res.json({ message: aiResponse });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error processing chat request" });
    }
  });
  
  app.get("/api/mentor/conversation", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const conversation = await storage.getAiConversationByUserId(userId);
      
      res.json({ messages: conversation?.messages || [] });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving conversation" });
    }
  });
  
  app.delete("/api/mentor/conversation", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Create a new empty conversation to replace the existing one
      await storage.createOrUpdateAiConversation({
        userId,
        messages: []
      });
      
      res.status(200).json({ success: true });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error clearing conversation" });
    }
  });
  
  // Pathfinder routes
  app.post("/api/pathfinder/analyze", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { answers } = req.body;
      
      if (!answers) {
        return res.status(400).json({ message: "Quiz answers are required" });
      }
      
      // Analyze the results
      const analysis = await analyzePathfinderResults(answers);
      
      // Save the results
      const pathfinderResult = await storage.createPathfinderResult({
        userId,
        strengthsData: analysis.strengthsData,
        suggestedPaths: analysis.suggestedPaths
      });
      
      // If this is first time completing, unlock achievement
      const achievements = await storage.getAchievements();
      const selfDiscoveryAchievement = achievements.find(a => a.title === "Self-Discovery Pioneer");
      
      if (selfDiscoveryAchievement) {
        await storage.unlockAchievement({
          userId,
          achievementId: selfDiscoveryAchievement.id
        });
      }
      
      // Update user's journey stage if needed
      const user = await storage.getUser(userId);
      if (user && user.journeyStage === "calling") {
        await storage.updateUserJourneyStage(userId, "illumination");
      }
      
      res.json({ 
        result: pathfinderResult,
        insight: analysis.insight
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error analyzing pathfinder results" });
    }
  });
  
  app.get("/api/pathfinder/results", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const results = await storage.getPathfinderResultByUserId(userId);
      
      res.json({ results });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving pathfinder results" });
    }
  });
  
  // Journal routes
  app.post("/api/journal", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const journalData = insertJournalEntrySchema.parse({
        ...req.body,
        userId
      });
      
      const entry = await storage.createJournalEntry(journalData);
      
      // Check if this completes a quest
      const userQuests = await storage.getUserQuests(userId);
      const journalQuest = userQuests.find(uq => 
        !uq.completed && 
        uq.quest.title.toLowerCase().includes("journal")
      );
      
      if (journalQuest) {
        await storage.completeUserQuest(userId, journalQuest.questId);
      }
      
      // Check for journaling streak achievement
      const journalEntries = await storage.getUserJournalEntries(userId);
      if (journalEntries.length >= 5) {
        const achievements = await storage.getAchievements();
        const journalerAchievement = achievements.find(a => a.title === "Consistent Journaler");
        
        if (journalerAchievement) {
          await storage.unlockAchievement({
            userId,
            achievementId: journalerAchievement.id
          });
        }
      }
      
      res.status(201).json({ entry });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error creating journal entry" });
    }
  });
  
  app.get("/api/journal", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const entries = await storage.getUserJournalEntries(userId);
      
      res.json({ entries });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving journal entries" });
    }
  });
  
  app.get("/api/journal/prompts", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const userContext = `I am currently at the ${user.journeyStage} stage of my self-discovery journey. My level is ${user.level}.`;
      const prompts = await generateJournalPrompts(userContext);
      
      res.json({ prompts });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error generating journal prompts" });
    }
  });
  
  app.put("/api/journal/:id", checkAuth, async (req, res) => {
    try {
      const entryId = parseInt(req.params.id);
      const { content, title } = req.body;
      
      if (!content || !title) {
        return res.status(400).json({ message: "Content and title are required" });
      }
      
      const entry = await storage.getJournalEntryById(entryId);
      
      if (!entry) {
        return res.status(404).json({ message: "Journal entry not found" });
      }
      
      if (entry.userId !== req.user!.id) {
        return res.status(403).json({ message: "Unauthorized access to journal entry" });
      }
      
      const updatedEntry = await storage.updateJournalEntry(entryId, content, title);
      
      res.json({ entry: updatedEntry });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error updating journal entry" });
    }
  });
  
  // Quest routes
  app.get("/api/quests", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const userQuests = await storage.getUserQuests(userId);
      
      res.json({ quests: userQuests });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving quests" });
    }
  });
  
  app.post("/api/quests/generate", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Generate new daily quests
      const userContext = `I am currently at the ${user.journeyStage} stage of my self-discovery journey. My level is ${user.level}.`;
      const challenges = await generateDailyChallenges(userContext);
      
      // Create the quests
      const createdQuests = [];
      for (const challenge of challenges) {
        const quest = await storage.createQuest(challenge);
        const userQuest = await storage.assignQuestToUser({
          userId,
          questId: quest.id,
          completed: false
        });
        
        createdQuests.push({
          ...userQuest,
          quest
        });
      }
      
      res.json({ quests: createdQuests });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error generating quests" });
    }
  });
  
  app.post("/api/quests/:id/complete", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const questId = parseInt(req.params.id);
      
      const completedQuest = await storage.completeUserQuest(userId, questId);
      const quest = await storage.getQuestById(questId);
      
      if (!quest) {
        return res.status(404).json({ message: "Quest not found" });
      }
      
      res.json({ 
        quest: completedQuest,
        xpEarned: quest.xpReward
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error completing quest" });
    }
  });
  
  // Achievement routes
  app.get("/api/achievements", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const userAchievements = await storage.getUserAchievements(userId);
      const allAchievements = await storage.getAchievements();
      
      // Map achievements to show which ones are unlocked
      const achievements = allAchievements.map(achievement => {
        const isUnlocked = userAchievements.some(ua => ua.achievementId === achievement.id);
        return {
          ...achievement,
          unlocked: isUnlocked,
          unlockedAt: isUnlocked 
            ? userAchievements.find(ua => ua.achievementId === achievement.id)?.unlockedAt 
            : null
        };
      });
      
      res.json({ achievements });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving achievements" });
    }
  });
  
  app.get("/api/user/achievements", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const userAchievements = await storage.getUserAchievements(userId);
      
      res.json({ userAchievements });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving user achievements" });
    }
  });
  
  // User progress routes
  app.get("/api/user/progress", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user data
      const user = await storage.getUser(userId);
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Get pathfinder results
      const pathfinderResult = await storage.getPathfinderResultByUserId(userId);
      
      // Get quest completion stats
      const userQuests = await storage.getUserQuests(userId);
      const completedQuests = userQuests.filter(uq => uq.completed);
      
      // Get achievements
      const userAchievements = await storage.getUserAchievements(userId);
      
      res.json({
        level: user.level,
        xp: user.xp,
        journeyStage: user.journeyStage,
        strengthsData: pathfinderResult?.strengthsData,
        questStats: {
          total: userQuests.length,
          completed: completedQuests.length
        },
        achievementStats: {
          total: (await storage.getAchievements()).length,
          unlocked: userAchievements.length
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving user progress" });
    }
  });
  
  // Daily insight route
  app.get("/api/daily-insight", checkAuth, async (req, res) => {
    try {
      const insight = await generateDailyInsight();
      res.json(insight);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error generating daily insight" });
    }
  });
  
  // Community routes
  app.get("/api/community/posts", checkAuth, async (req, res) => {
    try {
      const posts = await storage.getCommunityPosts();
      res.json({ posts });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving community posts" });
    }
  });
  
  app.post("/api/community/posts", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const postData = insertCommunityPostSchema.parse({
        ...req.body,
        userId
      });
      
      const post = await storage.createCommunityPost(postData);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check for community contribution achievement
      const achievements = await storage.getAchievements();
      const communityAchievement = achievements.find(a => a.title === "Community Contributor");
      
      if (communityAchievement) {
        await storage.unlockAchievement({
          userId,
          achievementId: communityAchievement.id
        });
      }
      
      res.status(201).json({ 
        post: {
          ...post,
          user: {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            profileImageUrl: user.profileImageUrl
          }
        } 
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error creating community post" });
    }
  });
  
  app.get("/api/community/posts/:id", checkAuth, async (req, res) => {
    try {
      const postId = parseInt(req.params.id);
      const post = await storage.getCommunityPostById(postId);
      
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      
      const comments = await storage.getCommentsByPostId(postId);
      
      res.json({ 
        post,
        comments
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving post" });
    }
  });
  
  app.post("/api/community/posts/:id/comments", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const postId = parseInt(req.params.id);
      
      // Verify post exists
      const post = await storage.getCommunityPostById(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      
      const commentData = insertCommunityCommentSchema.parse({
        ...req.body,
        userId,
        postId
      });
      
      const comment = await storage.createCommunityComment(commentData);
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      res.status(201).json({ 
        comment: {
          ...comment,
          user: {
            id: user.id,
            username: user.username,
            displayName: user.displayName,
            profileImageUrl: user.profileImageUrl
          }
        } 
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error creating comment" });
    }
  });
  
  app.post("/api/community/posts/:id/like", checkAuth, async (req, res) => {
    try {
      const postId = parseInt(req.params.id);
      
      // Verify post exists
      const post = await storage.getCommunityPostById(postId);
      if (!post) {
        return res.status(404).json({ message: "Post not found" });
      }
      
      const updatedPost = await storage.likeCommunityPost(postId);
      
      res.json({ likes: updatedPost.likes });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error liking post" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
