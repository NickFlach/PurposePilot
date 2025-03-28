import { 
  User, InsertUser, 
  PathfinderResult, InsertPathfinderResult,
  PathfinderJourney, InsertPathfinderJourney,
  Quest, InsertQuest, 
  UserQuest, InsertUserQuest,
  Achievement, InsertAchievement,
  UserAchievement, InsertUserAchievement,
  JournalEntry, InsertJournalEntry,
  AiConversation, InsertAiConversation,
  CommunityPost, InsertCommunityPost,
  CommunityComment, InsertCommunityComment,
  SubscriptionPlan, InsertSubscriptionPlan,
  UserSubscription, InsertUserSubscription
} from "@shared/schema";
import session from "express-session";
import createMemoryStore from "memorystore";

const MemoryStore = createMemoryStore(session);

export interface IStorage {
  // User methods
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUser(userId: number, updates: Partial<User>): Promise<User>;
  updateUserXP(userId: number, xpAmount: number): Promise<User>;
  updateUserJourneyStage(userId: number, stage: string): Promise<User>;
  
  // Pathfinder results methods
  createPathfinderResult(result: InsertPathfinderResult): Promise<PathfinderResult>;
  getPathfinderResultByUserId(userId: number): Promise<PathfinderResult | undefined>;
  getPathfinderResultsByUserIdAndType(userId: number, assessmentType: string): Promise<PathfinderResult[]>;
  getLatestPathfinderResultByUserIdAndType(userId: number, assessmentType: string): Promise<PathfinderResult | undefined>;
  updatePathfinderResultCompletionCount(id: number): Promise<PathfinderResult>;
  
  // Pathfinder journey methods
  createPathfinderJourney(journey: InsertPathfinderJourney): Promise<PathfinderJourney>;
  getPathfinderJourneyByUserId(userId: number): Promise<PathfinderJourney | undefined>;
  updatePathfinderJourneyStage(userId: number, stage: string): Promise<PathfinderJourney>;
  updatePathfinderJourneyProgress(userId: number, stageProgress: Record<string, number>): Promise<PathfinderJourney>;
  addCompletedAssessment(userId: number, assessmentType: string): Promise<PathfinderJourney>;
  updateGrowthTrajectory(userId: number, metric: string, value: number): Promise<PathfinderJourney>;
  addPersonalInsight(userId: number, category: string, insight: string): Promise<PathfinderJourney>;
  
  // Quest methods
  createQuest(quest: InsertQuest): Promise<Quest>;
  getQuests(): Promise<Quest[]>;
  getDailyQuests(): Promise<Quest[]>;
  getQuestById(id: number): Promise<Quest | undefined>;
  
  // User quest methods
  assignQuestToUser(userQuest: InsertUserQuest): Promise<UserQuest>;
  getUserQuests(userId: number): Promise<(UserQuest & { quest: Quest })[]>;
  completeUserQuest(userId: number, questId: number): Promise<UserQuest>;
  
  // Achievement methods
  createAchievement(achievement: InsertAchievement): Promise<Achievement>; 
  getAchievements(): Promise<Achievement[]>;
  getAchievementById(id: number): Promise<Achievement | undefined>;
  
  // User achievement methods
  unlockAchievement(userAchievement: InsertUserAchievement): Promise<UserAchievement>;
  getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]>;
  
  // Journal methods
  createJournalEntry(entry: InsertJournalEntry): Promise<JournalEntry>;
  getUserJournalEntries(userId: number): Promise<JournalEntry[]>;
  getJournalEntryById(id: number): Promise<JournalEntry | undefined>;
  updateJournalEntry(id: number, content: string, title: string): Promise<JournalEntry>;
  
  // AI conversation methods
  createOrUpdateAiConversation(conversation: InsertAiConversation): Promise<AiConversation>;
  getAiConversationByUserId(userId: number): Promise<AiConversation | undefined>;
  
  // Community methods
  createCommunityPost(post: InsertCommunityPost): Promise<CommunityPost>;
  getCommunityPosts(): Promise<(CommunityPost & { user: User })[]>;
  getCommunityPostById(id: number): Promise<(CommunityPost & { user: User }) | undefined>;
  likeCommunityPost(id: number): Promise<CommunityPost>;
  
  // Comment methods
  createCommunityComment(comment: InsertCommunityComment): Promise<CommunityComment>;
  getCommentsByPostId(postId: number): Promise<(CommunityComment & { user: User })[]>;
  
  // Subscription Plan methods
  createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan>;
  getSubscriptionPlans(): Promise<SubscriptionPlan[]>;
  getSubscriptionPlanById(id: number): Promise<SubscriptionPlan | undefined>;
  getSubscriptionPlanByTier(tier: string): Promise<SubscriptionPlan | undefined>;
  
  // User Subscription methods
  createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription>;
  getUserSubscriptionByUserId(userId: number): Promise<UserSubscription | undefined>;
  updateUserSubscriptionStatus(id: number, status: string): Promise<UserSubscription>;
  updateStripeSubscriptionId(userId: number, stripeSubscriptionId: string): Promise<UserSubscription>;
  
  // Stripe methods
  updateUserStripeInfo(userId: number, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User>;
  getUserSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string): Promise<UserSubscription | undefined>;
  updateUserSubscription(id: number, updates: Partial<UserSubscription>): Promise<UserSubscription>;
  
  // Session store
  sessionStore: any; // Using 'any' type to fix type issues
}

