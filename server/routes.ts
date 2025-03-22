import type { Express, Request, Response, NextFunction } from "express";
import { createServer, type Server } from "http";
import { z } from "zod";
import { storage } from "./storage";
import { setupAuth } from "./auth";
import multer from 'multer';
import { promises as fs } from 'fs';
import path from 'path';
import Stripe from 'stripe';
import { 
  getAIMentorResponse, 
  generateJournalPrompts, 
  analyzePathfinderResults,
  generateDailyChallenges,
  generateDailyInsight
} from "./openai";
import {
  processAgentRequest,
  extractInsightsFromConversation,
  generateConversationTitle
} from "./agent";
import { 
  insertPathfinderResultSchema, 
  insertJournalEntrySchema,
  insertCommunityPostSchema,
  insertCommunityCommentSchema
} from "@shared/schema";
import { registerSubscriptionRoutes } from "./subscription-routes";
import { mcpController, ActionContext } from "./mcp";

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
  
  // OpenAI Agent routes with enhanced context integration
  app.post("/api/agent/chat", checkAuth, async (req, res) => {
    try {
      console.log("[AGENT] Chat request received");
      
      const userId = req.user!.id;
      const { message, conversationId, includeContext = true } = req.body;
      
      if (!message) {
        return res.status(400).json({ message: "Message is required" });
      }
      
      // Get conversation history
      let conversation = await storage.getAiConversationByUserId(userId);
      let messages = conversation?.messages || [];
      
      if (typeof messages === 'string') {
        try {
          messages = JSON.parse(messages);
        } catch (err) {
          console.error("[AGENT] Error parsing messages:", err);
          messages = [];
        }
      }
      
      // Add timestamp to user message
      const userMessage = { 
        role: "user", 
        content: message,
        timestamp: new Date().toISOString()
      };
      
      // Process agent request with conversation history (limit to last 10 messages)
      const recentMessages = Array.isArray(messages) ? messages.slice(-10) : [];
      const agentResponse = await processAgentRequest(userId, message, recentMessages);
      
      // Add timestamp to assistant message
      const assistantMessage = {
        role: "assistant", 
        content: agentResponse.response,
        timestamp: new Date().toISOString()
      };
      
      // Add the new messages to the conversation array
      const updatedMessages = Array.isArray(messages) 
        ? [...messages, userMessage, assistantMessage]
        : [userMessage, assistantMessage];
      
      // Generate a title if this is a new conversation
      let title = conversation?.title || "New conversation";
      if (!conversation || !conversation.title) {
        try {
          title = await generateConversationTitle(userId, updatedMessages);
        } catch (err) {
          console.error("[AGENT] Error generating title:", err);
          title = "Conversation " + new Date().toLocaleDateString();
        }
      }
      
      // Update conversation in storage
      await storage.createOrUpdateAiConversation({
        userId,
        messages: JSON.stringify(updatedMessages),
        lastMessageAt: new Date(),
        title,
        ...(conversation?.id ? { id: conversation.id } : {})
      });
      
      // Extract insights from the conversation if appropriate
      const insights = updatedMessages.length >= 4 
        ? await extractInsightsFromConversation(userId, updatedMessages)
        : [];
      
      res.json({
        message: agentResponse.response,
        actions: agentResponse.actions || [],
        insights: insights || [],
        conversationId: conversation?.id || null,
        title
      });
    } catch (error) {
      console.error("[AGENT] Error:", error);
      res.status(500).json({ message: "Error processing agent chat" });
    }
  });
  
  app.get("/api/agent/goals", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.goals) {
        return res.json([]);
      }
      
      // Parse the goals
      const goals = journey.personalInsights.goals.map(goalStr => {
        try {
          return JSON.parse(goalStr);
        } catch (e) {
          return null;
        }
      }).filter(Boolean);
      
      res.json(goals);
    } catch (error) {
      console.error("[AGENT] Error fetching goals:", error);
      res.status(500).json({ message: "Error retrieving goals" });
    }
  });
  
  app.get("/api/agent/resources", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.resources) {
        return res.json([]);
      }
      
      // Parse the resources
      const resources = journey.personalInsights.resources.map(resourceStr => {
        try {
          return JSON.parse(resourceStr);
        } catch (e) {
          return null;
        }
      }).filter(Boolean);
      
      res.json(resources);
    } catch (error) {
      console.error("[AGENT] Error fetching resources:", error);
      res.status(500).json({ message: "Error retrieving resources" });
    }
  });
  
  app.get("/api/agent/reflections", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.reflections) {
        return res.json([]);
      }
      
      // Parse the reflections
      const reflections = journey.personalInsights.reflections.map(reflectionStr => {
        try {
          return JSON.parse(reflectionStr);
        } catch (e) {
          return null;
        }
      }).filter(Boolean);
      
      res.json(reflections);
    } catch (error) {
      console.error("[AGENT] Error fetching reflections:", error);
      res.status(500).json({ message: "Error retrieving reflections" });
    }
  });
  
  app.get("/api/agent/exercises", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.exercises) {
        return res.json([]);
      }
      
      // Parse the exercises
      const exercises = journey.personalInsights.exercises.map(exerciseStr => {
        try {
          return JSON.parse(exerciseStr);
        } catch (e) {
          return null;
        }
      }).filter(Boolean);
      
      res.json(exercises);
    } catch (error) {
      console.error("[AGENT] Error fetching exercises:", error);
      res.status(500).json({ message: "Error retrieving exercises" });
    }
  });
  
  app.get("/api/agent/insights", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.conversation_insights) {
        return res.json([]);
      }
      
      res.json(journey.personalInsights.conversation_insights);
    } catch (error) {
      console.error("[AGENT] Error fetching insights:", error);
      res.status(500).json({ message: "Error retrieving insights" });
    }
  });
  
  app.post("/api/agent/goals/complete", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { category, goal } = req.body;
      
      if (!category || !goal) {
        return res.status(400).json({ message: "Category and goal are required" });
      }
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.goals) {
        return res.status(404).json({ message: "No goals found" });
      }
      
      // Find the goal
      let updated = false;
      const updatedGoals = journey.personalInsights.goals.map(goalStr => {
        try {
          const goalObj = JSON.parse(goalStr);
          if (goalObj.category === category && goalObj.goal === goal) {
            updated = true;
            return JSON.stringify({
              ...goalObj,
              completed: true,
              completedAt: new Date().toISOString()
            });
          }
          return goalStr;
        } catch (e) {
          return goalStr;
        }
      });
      
      if (!updated) {
        return res.status(404).json({ message: "Goal not found" });
      }
      
      // Update the journey
      journey.personalInsights.goals = updatedGoals;
      await storage.updatePathfinderJourneyProgress(userId, {});
      
      res.json({ success: true });
    } catch (error) {
      console.error("[AGENT] Error completing goal:", error);
      res.status(500).json({ message: "Error completing goal" });
    }
  });
  
  app.post("/api/agent/resources/complete", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { category, focus } = req.body;
      
      if (!category || !focus) {
        return res.status(400).json({ message: "Category and focus are required" });
      }
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.resources) {
        return res.status(404).json({ message: "No resources found" });
      }
      
      // Find the resource
      let updated = false;
      const updatedResources = journey.personalInsights.resources.map(resourceStr => {
        try {
          const resourceObj = JSON.parse(resourceStr);
          if (resourceObj.category === category && resourceObj.focus === focus) {
            updated = true;
            return JSON.stringify({
              ...resourceObj,
              completed: true,
              completedAt: new Date().toISOString()
            });
          }
          return resourceStr;
        } catch (e) {
          return resourceStr;
        }
      });
      
      if (!updated) {
        return res.status(404).json({ message: "Resource not found" });
      }
      
      // Update the journey
      journey.personalInsights.resources = updatedResources;
      await storage.updatePathfinderJourneyProgress(userId, {});
      
      res.json({ success: true });
    } catch (error) {
      console.error("[AGENT] Error completing resource:", error);
      res.status(500).json({ message: "Error completing resource" });
    }
  });
  
  app.post("/api/agent/exercises/complete", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { type, instructions } = req.body;
      
      if (!type || !instructions) {
        return res.status(400).json({ message: "Type and instructions are required" });
      }
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (!journey?.personalInsights?.exercises) {
        return res.status(404).json({ message: "No exercises found" });
      }
      
      // Find the exercise
      let updated = false;
      const updatedExercises = journey.personalInsights.exercises.map(exerciseStr => {
        try {
          const exerciseObj = JSON.parse(exerciseStr);
          if (exerciseObj.type === type && exerciseObj.instructions.substring(0, 50) === instructions.substring(0, 50)) {
            updated = true;
            return JSON.stringify({
              ...exerciseObj,
              completed: true,
              completedAt: new Date().toISOString()
            });
          }
          return exerciseStr;
        } catch (e) {
          return exerciseStr;
        }
      });
      
      if (!updated) {
        return res.status(404).json({ message: "Exercise not found" });
      }
      
      // Update the journey
      journey.personalInsights.exercises = updatedExercises;
      await storage.updatePathfinderJourneyProgress(userId, {});
      
      res.json({ success: true });
    } catch (error) {
      console.error("[AGENT] Error completing exercise:", error);
      res.status(500).json({ message: "Error completing exercise" });
    }
  });
  
  // Extract insights API route
  app.post("/api/agent/extract-insights", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      
      // Get conversation history
      const conversation = await storage.getAiConversationByUserId(userId);
      
      if (!conversation || !conversation.messages) {
        return res.status(400).json({ message: "No conversation history found" });
      }
      
      let messages;
      if (typeof conversation.messages === 'string') {
        try {
          messages = JSON.parse(conversation.messages);
        } catch (err) {
          console.error("[AGENT] Error parsing messages:", err);
          return res.status(400).json({ message: "Error parsing conversation history" });
        }
      } else {
        messages = conversation.messages;
      }
      
      // Need at least a few messages for meaningful insights
      if (messages.length < 4) {
        return res.status(400).json({ message: "Not enough conversation history for insights" });
      }
      
      // Extract insights from the conversation
      const insights = await extractInsightsFromConversation(userId, messages);
      
      // Get user's journey
      const journey = await storage.getPathfinderJourneyByUserId(userId);
      
      if (journey && journey.personalInsights) {
        // Add insights to the journey if not already present
        if (!journey.personalInsights.conversation_insights) {
          journey.personalInsights.conversation_insights = [];
        }
        
        // Add new insights
        const newInsights = insights.filter(insight => 
          !journey.personalInsights.conversation_insights.includes(insight)
        );
        
        if (newInsights.length > 0) {
          journey.personalInsights.conversation_insights = [
            ...journey.personalInsights.conversation_insights,
            ...newInsights
          ];
          
          // Update the journey
          await storage.updatePathfinderJourneyProgress(userId, {});
          
          // Add XP for extracting insights
          await storage.updateUserXP(userId, 10 * newInsights.length);
        }
      }
      
      res.json({ insights });
    } catch (error) {
      console.error("[AGENT] Error extracting insights:", error);
      res.status(500).json({ message: "Error extracting insights" });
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

  // Initialize Stripe
  let stripe: Stripe | null = null;
  try {
    if (!process.env.STRIPE_SECRET_KEY) {
      console.error("Missing STRIPE_SECRET_KEY environment variable");
    } else {
      stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
        apiVersion: "2023-10-16",
      });
      console.log("Stripe initialized successfully");
    }
  } catch (error) {
    console.error("Error initializing Stripe:", error);
  }

  // Subscription Plan routes
  app.get("/api/subscription/plans", async (req, res) => {
    try {
      const plans = await storage.getSubscriptionPlans();
      res.json({ plans });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving subscription plans" });
    }
  });

  app.get("/api/subscription/current", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const subscription = await storage.getUserSubscriptionByUserId(userId);
      
      if (!subscription) {
        return res.json({ subscription: null });
      }
      
      const plan = await storage.getSubscriptionPlanById(subscription.planId);
      
      res.json({ 
        subscription: {
          ...subscription,
          plan
        }
      });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving current subscription" });
    }
  });

  // Create a Stripe Checkout Session for subscription
  app.post("/api/subscription/create-checkout-session", checkAuth, async (req, res) => {
    if (!stripe) {
      return res.status(500).json({ message: "Stripe is not initialized" });
    }
    
    try {
      const userId = req.user!.id;
      const { planId } = req.body;
      
      if (!planId) {
        return res.status(400).json({ message: "Plan ID is required" });
      }
      
      // Get plan from client-side data
      // Since we're using hard-coded plans on the client, we'll determine the price here
      let planName = '';
      let planDescription = '';
      let priceInCents = 0;
      
      switch (parseInt(planId)) {
        case 1: // Basic Plan
          planName = 'Basic Plan';
          planDescription = 'Essential tools for personal growth';
          priceInCents = 299;
          break;
        case 2: // AI Mentor Plan
          planName = 'AI Mentor Plan';
          planDescription = 'Personalized AI guidance for your journey';
          priceInCents = 1299;
          break;
        case 3: // Premium Plan
          planName = 'Premium Plan';
          planDescription = 'Complete experience with advanced growth tools';
          priceInCents = 3299;
          break;
        default:
          return res.status(404).json({ message: "Invalid plan ID" });
      }
      
      // Get or create Stripe customer
      let user = req.user!;
      let stripeCustomerId = user.stripeCustomerId;
      
      if (!stripeCustomerId) {
        // Create a new customer
        const customer = await stripe.customers.create({
          email: user.email || '',
          name: user.displayName || user.username,
          metadata: {
            userId: user.id.toString()
          }
        });
        
        stripeCustomerId = customer.id;
        
        // Update user with Stripe customer ID
        // Since we don't have updateUserStripeInfo, we'll handle this differently
        // This is a workaround since we're using hard-coded plans
      }
      
      // Create a checkout session
      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: planName,
                description: planDescription
              },
              unit_amount: priceInCents, // Already in cents
              recurring: {
                interval: "month"
              }
            },
            quantity: 1
          }
        ],
        mode: "subscription",
        success_url: `${req.headers.origin}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/subscription/cancel`,
        metadata: {
          userId: user.id.toString(),
          planId: planId.toString()
        }
      });
      
      res.json({ sessionId: session.id, url: session.url });
    } catch (error) {
      console.error("Stripe checkout error:", error);
      res.status(500).json({ message: "Error creating checkout session" });
    }
  });
  
  // Handle successful subscription
  app.get("/api/subscription/session", checkAuth, async (req, res) => {
    try {
      const { sessionId } = req.query;
      
      if (!sessionId || typeof sessionId !== 'string') {
        return res.status(400).json({ message: "Session ID is required" });
      }
      
      const session = await stripe.checkout.sessions.retrieve(sessionId, {
        expand: ['subscription', 'customer']
      });
      
      if (!session) {
        return res.status(404).json({ message: "Session not found" });
      }
      
      // Handle successful subscription setup
      if (session.status === 'complete' && session.subscription && session.metadata?.userId && session.metadata?.planId) {
        const userId = parseInt(session.metadata.userId);
        const planId = parseInt(session.metadata.planId);
        const subscriptionId = session.subscription as string;
        
        // Create or update user subscription
        const subscription = await storage.createUserSubscription({
          userId,
          planId,
          stripeSubscriptionId: subscriptionId,
          status: 'active',
          currentPeriodStart: new Date(),
          currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days from now
          cancelAtPeriodEnd: false
        });
        
        const plan = await storage.getSubscriptionPlanById(planId);
        
        res.json({ 
          success: true, 
          subscription: {
            ...subscription,
            plan
          }
        });
      } else {
        res.status(400).json({ message: "Invalid session status" });
      }
    } catch (error) {
      console.error("Subscription session error:", error);
      res.status(500).json({ message: "Error processing subscription" });
    }
  });
  
  // Cancel subscription
  app.post("/api/subscription/cancel", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const subscription = await storage.getUserSubscriptionByUserId(userId);
      
      if (!subscription || !subscription.stripeSubscriptionId) {
        return res.status(404).json({ message: "No active subscription found" });
      }
      
      // Cancel at period end in Stripe
      await stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true
      });
      
      // Update local subscription status
      const updatedSubscription = await storage.updateUserSubscriptionStatus(subscription.id, 'canceling');
      
      res.json({ success: true, subscription: updatedSubscription });
    } catch (error) {
      console.error("Subscription cancellation error:", error);
      res.status(500).json({ message: "Error canceling subscription" });
    }
  });
  
  // Create a Stripe Customer Portal session for subscription management
  app.post("/api/subscription/customer-portal", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user || !user.stripeCustomerId) {
        return res.status(404).json({ message: "No customer record found" });
      }
      
      // Create a billing portal session
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${req.headers.origin}/subscription`,
      });
      
      // Return the URL of the portal
      res.json({ url: session.url });
    } catch (error) {
      console.error("Customer portal session error:", error);
      res.status(500).json({ message: "Error creating customer portal session" });
    }
  });
  
  // Get user's billing history
  app.get("/api/subscription/billing-history", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user || !user.stripeCustomerId) {
        return res.status(404).json({ message: "No customer record found" });
      }
      
      // Get invoices from Stripe
      const invoices = await stripe.invoices.list({
        customer: user.stripeCustomerId,
        limit: 10,
      });
      
      // Format the response
      const billingHistory = invoices.data.map(invoice => ({
        id: invoice.id,
        amountPaid: invoice.amount_paid / 100, // Convert from cents to dollars
        currency: invoice.currency,
        status: invoice.status,
        created: new Date(invoice.created * 1000), // Convert from unix timestamp
        periodStart: new Date(invoice.period_start * 1000),
        periodEnd: new Date(invoice.period_end * 1000),
        receiptUrl: invoice.hosted_invoice_url,
        pdfUrl: invoice.invoice_pdf,
      }));
      
      res.json({ billingHistory });
    } catch (error) {
      console.error("Billing history error:", error);
      res.status(500).json({ message: "Error retrieving billing history" });
    }
  });

  // MCP (Model-Controlled Process) routes
  app.post("/api/mcp/course/search", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { query, platform, filters } = req.body;
      
      if (!query) {
        return res.status(400).json({ message: "Search query is required" });
      }
      
      const actionContext: ActionContext = {
        userId,
        preferences: { platform }
      };
      
      const parameters = {
        query,
        platform: platform || 'all',
        filters: filters || {}
      };
      
      const result = await mcpController.executeAction(
        'course',
        'search',
        actionContext,
        parameters
      );
      
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error searching courses" });
    }
  });
  
  app.get("/api/mcp/course/:platform/:id", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { platform, id } = req.params;
      
      if (!platform || !id) {
        return res.status(400).json({ message: "Platform and course ID are required" });
      }
      
      const actionContext: ActionContext = {
        userId
      };
      
      const parameters = {
        platform,
        courseId: id
      };
      
      const result = await mcpController.executeAction(
        'course',
        'details',
        actionContext,
        parameters
      );
      
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving course details" });
    }
  });
  
  app.post("/api/mcp/course/register", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { courseId, platform, authTokens } = req.body;
      
      if (!courseId || !platform) {
        return res.status(400).json({ message: "Course ID and platform are required" });
      }
      
      const actionContext: ActionContext = {
        userId,
        authTokens
      };
      
      const parameters = {
        courseId,
        platform
      };
      
      const result = await mcpController.executeAction(
        'course',
        'register',
        actionContext,
        parameters
      );
      
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error registering for course" });
    }
  });
  
  app.get("/api/mcp/course/progress/:platform/:id", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { platform, id } = req.params;
      const { authTokens } = req.query;
      
      if (!platform || !id) {
        return res.status(400).json({ message: "Platform and course ID are required" });
      }
      
      const actionContext: ActionContext = {
        userId,
        authTokens: authTokens ? JSON.parse(authTokens as string) : undefined
      };
      
      const parameters = {
        courseId: id,
        platform
      };
      
      const result = await mcpController.executeAction(
        'course',
        'progress',
        actionContext,
        parameters
      );
      
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving course progress" });
    }
  });
  
  app.post("/api/mcp/course/complete", checkAuth, async (req, res) => {
    try {
      const userId = req.user!.id;
      const { courseId, platform, completionData, authTokens } = req.body;
      
      if (!courseId || !platform) {
        return res.status(400).json({ message: "Course ID and platform are required" });
      }
      
      const actionContext: ActionContext = {
        userId,
        authTokens
      };
      
      const parameters = {
        courseId,
        platform,
        completionData
      };
      
      const result = await mcpController.executeAction(
        'course',
        'complete',
        actionContext,
        parameters
      );
      
      res.json(result);
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error marking course as complete" });
    }
  });

  // Register subscription routes
  registerSubscriptionRoutes(app);
  
  const httpServer = createServer(app);

  return httpServer;
}
