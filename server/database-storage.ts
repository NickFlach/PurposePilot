import session from "express-session";
import connectPg from "connect-pg-simple";
import { eq, and, desc, asc } from "drizzle-orm";
import { 
  User, InsertUser, users,
  PathfinderResult, InsertPathfinderResult, pathfinderResults,
  Quest, InsertQuest, quests,
  UserQuest, InsertUserQuest, userQuests,
  Achievement, InsertAchievement, achievements,
  UserAchievement, InsertUserAchievement, userAchievements,
  JournalEntry, InsertJournalEntry, journalEntries,
  AiConversation, InsertAiConversation, aiConversations,
  CommunityPost, InsertCommunityPost, communityPosts,
  CommunityComment, InsertCommunityComment, communityComments,
  SubscriptionPlan, InsertSubscriptionPlan, subscriptionPlans,
  UserSubscription, InsertUserSubscription, userSubscriptions,
} from "@shared/schema";
import { IStorage } from "./storage";
import { pool, db } from "./db";

// Session store for PostgreSQL
const PostgresStore = connectPg(session);

// Database storage implementation
export class DatabaseStorage implements IStorage {
  sessionStore: any; // Using any type for sessionStore to avoid TypeScript issues
  
  constructor() {
    this.sessionStore = new PostgresStore({
      pool,
      createTableIfMissing: true,
    });

    // Initialize with sample data after database is set up
    this.initializeData().catch(console.error);
  }
  