export class MemStorage implements IStorage {
  private users: Map<number, User>;
  private pathfinderResults: Map<number, PathfinderResult>;
  private pathfinderJourneys: Map<number, PathfinderJourney>;
  private quests: Map<number, Quest>;
  private userQuests: Map<number, UserQuest>;
  private achievements: Map<number, Achievement>;
  private userAchievements: Map<number, UserAchievement>;
  private journalEntries: Map<number, JournalEntry>;
  private aiConversations: Map<number, AiConversation>;
  private communityPosts: Map<number, CommunityPost>;
  private communityComments: Map<number, CommunityComment>;
  private subscriptionPlans: Map<number, SubscriptionPlan>;
  private userSubscriptions: Map<number, UserSubscription>;
  
  sessionStore: any;
  currentUserId: number;
  currentPathfinderResultId: number;
  currentPathfinderJourneyId: number;
  currentQuestId: number;
  currentUserQuestId: number;
  currentAchievementId: number;
  currentUserAchievementId: number;
  currentJournalEntryId: number;
  currentAiConversationId: number;
  currentCommunityPostId: number;
  currentCommunityCommentId: number;
  currentSubscriptionPlanId: number;
  currentUserSubscriptionId: number;

  constructor() {
    this.users = new Map();
    this.pathfinderResults = new Map();
    this.pathfinderJourneys = new Map();
    this.quests = new Map();
    this.userQuests = new Map();
    this.achievements = new Map();
    this.userAchievements = new Map();
    this.journalEntries = new Map();
    this.aiConversations = new Map();
    this.communityPosts = new Map();
    this.communityComments = new Map();
    this.subscriptionPlans = new Map();
    this.userSubscriptions = new Map();
    
    this.sessionStore = new MemoryStore({
      checkPeriod: 86400000, // 24h, clear expired sessions
    });
    
    this.currentUserId = 1;
    this.currentPathfinderResultId = 1;
    this.currentPathfinderJourneyId = 1;
    this.currentQuestId = 1;
    this.currentUserQuestId = 1;
    this.currentAchievementId = 1;
    this.currentUserAchievementId = 1;
    this.currentJournalEntryId = 1;
    this.currentAiConversationId = 1;
    this.currentCommunityPostId = 1;
    this.currentCommunityCommentId = 1;
    this.currentSubscriptionPlanId = 1;
    this.currentUserSubscriptionId = 1;
    
    this.initializeData();
  }
  
  // Initialize sample quests and achievements
  private async initializeData() {
    // Create some quests
    const quests = [
      {
        title: 'Daily reflection journal entry',
        description: 'Write about a time you felt truly confident',
        xpReward: 15,
        isDaily: true,
        questType: 'reflection'
      },
      {
        title: 'Complete strengths assessment',
        description: 'Finish Part 2 of the Pathfinder Quiz',
        xpReward: 25,
        isDaily: true,
        questType: 'assessment'
      },
      {
        title: 'Connect with a mentor',
        description: 'Reach out to one community mentor',
        xpReward: 30,
        isDaily: true,
        questType: 'social'
      }
    ];
    
    quests.forEach(quest => {
      this.createQuest(quest);
    });
    
    // Create some achievements
    const achievements = [
      {
        title: 'Self-Discovery Pioneer',
        description: 'Completed your first full self-assessment',
        icon: 'lightbulb',
        xpReward: 50,
        achievementType: 'assessment'
      },
      {
        title: 'Consistent Journaler',
        description: 'Maintained a 5-day journaling streak',
        icon: 'book-open',
        xpReward: 35,
        achievementType: 'journal'
      },
      {
        title: 'Community Contributor',
        description: 'Participated in your first group discussion',
        icon: 'users',
        xpReward: 25,
        achievementType: 'social'
      }
    ];
    
    achievements.forEach(achievement => {
      this.createAchievement(achievement);
    });
    
    // Initialize subscription plans
    const plans = [
      {
        name: 'basic',
        displayName: 'Basic Plan',
        description: 'Access to basic app features including journaling, pathfinder, and community.',
        price: 200, // $2.00 in cents
        stripePriceId: 'price_basic',
        features: [
          'Journaling feature',
          'Pathfinder self-assessments',
          'Community access'
        ],
        tier: 'basic',
        active: true
      },
      {
        name: 'mentor',
        displayName: 'AI Mentor Plan',
        description: 'All basic features plus full access to AI Mentor capabilities.',
        price: 1200, // $12.00 in cents
        stripePriceId: 'price_mentor',
        features: [
          'All Basic Plan features',
          'Unlimited AI Mentor conversations',
          'Personalized guidance',
          'Growth tracking analytics'
        ],
        tier: 'mentor',
        active: true
      },
      {
        name: 'premium',
        displayName: 'Premium Plan',
        description: 'All features from both previous tiers plus full access to AI Agent advanced capabilities.',
        price: 3200, // $32.00 in cents
        stripePriceId: 'price_premium',
        features: [
          'All AI Mentor Plan features',
          'Advanced AI Agent features',
          'Personalized goal setting',
          'Custom growth exercises',
          'Priority support'
        ],
        tier: 'premium',
        active: true
      }
    ];
    
    for (const plan of plans) {
      await this.createSubscriptionPlan(plan);
    }
  }
  