  private async initializeData() {
    try {
      // Check if we have any users first
      const existingUsers = await db.select().from(users).limit(1);
      
      if (existingUsers.length === 0) {
        console.log("Initializing database with sample data...");
        
        // Create some quests
        await this.createQuest({
          title: 'Daily reflection journal entry',
          description: 'Write about a time you felt truly confident',
          xpReward: 15,
          isDaily: true,
          questType: 'reflection'
        });
        
        await this.createQuest({
          title: 'Complete strengths assessment',
          description: 'Finish Part 2 of the Pathfinder Quiz',
          xpReward: 25,
          isDaily: true,
          questType: 'assessment'
        });
        
        await this.createQuest({
          title: 'Connect with a mentor',
          description: 'Reach out to one community mentor',
          xpReward: 30,
          isDaily: true,
          questType: 'social'
        });
        
        // Create some achievements
        await this.createAchievement({
          title: 'Self-Discovery Pioneer',
          description: 'Completed your first full self-assessment',
          icon: 'lightbulb',
          xpReward: 50,
          achievementType: 'assessment'
        });
        
        await this.createAchievement({
          title: 'Consistent Journaler',
          description: 'Maintained a 5-day journaling streak',
          icon: 'book-open',
          xpReward: 35,
          achievementType: 'journal'
        });
        
        await this.createAchievement({
          title: 'Community Contributor',
          description: 'Participated in your first group discussion',
          icon: 'users',
          xpReward: 25,
          achievementType: 'social'
        });
        
        console.log("Sample data initialized successfully!");
      }
    } catch (error) {
      console.error("Error initializing database:", error);
    }
  }
  
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id));
    return result[0];
  }
  
  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username));
    return result[0];
  }
  
  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email));
    return result[0];
  }
  
  async createUser(insertUser: InsertUser): Promise<User> {
    const result = await db.insert(users).values({
      ...insertUser,
      level: 1,
      xp: 0,
      journeyStage: 'calling',
      profileImageUrl: null
    }).returning();
    return result[0];
  }
  
  async updateUserXP(userId: number, xpAmount: number): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    const newXp = user.xp + xpAmount;
    const newLevel = 1 + Math.floor(newXp / 100);
    
    const result = await db
      .update(users)
      .set({ 
        xp: newXp,
        level: newLevel > user.level ? newLevel : user.level 
      })
      .where(eq(users.id, userId))
      .returning();
    
    return result[0];
  }
  
  async updateUserJourneyStage(userId: number, stage: string): Promise<User> {
    const result = await db
      .update(users)
      .set({ journeyStage: stage })
      .where(eq(users.id, userId))
      .returning();
    
    return result[0];
  }
  
  async updateUser(userId: number, updates: Partial<User>): Promise<User> {
    const result = await db
      .update(users)
      .set(updates)
      .where(eq(users.id, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    return result[0];
  }
  
  // Pathfinder results methods
  async createPathfinderResult(insertResult: InsertPathfinderResult): Promise<PathfinderResult> {
    // Create a properly typed value for insertion
    // Using an array syntax for .values() to match expected type
    const result = await db
      .insert(pathfinderResults)
      .values([{
        userId: insertResult.userId,
        strengthsData: insertResult.strengthsData || null,
        suggestedPaths: Array.isArray(insertResult.suggestedPaths) ? insertResult.suggestedPaths : null
      }])
      .returning();
    
    return result[0];
  }
  
  async getPathfinderResultByUserId(userId: number): Promise<PathfinderResult | undefined> {
    const result = await db
      .select()
      .from(pathfinderResults)
      .where(eq(pathfinderResults.userId, userId));
    
    return result[0];
  }
  
  // Quest methods
  async createQuest(insertQuest: InsertQuest): Promise<Quest> {
    const result = await db
      .insert(quests)
      .values(insertQuest)
      .returning();
    
    return result[0];
  }
  
  async getQuests(): Promise<Quest[]> {
    return db.select().from(quests);
  }
  
  async getDailyQuests(): Promise<Quest[]> {
    return db
      .select()
      .from(quests)
      .where(eq(quests.isDaily, true));
  }
  
  async getQuestById(id: number): Promise<Quest | undefined> {
    const result = await db
      .select()
      .from(quests)
      .where(eq(quests.id, id));
    
    return result[0];
  }
  
  // User quest methods
  async assignQuestToUser(insertUserQuest: InsertUserQuest): Promise<UserQuest> {
    const result = await db
      .insert(userQuests)
      .values({
        ...insertUserQuest,
        completed: false,
        completedAt: null,
        assignedAt: new Date()
      })
      .returning();
    
    return result[0];
  }
  
  async getUserQuests(userId: number): Promise<(UserQuest & { quest: Quest })[]> {
    const userQuestsResult = await db
      .select()
      .from(userQuests)
      .where(eq(userQuests.userId, userId));
    
    const results = [];
    
    for (const userQuest of userQuestsResult) {
      const quest = await this.getQuestById(userQuest.questId);
      if (quest) {
        results.push({
          ...userQuest,
          quest
        });
      }
    }
    
    return results;
  }
  
  async completeUserQuest(userId: number, questId: number): Promise<UserQuest> {
    const result = await db
      .update(userQuests)
      .set({ 
        completed: true, 
        completedAt: new Date() 
      })
      .where(
        and(
          eq(userQuests.userId, userId),
          eq(userQuests.questId, questId)
        )
      )
      .returning();
    
    if (result.length === 0) {
      throw new Error(`UserQuest with userId ${userId} and questId ${questId} not found`);
    }
    
    // Award XP to the user
    const quest = await this.getQuestById(questId);
    if (quest) {
      await this.updateUserXP(userId, quest.xpReward);
    }
    
    return result[0];
  }
  
  // Achievement methods
  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const result = await db
      .insert(achievements)
      .values(insertAchievement)
      .returning();
    
    return result[0];
  }
  
  async getAchievements(): Promise<Achievement[]> {
    return db.select().from(achievements);
  }
  
  async getAchievementById(id: number): Promise<Achievement | undefined> {
    const result = await db
      .select()
      .from(achievements)
      .where(eq(achievements.id, id));
    
    return result[0];
  }
  
  // User achievement methods
  async unlockAchievement(insertUserAchievement: InsertUserAchievement): Promise<UserAchievement> {
    // Check if already unlocked
    const existing = await db
      .select()
      .from(userAchievements)
      .where(
        and(
          eq(userAchievements.userId, insertUserAchievement.userId),
          eq(userAchievements.achievementId, insertUserAchievement.achievementId)
        )
      );
      
    if (existing.length > 0) {
      return existing[0];
    }
    
    const result = await db
      .insert(userAchievements)
      .values({
        ...insertUserAchievement,
        unlockedAt: new Date()
      })
      .returning();
    
    // Award XP to the user
    const achievement = await this.getAchievementById(insertUserAchievement.achievementId);
    if (achievement) {
      await this.updateUserXP(insertUserAchievement.userId, achievement.xpReward);
    }
    
    return result[0];
  }
  
  async getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]> {
    const userAchievementsResult = await db
      .select()
      .from(userAchievements)
      .where(eq(userAchievements.userId, userId));
    
    const results = [];
    
    for (const userAchievement of userAchievementsResult) {
      const achievement = await this.getAchievementById(userAchievement.achievementId);
      if (achievement) {
        results.push({
          ...userAchievement,
          achievement
        });
      }
    }
    
    return results;
  }
  
  // Journal methods
  async createJournalEntry(insertEntry: InsertJournalEntry): Promise<JournalEntry> {
    const now = new Date();
    const result = await db
      .insert(journalEntries)
      .values({
        ...insertEntry,
        updatedAt: now
      })
      .returning();
    
    return result[0];
  }
  
  async getUserJournalEntries(userId: number): Promise<JournalEntry[]> {
    return db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.userId, userId))
      .orderBy(desc(journalEntries.createdAt)); // Newest first
  }
  
  async getJournalEntryById(id: number): Promise<JournalEntry | undefined> {
    const result = await db
      .select()
      .from(journalEntries)
      .where(eq(journalEntries.id, id));
    
    return result[0];
  }
  
  async updateJournalEntry(id: number, content: string, title: string): Promise<JournalEntry> {
    const result = await db
      .update(journalEntries)
      .set({ 
        content, 
        title, 
        updatedAt: new Date() 
      })
      .where(eq(journalEntries.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Journal entry with ID ${id} not found`);
    }
    
    return result[0];
  }
  
  // AI conversation methods
  async createOrUpdateAiConversation(insertConversation: InsertAiConversation): Promise<AiConversation> {
    // Check if user already has a conversation
    const existingConversation = await this.getAiConversationByUserId(insertConversation.userId);
    
    // Explicitly cast messages to the correct type with timestamp support
    const typedMessages: { role: string; content: string; timestamp?: string }[] = 
      Array.isArray(insertConversation.messages) 
        ? [...insertConversation.messages] // Create a new array to ensure proper typing
        : [];
    
    if (existingConversation) {
      // Update existing conversation
      const updateData: any = { 
        messages: typedMessages as any, // Type cast to avoid error
        updatedAt: new Date() 
      };
      
      // Add title if provided
      if (insertConversation.title) {
        updateData.title = insertConversation.title;
      }
      
      const result = await db
        .update(aiConversations)
        .set(updateData)
        .where(eq(aiConversations.id, existingConversation.id))
        .returning();
      
      return result[0];
    } else {
      // Create new conversation with properly typed data
      const insertData = {
        userId: insertConversation.userId,
        messages: typedMessages as any, // Type cast to avoid error
        title: insertConversation.title || "New Conversation"
      };
      
      const result = await db
        .insert(aiConversations)
        .values(insertData)
        .returning();
      
      return result[0];
    }
  }
  
  async getAiConversationByUserId(userId: number): Promise<AiConversation | undefined> {
    const result = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.userId, userId));
    
    return result[0];
  }
  
  // Community methods
  async createCommunityPost(insertPost: InsertCommunityPost): Promise<CommunityPost> {
    const now = new Date();
    const result = await db
      .insert(communityPosts)
      .values({
        ...insertPost,
        likes: 0,
        updatedAt: now
      })
      .returning();
    
    return result[0];
  }
  
  async getCommunityPosts(): Promise<(CommunityPost & { user: User })[]> {
    const posts = await db
      .select()
      .from(communityPosts)
      .orderBy(desc(communityPosts.createdAt)); // Newest first
    
    const results = [];
    
    for (const post of posts) {
      const user = await this.getUser(post.userId);
      if (user) {
        results.push({
          ...post,
          user
        });
      }
    }
    
    return results;
  }
  
  async getCommunityPostById(id: number): Promise<(CommunityPost & { user: User }) | undefined> {
    const result = await db
      .select()
      .from(communityPosts)
      .where(eq(communityPosts.id, id));
    
    if (result.length === 0) {
      return undefined;
    }
    
    const post = result[0];
    const user = await this.getUser(post.userId);
    
    if (!user) {
      throw new Error(`User with ID ${post.userId} not found`);
    }
    
    return { ...post, user };
  }
  
  async likeCommunityPost(id: number): Promise<CommunityPost> {
    const post = await this.getCommunityPostById(id);
    if (!post) {
      throw new Error(`Post with ID ${id} not found`);
    }
    
    const result = await db
      .update(communityPosts)
      .set({ likes: post.likes + 1 })
      .where(eq(communityPosts.id, id))
      .returning();
    
    return result[0];
  }
  
  // Comment methods
  async createCommunityComment(insertComment: InsertCommunityComment): Promise<CommunityComment> {
    const result = await db
      .insert(communityComments)
      .values(insertComment)
      .returning();
    
    return result[0];
  }
  
  async getCommentsByPostId(postId: number): Promise<(CommunityComment & { user: User })[]> {
    const comments = await db
      .select()
      .from(communityComments)
      .where(eq(communityComments.postId, postId))
      .orderBy(asc(communityComments.createdAt)); // Oldest first
    
    const results = [];
    
    for (const comment of comments) {
      const user = await this.getUser(comment.userId);
      if (user) {
        results.push({
          ...comment,
          user
        });
      }
    }
    
    return results;
  }
  
  // Subscription Plan methods
  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const result = await db
      .insert(subscriptionPlans)
      .values(plan)
      .returning();
    
    return result[0];
  }
  
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    return db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.active, true));
  }
  
  async getSubscriptionPlanById(id: number): Promise<SubscriptionPlan | undefined> {
    const result = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, id));
    
    return result[0];
  }
  
  async getSubscriptionPlanByTier(tier: string): Promise<SubscriptionPlan | undefined> {
    const result = await db
      .select()
      .from(subscriptionPlans)
      .where(and(
        eq(subscriptionPlans.tier, tier),
        eq(subscriptionPlans.active, true)
      ));
    
    return result[0];
  }
  
  // User Subscription methods
  async createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription> {
    const result = await db
      .insert(userSubscriptions)
      .values(subscription)
      .returning();
    
    // Update the user's subscription tier
    const plan = await this.getSubscriptionPlanById(subscription.planId);
    if (plan) {
      const user = await this.getUser(subscription.userId);
      if (user) {
        await db
          .update(users)
          .set({
            subscriptionTier: plan.tier,
            subscriptionStatus: 'active',
            subscriptionExpiresAt: subscription.currentPeriodEnd
          })
          .where(eq(users.id, subscription.userId));
      }
    }
    
    return result[0];
  }
  
  async getUserSubscriptionByUserId(userId: number): Promise<UserSubscription | undefined> {
    const result = await db
      .select()
      .from(userSubscriptions)
      .where(and(
        eq(userSubscriptions.userId, userId),
        eq(userSubscriptions.status, 'active')
      ));
    
    return result[0];
  }
  
  async updateUserSubscriptionStatus(id: number, status: string): Promise<UserSubscription> {
    const subscription = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.id, id));
    
    if (subscription.length === 0) {
      throw new Error(`Subscription with ID ${id} not found`);
    }
    
    const result = await db
      .update(userSubscriptions)
      .set({
        status: status,
        updatedAt: new Date()
      })
      .where(eq(userSubscriptions.id, id))
      .returning();
    
    // Update the user's subscription status
    if (result[0]) {
      await db
        .update(users)
        .set({
          subscriptionStatus: status,
          subscriptionTier: status !== 'active' ? 'free' : undefined
        })
        .where(eq(users.id, result[0].userId));
    }
    
    return result[0];
  }
  
  async updateStripeSubscriptionId(userId: number, stripeSubscriptionId: string): Promise<UserSubscription> {
    const subscription = await db
      .select()
      .from(userSubscriptions)
      .where(and(
        eq(userSubscriptions.userId, userId),
        eq(userSubscriptions.status, 'active')
      ));
    
    if (subscription.length === 0) {
      throw new Error(`Active subscription not found for user ${userId}`);
    }
    
    const result = await db
      .update(userSubscriptions)
      .set({
        stripeSubscriptionId: stripeSubscriptionId,
        updatedAt: new Date()
      })
      .where(eq(userSubscriptions.id, subscription[0].id))
      .returning();
    
    return result[0];
  }
  
  // Stripe methods
  async updateUserStripeInfo(userId: number, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const updateData: Partial<User> = {
      stripeCustomerId: stripeCustomerId
    };
    
    if (stripeSubscriptionId) {
      updateData.stripeSubscriptionId = stripeSubscriptionId;
    }
    
    const result = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, userId))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`User with ID ${userId} not found`);
    }
    
    return result[0];
  }
  
  async getUserSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string): Promise<UserSubscription | undefined> {
    const result = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.stripeSubscriptionId, stripeSubscriptionId));
    
    return result[0];
  }
  
  async updateUserSubscription(id: number, updates: Partial<UserSubscription>): Promise<UserSubscription> {
    const result = await db
      .update(userSubscriptions)
      .set(updates)
      .where(eq(userSubscriptions.id, id))
      .returning();
    
    if (result.length === 0) {
      throw new Error(`Subscription with ID ${id} not found`);
    }
    
    return result[0];
  }
}