  // User methods
  async getUser(id: number): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }
  
  async getUserByEmail(email: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.email === email,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = this.currentUserId++;
    const user: User = { 
      ...insertUser, 
      id,
      level: 1,
      xp: 0,
      journeyStage: 'calling',
      profileImageUrl: null,
      createdAt: new Date(),
      subscriptionTier: 'free',
      stripeCustomerId: null,
      stripeSubscriptionId: null,
      subscriptionStatus: 'inactive',
      subscriptionExpiresAt: null
    };
    this.users.set(id, user);
    return user;
  }
  
  async updateUserXP(userId: number, xpAmount: number): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    user.xp += xpAmount;
    
    // Simple leveling logic (level = 1 + floor(xp/100))
    const newLevel = 1 + Math.floor(user.xp / 100);
    if (newLevel > user.level) {
      user.level = newLevel;
    }
    
    this.users.set(userId, user);
    return user;
  }
  
  async updateUserJourneyStage(userId: number, stage: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    user.journeyStage = stage;
    this.users.set(userId, user);
    return user;
  }
  
  async updateUser(userId: number, updates: Partial<User>): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    // Apply all updates to user object
    Object.assign(user, updates);
    
    this.users.set(userId, user);
    return user;
  }
  
  // Pathfinder methods
  private ensureSuggestedPaths(paths: any): string[] | null {
    if (!paths) return null;
    if (Array.isArray(paths)) {
      return paths.map(p => String(p));
    }
    return null;
  }
  
  async createPathfinderResult(insertResult: InsertPathfinderResult): Promise<PathfinderResult> {
    const id = this.currentPathfinderResultId++;
    
    // Ensure required fields have proper default values if they are missing
    const result: PathfinderResult = {
      ...insertResult,
      id,
      userId: insertResult.userId,
      assessmentType: insertResult.assessmentType || 'core-values', // Provide a default value
      createdAt: new Date(),
      strengthsData: insertResult.strengthsData || null,
      suggestedPaths: this.ensureSuggestedPaths(insertResult.suggestedPaths),
      insight: insertResult.insight || null,
      completionCount: insertResult.completionCount || 1,
      growthMetrics: insertResult.growthMetrics || null // Ensure growthMetrics is properly initialized
    };
    this.pathfinderResults.set(id, result);
    return result;
  }
  
  async getPathfinderResultByUserId(userId: number): Promise<PathfinderResult | undefined> {
    return Array.from(this.pathfinderResults.values()).find(
      (result) => result.userId === userId,
    );
  }
  
  async getPathfinderResultsByUserIdAndType(userId: number, assessmentType: string): Promise<PathfinderResult[]> {
    return Array.from(this.pathfinderResults.values()).filter(
      (result) => result.userId === userId && result.assessmentType === assessmentType,
    );
  }
  
  async getLatestPathfinderResultByUserIdAndType(userId: number, assessmentType: string): Promise<PathfinderResult | undefined> {
    const results = await this.getPathfinderResultsByUserIdAndType(userId, assessmentType);
    if (!results.length) return undefined;
    
    // Sort by creation date, newest first
    return results.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  }
  
  async updatePathfinderResultCompletionCount(id: number): Promise<PathfinderResult> {
    const result = this.pathfinderResults.get(id);
    if (!result) throw new Error("Pathfinder result not found");
    
    result.completionCount = (result.completionCount || 1) + 1;
    this.pathfinderResults.set(id, result);
    return result;
  }
  
  // Helper functions for type safety
  private ensureStringArray(arr: any): string[] {
    if (!arr) return [];
    if (Array.isArray(arr)) {
      // Convert items to string to ensure type safety
      return arr.map(item => String(item));
    }
    return [];
  }
  
  private ensureGrowthTrajectory(trajectory: any): Record<string, { values: number[], dates: string[] }> | null {
    if (!trajectory) return null;
    
    const result: Record<string, { values: number[], dates: string[] }> = {};
    
    if (typeof trajectory === 'object' && trajectory !== null) {
      // Process each metric
      Object.keys(trajectory).forEach(metric => {
        const metricData = trajectory[metric];
        if (typeof metricData === 'object' && metricData !== null) {
          // Initialize with empty arrays
          result[metric] = { values: [], dates: [] };
          
          // Process values array - ensure all items are numbers
          if (Array.isArray(metricData.values)) {
            result[metric].values = metricData.values.map((v: any) => Number(v));
          }
          
          // Process dates array - ensure all items are strings
          if (Array.isArray(metricData.dates)) {
            result[metric].dates = metricData.dates.map((d: any) => String(d));
          }
        }
      });
      
      return result;
    }
    
    return null;
  }
  
  private ensurePersonalInsights(insights: any): Record<string, string[]> | null {
    if (!insights) return null;
    
    const result: Record<string, string[]> = {};
    
    if (typeof insights === 'object' && insights !== null) {
      // Process each category
      Object.keys(insights).forEach(category => {
        const categoryData = insights[category];
        if (Array.isArray(categoryData)) {
          // Ensure all items are strings
          result[category] = categoryData.map((item: any) => String(item));
        } else {
          result[category] = [];
        }
      });
      
      return result;
    }
    
    return null;
  }

  // Pathfinder journey methods
  async createPathfinderJourney(journey: InsertPathfinderJourney): Promise<PathfinderJourney> {
    const id = this.currentPathfinderJourneyId++; // Use dedicated journey ID counter
    const now = new Date();
    
    const pathfinderJourney: PathfinderJourney = {
      ...journey,
      id,
      startDate: now,
      lastUpdateDate: now,
      currentStage: journey.currentStage || 'calling',
      stageProgress: journey.stageProgress || { 'calling': 0 },
      completedAssessments: this.ensureStringArray(journey.completedAssessments),
      growthTrajectory: this.ensureGrowthTrajectory(journey.growthTrajectory),
      personalInsights: this.ensurePersonalInsights(journey.personalInsights)
    };
    this.pathfinderJourneys.set(id, pathfinderJourney);
    return pathfinderJourney;
  }
  
  async getPathfinderJourneyByUserId(userId: number): Promise<PathfinderJourney | undefined> {
    return Array.from(this.pathfinderJourneys.values()).find(
      (journey) => journey.userId === userId
    );
  }
  
  async updatePathfinderJourneyStage(userId: number, stage: string): Promise<PathfinderJourney> {
    const journey = await this.getPathfinderJourneyByUserId(userId);
    if (!journey) {
      // Create a new journey if one doesn't exist
      return this.createPathfinderJourney({
        userId,
        currentStage: stage,
        stageProgress: { [stage]: 0 },
        completedAssessments: []
      });
    }
    
    journey.currentStage = stage;
    journey.lastUpdateDate = new Date();
    
    // Initialize progress for this stage if it doesn't exist
    if (!journey.stageProgress[stage]) {
      journey.stageProgress[stage] = 0;
    }
    
    this.pathfinderJourneys.set(journey.id, journey);
    return journey;
  }
  
  async updatePathfinderJourneyProgress(userId: number, stageProgress: Record<string, number>): Promise<PathfinderJourney> {
    const journey = await this.getPathfinderJourneyByUserId(userId);
    if (!journey) {
      // Create a new journey if one doesn't exist
      return this.createPathfinderJourney({
        userId,
        currentStage: 'calling', // Default stage
        stageProgress,
        completedAssessments: []
      });
    }
    
    journey.stageProgress = { ...journey.stageProgress, ...stageProgress };
    journey.lastUpdateDate = new Date();
    this.pathfinderJourneys.set(journey.id, journey);
    return journey;
  }
  
  async addCompletedAssessment(userId: number, assessmentType: string): Promise<PathfinderJourney> {
    const journey = await this.getPathfinderJourneyByUserId(userId);
    if (!journey) {
      // Create a new journey if one doesn't exist
      return this.createPathfinderJourney({
        userId,
        currentStage: 'calling', // Default stage
        stageProgress: { 'calling': 0 },
        completedAssessments: [assessmentType]
      });
    }
    
    // Ensure completedAssessments is an array
    if (!Array.isArray(journey.completedAssessments)) {
      journey.completedAssessments = [];
    }
    
    // Add assessment if not already included
    if (!journey.completedAssessments.includes(assessmentType)) {
      journey.completedAssessments.push(assessmentType);
    }
    
    journey.lastUpdateDate = new Date();
    this.pathfinderJourneys.set(journey.id, journey);
    return journey;
  }
  
  async updateGrowthTrajectory(userId: number, metric: string, value: number): Promise<PathfinderJourney> {
    const journey = await this.getPathfinderJourneyByUserId(userId);
    if (!journey) {
      // Create a new journey with initial trajectory data
      const initialTrajectory: Record<string, { values: number[], dates: string[] }> = {};
      initialTrajectory[metric] = { 
        values: [value], 
        dates: [new Date().toISOString()] 
      };
      
      return this.createPathfinderJourney({
        userId,
        currentStage: 'calling', // Default stage
        stageProgress: { 'calling': 0 },
        completedAssessments: [],
        growthTrajectory: initialTrajectory
      });
    }
    
    // Initialize growth trajectory if needed
    if (!journey.growthTrajectory) {
      journey.growthTrajectory = {};
    }
    
    // Initialize metric if needed
    if (!journey.growthTrajectory[metric]) {
      journey.growthTrajectory[metric] = { 
        values: [],
        dates: []
      };
    }
    
    // Ensure arrays exist
    if (!Array.isArray(journey.growthTrajectory[metric].values)) {
      journey.growthTrajectory[metric].values = [];
    }
    
    if (!Array.isArray(journey.growthTrajectory[metric].dates)) {
      journey.growthTrajectory[metric].dates = [];
    }
    
    // Add new data point
    journey.growthTrajectory[metric].values.push(value);
    journey.growthTrajectory[metric].dates.push(new Date().toISOString());
    
    journey.lastUpdateDate = new Date();
    this.pathfinderJourneys.set(journey.id, journey);
    return journey;
  }
  
  async addPersonalInsight(userId: number, category: string, insight: string): Promise<PathfinderJourney> {
    const journey = await this.getPathfinderJourneyByUserId(userId);
    if (!journey) {
      // Create a new journey with initial insights
      const initialInsights: Record<string, string[]> = {};
      initialInsights[category] = [insight];
      
      return this.createPathfinderJourney({
        userId,
        currentStage: 'calling', // Default stage
        stageProgress: { 'calling': 0 },
        completedAssessments: [],
        personalInsights: initialInsights
      });
    }
    
    // Initialize personal insights if needed
    if (!journey.personalInsights) {
      journey.personalInsights = {};
    }
    
    // Initialize category if needed
    if (!journey.personalInsights[category]) {
      journey.personalInsights[category] = [];
    }
    
    // Ensure the category array is properly typed
    if (!Array.isArray(journey.personalInsights[category])) {
      journey.personalInsights[category] = [];
    }
    
    // Add new insight if not duplicate
    if (!journey.personalInsights[category].includes(insight)) {
      journey.personalInsights[category].push(insight);
    }
    
    journey.lastUpdateDate = new Date();
    this.pathfinderJourneys.set(journey.id, journey);
    return journey;
  }
  
  // Quest methods
  async createQuest(insertQuest: InsertQuest): Promise<Quest> {
    const id = this.currentQuestId++;
    const quest: Quest = {
      ...insertQuest,
      id,
      createdAt: new Date(),
      xpReward: insertQuest.xpReward || 10,
      isDaily: typeof insertQuest.isDaily === 'boolean' ? insertQuest.isDaily : true
    };
    this.quests.set(id, quest);
    return quest;
  }
  
  async getQuests(): Promise<Quest[]> {
    return Array.from(this.quests.values());
  }
  
  async getDailyQuests(): Promise<Quest[]> {
    return Array.from(this.quests.values()).filter(
      (quest) => quest.isDaily === true,
    );
  }
  
  async getQuestById(id: number): Promise<Quest | undefined> {
    return this.quests.get(id);
  }
  
  // User quest methods
  async assignQuestToUser(insertUserQuest: InsertUserQuest): Promise<UserQuest> {
    const id = this.currentUserQuestId++;
    const userQuest: UserQuest = {
      ...insertUserQuest,
      id,
      completed: false,
      completedAt: null,
      assignedAt: new Date()
    };
    this.userQuests.set(id, userQuest);
    return userQuest;
  }
  
  async getUserQuests(userId: number): Promise<(UserQuest & { quest: Quest })[]> {
    const userQuestsArray = Array.from(this.userQuests.values()).filter(
      (userQuest) => userQuest.userId === userId,
    );
    
    return userQuestsArray.map(userQuest => {
      const quest = this.quests.get(userQuest.questId);
      if (!quest) throw new Error(`Quest with id ${userQuest.questId} not found`);
      return { ...userQuest, quest };
    });
  }
  
  async completeUserQuest(userId: number, questId: number): Promise<UserQuest> {
    const userQuest = Array.from(this.userQuests.values()).find(
      (uq) => uq.userId === userId && uq.questId === questId && !uq.completed,
    );
    
    if (!userQuest) throw new Error("User quest not found or already completed");
    
    userQuest.completed = true;
    userQuest.completedAt = new Date();
    this.userQuests.set(userQuest.id, userQuest);
    
    // Reward user with XP
    const quest = await this.getQuestById(questId);
    if (quest) {
      await this.updateUserXP(userId, quest.xpReward);
    }
    
    return userQuest;
  }
  
  // Achievement methods
  async createAchievement(insertAchievement: InsertAchievement): Promise<Achievement> {
    const id = this.currentAchievementId++;
    const achievement: Achievement = {
      ...insertAchievement,
      id,
      createdAt: new Date(),
      xpReward: insertAchievement.xpReward || 25
    };
    this.achievements.set(id, achievement);
    return achievement;
  }
  
  async getAchievements(): Promise<Achievement[]> {
    return Array.from(this.achievements.values());
  }
  
  async getAchievementById(id: number): Promise<Achievement | undefined> {
    return this.achievements.get(id);
  }
  
  // User achievement methods
  async unlockAchievement(insertUserAchievement: InsertUserAchievement): Promise<UserAchievement> {
    // Check if already unlocked
    const existing = Array.from(this.userAchievements.values()).find(
      (ua) => ua.userId === insertUserAchievement.userId && ua.achievementId === insertUserAchievement.achievementId,
    );
    
    if (existing) return existing;
    
    const id = this.currentUserAchievementId++;
    const userAchievement: UserAchievement = {
      ...insertUserAchievement,
      id,
      unlockedAt: new Date()
    };
    this.userAchievements.set(id, userAchievement);
    
    // Reward user with XP
    const achievement = await this.getAchievementById(insertUserAchievement.achievementId);
    if (achievement) {
      await this.updateUserXP(insertUserAchievement.userId, achievement.xpReward);
    }
    
    return userAchievement;
  }
  
  async getUserAchievements(userId: number): Promise<(UserAchievement & { achievement: Achievement })[]> {
    const userAchievementsArray = Array.from(this.userAchievements.values()).filter(
      (userAchievement) => userAchievement.userId === userId,
    );
    
    return userAchievementsArray.map(userAchievement => {
      const achievement = this.achievements.get(userAchievement.achievementId);
      if (!achievement) throw new Error(`Achievement with id ${userAchievement.achievementId} not found`);
      return { ...userAchievement, achievement };
    });
  }
  
  // Journal methods
  async createJournalEntry(insertEntry: InsertJournalEntry): Promise<JournalEntry> {
    const id = this.currentJournalEntryId++;
    const now = new Date();
    const entry: JournalEntry = {
      ...insertEntry,
      id,
      createdAt: now,
      updatedAt: now,
      prompt: insertEntry.prompt || null
    };
    this.journalEntries.set(id, entry);
    return entry;
  }
  
  async getUserJournalEntries(userId: number): Promise<JournalEntry[]> {
    return Array.from(this.journalEntries.values())
      .filter((entry) => entry.userId === userId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); // newest first
  }
  
  async getJournalEntryById(id: number): Promise<JournalEntry | undefined> {
    return this.journalEntries.get(id);
  }
  
  async updateJournalEntry(id: number, content: string, title: string): Promise<JournalEntry> {
    const entry = await this.getJournalEntryById(id);
    if (!entry) throw new Error("Journal entry not found");
    
    entry.content = content;
    entry.title = title;
    entry.updatedAt = new Date();
    
    this.journalEntries.set(id, entry);
    return entry;
  }
  
  // AI conversation methods
  async createOrUpdateAiConversation(insertConversation: InsertAiConversation): Promise<AiConversation> {
    // Check if user already has a conversation
    const existingConversation = await this.getAiConversationByUserId(insertConversation.userId);
    
    // Ensure messages are properly typed as an array
    let messages: { role: string; content: string; timestamp?: string }[] = [];
    if (insertConversation.messages && Array.isArray(insertConversation.messages)) {
      messages = [...insertConversation.messages];
    }
    
    if (existingConversation) {
      existingConversation.messages = messages;
      existingConversation.updatedAt = new Date();
      if (insertConversation.title) {
        existingConversation.title = insertConversation.title;
      }
      this.aiConversations.set(existingConversation.id, existingConversation);
      return existingConversation;
    } else {
      const id = this.currentAiConversationId++;
      const now = new Date();
      const conversation: AiConversation = {
        ...insertConversation,
        id,
        messages,
        title: insertConversation.title || "New Conversation",
        createdAt: now,
        updatedAt: now
      };
      this.aiConversations.set(id, conversation);
      return conversation;
    }
  }
  
  async getAiConversationByUserId(userId: number): Promise<AiConversation | undefined> {
    return Array.from(this.aiConversations.values()).find(
      (conversation) => conversation.userId === userId,
    );
  }
  
  // Community post methods
  async createCommunityPost(insertPost: InsertCommunityPost): Promise<CommunityPost> {
    const id = this.currentCommunityPostId++;
    const now = new Date();
    const post: CommunityPost = {
      ...insertPost,
      id,
      likes: 0,
      createdAt: now,
      updatedAt: now
    };
    this.communityPosts.set(id, post);
    return post;
  }
  
  async getCommunityPosts(): Promise<(CommunityPost & { user: User })[]> {
    const posts = Array.from(this.communityPosts.values())
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()); // newest first
    
    return posts.map(post => {
      const user = this.users.get(post.userId);
      if (!user) throw new Error(`User with id ${post.userId} not found`);
      return { ...post, user };
    });
  }
  
  async getCommunityPostById(id: number): Promise<(CommunityPost & { user: User }) | undefined> {
    const post = this.communityPosts.get(id);
    if (!post) return undefined;
    
    const user = this.users.get(post.userId);
    if (!user) throw new Error(`User with id ${post.userId} not found`);
    
    return { ...post, user };
  }
  
  async likeCommunityPost(id: number): Promise<CommunityPost> {
    const post = this.communityPosts.get(id);
    if (!post) throw new Error("Post not found");
    
    post.likes += 1;
    this.communityPosts.set(id, post);
    return post;
  }
  
  // Comment methods
  async createCommunityComment(insertComment: InsertCommunityComment): Promise<CommunityComment> {
    const id = this.currentCommunityCommentId++;
    const now = new Date();
    const comment: CommunityComment = {
      ...insertComment,
      id,
      createdAt: now,
      updatedAt: now
    };
    this.communityComments.set(id, comment);
    return comment;
  }
  
  async getCommentsByPostId(postId: number): Promise<(CommunityComment & { user: User })[]> {
    const comments = Array.from(this.communityComments.values())
      .filter((comment) => comment.postId === postId)
      .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()); // oldest first
    
    return comments.map(comment => {
      const user = this.users.get(comment.userId);
      if (!user) throw new Error(`User with id ${comment.userId} not found`);
      return { ...comment, user };
    });
  }

  // Subscription Plan methods
  async createSubscriptionPlan(plan: InsertSubscriptionPlan): Promise<SubscriptionPlan> {
    const id = this.currentSubscriptionPlanId++;
    const subscriptionPlan: SubscriptionPlan = {
      ...plan,
      id,
      active: plan.active ?? true,
      createdAt: new Date()
    };
    this.subscriptionPlans.set(id, subscriptionPlan);
    return subscriptionPlan;
  }

  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    // Return mock subscription plans if the Map is empty
    if (this.subscriptionPlans.size === 0) {
      const mockPlans: SubscriptionPlan[] = [
        {
          id: 1,
          name: 'basic',
          displayName: 'Basic Plan',
          description: 'Essential tools for personal growth',
          price: 299, // $2.99 in cents
          features: [
            'Personal growth tracking',
            'Daily reflection prompts',
            'Basic community access',
            'Weekly progress insights'
          ],
          tier: 'basic',
          active: true,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 2,
          name: 'mentor',
          displayName: 'AI Mentor Plan',
          description: 'Personalized AI guidance for your journey',
          price: 1299, // $12.99 in cents
          features: [
            'Everything in Basic',
            'Unlimited AI mentor sessions',
            'Personalized growth recommendations',
            'Advanced insight tracking',
            'Full community access'
          ],
          tier: 'mentor',
          active: true,
          createdAt: new Date(),
          updatedAt: new Date()
        },
        {
          id: 3,
          name: 'premium',
          displayName: 'Premium Plan',
          description: 'Complete experience with advanced growth tools',
          price: 3299, // $32.99 in cents
          features: [
            'Everything in AI Mentor',
            'Priority support',
            'Agent-powered personalized actions',
            'Advanced analytics dashboard',
            'Goal achievement forecasting',
            'Exclusive workshop access'
          ],
          tier: 'premium',
          active: true,
          createdAt: new Date(),
          updatedAt: new Date()
        }
      ];
      
      // Store the mock plans
      mockPlans.forEach(plan => {
        this.subscriptionPlans.set(plan.id, plan);
      });
      
      return mockPlans;
    }
    
    return Array.from(this.subscriptionPlans.values()).filter(plan => plan.active);
  }

  async getSubscriptionPlanById(id: number): Promise<SubscriptionPlan | undefined> {
    return this.subscriptionPlans.get(id);
  }

  async getSubscriptionPlanByTier(tier: string): Promise<SubscriptionPlan | undefined> {
    return Array.from(this.subscriptionPlans.values()).find(
      (plan) => plan.tier === tier && plan.active
    );
  }

  // User Subscription methods
  async createUserSubscription(subscription: InsertUserSubscription): Promise<UserSubscription> {
    const id = this.currentUserSubscriptionId++;
    const userSubscription: UserSubscription = {
      ...subscription,
      id,
      status: subscription.status || 'active',
      cancelAtPeriodEnd: subscription.cancelAtPeriodEnd || false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    this.userSubscriptions.set(id, userSubscription);
    
    // Update the user's subscription tier
    const plan = await this.getSubscriptionPlanById(subscription.planId);
    if (plan) {
      const user = await this.getUser(subscription.userId);
      if (user) {
        user.subscriptionTier = plan.tier;
        user.subscriptionStatus = 'active';
        if (subscription.currentPeriodEnd) {
          user.subscriptionExpiresAt = subscription.currentPeriodEnd;
        }
        this.users.set(user.id, user);
      }
    }
    
    return userSubscription;
  }

  async getUserSubscriptionByUserId(userId: number): Promise<UserSubscription | undefined> {
    return Array.from(this.userSubscriptions.values()).find(
      (subscription) => subscription.userId === userId && subscription.status === 'active'
    );
  }

  async updateUserSubscriptionStatus(id: number, status: string): Promise<UserSubscription> {
    const subscription = this.userSubscriptions.get(id);
    if (!subscription) throw new Error("Subscription not found");
    
    subscription.status = status;
    subscription.updatedAt = new Date();
    this.userSubscriptions.set(id, subscription);
    
    // Update the user's subscription status
    const user = await this.getUser(subscription.userId);
    if (user) {
      user.subscriptionStatus = status;
      if (status !== 'active') {
        user.subscriptionTier = 'free';
      }
      this.users.set(user.id, user);
    }
    
    return subscription;
  }

  async updateStripeSubscriptionId(userId: number, stripeSubscriptionId: string): Promise<UserSubscription> {
    const subscription = Array.from(this.userSubscriptions.values()).find(
      (sub) => sub.userId === userId && sub.status === 'active'
    );
    
    if (!subscription) throw new Error("Active subscription not found for user");
    
    subscription.stripeSubscriptionId = stripeSubscriptionId;
    subscription.updatedAt = new Date();
    this.userSubscriptions.set(subscription.id, subscription);
    
    return subscription;
  }
  
  async getUserSubscriptionByStripeSubscriptionId(stripeSubscriptionId: string): Promise<UserSubscription | undefined> {
    return Array.from(this.userSubscriptions.values()).find(
      (sub) => sub.stripeSubscriptionId === stripeSubscriptionId
    );
  }
  
  async updateUserSubscription(id: number, updates: Partial<UserSubscription>): Promise<UserSubscription> {
    const subscription = this.userSubscriptions.get(id);
    if (!subscription) throw new Error(`Subscription with ID ${id} not found`);
    
    // Apply all updates to subscription object
    Object.assign(subscription, updates);
    
    this.userSubscriptions.set(id, subscription);
    return subscription;
  }

  // Stripe methods
  async updateUserStripeInfo(userId: number, stripeCustomerId: string, stripeSubscriptionId?: string): Promise<User> {
    const user = await this.getUser(userId);
    if (!user) throw new Error("User not found");
    
    user.stripeCustomerId = stripeCustomerId;
    if (stripeSubscriptionId) {
      user.stripeSubscriptionId = stripeSubscriptionId;
    }
    
    this.users.set(userId, user);
    return user;
  }
}

import { DatabaseStorage } from './database-storage';

export const storage = process.env.DATABASE_URL 
  ? new DatabaseStorage() 
  : new MemStorage();
