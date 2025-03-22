import { pgTable, text, serial, integer, boolean, json, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: serial("id").primaryKey(),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  displayName: text("display_name").notNull(),
  email: text("email").notNull().unique(),
  level: integer("level").default(1).notNull(),
  xp: integer("xp").default(0).notNull(),
  journeyStage: text("journey_stage").default("calling").notNull(),
  profileImageUrl: text("profile_image_url"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  subscriptionTier: text("subscription_tier").default("free").notNull(), // free, basic, mentor, premium
  stripeCustomerId: text("stripe_customer_id"),
  stripeSubscriptionId: text("stripe_subscription_id"),
  subscriptionStatus: text("subscription_status").default("inactive"),
  subscriptionExpiresAt: timestamp("subscription_expires_at"),
});

export const insertUserSchema = createInsertSchema(users)
  .pick({
    username: true,
    password: true,
    displayName: true,
    email: true,
  });

export const pathfinderResults = pgTable("pathfinder_results", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  strengthsData: json("strengths_data").$type<{
    selfAwareness: number;
    directionClarity: number;
    emotionalIntelligence: number;
    overallProgress: number;
  }>(),
  suggestedPaths: json("suggested_paths").$type<string[]>(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  assessmentType: text("assessment_type").default("core").notNull(), // core, values, strengths, emotional, learning, purpose, shadow
  rawAnswers: json("raw_answers").$type<Record<string, any>>().default({}).notNull(), // Store raw answers for longitudinal analysis
  growthMetrics: json("growth_metrics").$type<{
    [key: string]: number; // Flexible metrics based on assessment type
  }>(),
  insight: text("insight"), // Store the insight for future reference
  completionCount: integer("completion_count").default(1).notNull(), // Track how many times user has taken this assessment
});

export const insertPathfinderResultSchema = createInsertSchema(pathfinderResults)
  .omit({ id: true, createdAt: true });
  
export const pathfinderJourneys = pgTable("pathfinder_journeys", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  startDate: timestamp("start_date").defaultNow().notNull(),
  lastUpdateDate: timestamp("last_update_date").defaultNow().notNull(),
  currentStage: text("current_stage").default("calling").notNull(), // calling, illumination, pathway, momentum, integration
  stageProgress: json("stage_progress").$type<{
    [key: string]: number; // percentage completion for each stage
  }>().notNull(),
  completedAssessments: json("completed_assessments").$type<string[]>().default([]).notNull(),
  growthTrajectory: json("growth_trajectory").$type<{
    [metric: string]: { 
      values: number[],
      dates: string[]
    }
  }>(),
  personalInsights: json("personal_insights").$type<{
    [category: string]: string[]
  }>(),
});

export const insertPathfinderJourneySchema = createInsertSchema(pathfinderJourneys)
  .omit({ id: true, startDate: true, lastUpdateDate: true });

export const quests = pgTable("quests", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  xpReward: integer("xp_reward").notNull().default(10),
  isDaily: boolean("is_daily").default(true).notNull(),
  questType: text("quest_type").notNull(), // e.g., 'reflection', 'action', 'social'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertQuestSchema = createInsertSchema(quests)
  .omit({ id: true, createdAt: true });

export const userQuests = pgTable("user_quests", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  questId: integer("quest_id").notNull().references(() => quests.id),
  completed: boolean("completed").default(false).notNull(),
  completedAt: timestamp("completed_at"),
  assignedAt: timestamp("assigned_at").defaultNow().notNull(),
});

export const insertUserQuestSchema = createInsertSchema(userQuests)
  .omit({ id: true, completedAt: true, assignedAt: true });

export const achievements = pgTable("achievements", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  description: text("description").notNull(),
  icon: text("icon").notNull(), // icon name from font-awesome
  xpReward: integer("xp_reward").notNull().default(25),
  achievementType: text("achievement_type").notNull(), // e.g., 'journey', 'social', 'quest'
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertAchievementSchema = createInsertSchema(achievements)
  .omit({ id: true, createdAt: true });

export const userAchievements = pgTable("user_achievements", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  achievementId: integer("achievement_id").notNull().references(() => achievements.id),
  unlockedAt: timestamp("unlocked_at").defaultNow().notNull(),
});

export const insertUserAchievementSchema = createInsertSchema(userAchievements)
  .omit({ id: true, unlockedAt: true });

export const journalEntries = pgTable("journal_entries", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  prompt: text("prompt"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertJournalEntrySchema = createInsertSchema(journalEntries)
  .omit({ id: true, createdAt: true, updatedAt: true });

export const aiConversations = pgTable("ai_conversations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").default("New Conversation"),
  messages: json("messages").$type<{ role: string; content: string; timestamp?: string }[]>().notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertAiConversationSchema = createInsertSchema(aiConversations)
  .omit({ id: true, createdAt: true, updatedAt: true });

export const communityPosts = pgTable("community_posts", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  title: text("title").notNull(),
  content: text("content").notNull(),
  likes: integer("likes").default(0).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCommunityPostSchema = createInsertSchema(communityPosts)
  .omit({ id: true, likes: true, createdAt: true, updatedAt: true });

export const communityComments = pgTable("community_comments", {
  id: serial("id").primaryKey(),
  postId: integer("post_id").notNull().references(() => communityPosts.id),
  userId: integer("user_id").notNull().references(() => users.id),
  content: text("content").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCommunityCommentSchema = createInsertSchema(communityComments)
  .omit({ id: true, createdAt: true, updatedAt: true });

export const subscriptionPlans = pgTable("subscription_plans", {
  id: serial("id").primaryKey(),
  name: text("name").notNull().unique(),
  displayName: text("display_name").notNull(),
  description: text("description").notNull(),
  price: integer("price").notNull(), // in cents
  stripePriceId: text("stripe_price_id").notNull(),
  features: json("features").$type<string[]>().notNull(),
  tier: text("tier").notNull(), // basic, mentor, premium
  active: boolean("active").default(true).notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const insertSubscriptionPlanSchema = createInsertSchema(subscriptionPlans)
  .omit({ id: true, createdAt: true });

export const userSubscriptions = pgTable("user_subscriptions", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  planId: integer("plan_id").notNull().references(() => subscriptionPlans.id),
  status: text("status").default("active").notNull(), // active, canceled, past_due
  stripeSubscriptionId: text("stripe_subscription_id"),
  currentPeriodStart: timestamp("current_period_start"),
  currentPeriodEnd: timestamp("current_period_end"),
  cancelAtPeriodEnd: boolean("cancel_at_period_end").default(false),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertUserSubscriptionSchema = createInsertSchema(userSubscriptions)
  .omit({ id: true, createdAt: true, updatedAt: true });
  
export const courses = pgTable("courses", {
  id: serial("id").primaryKey(),
  externalId: text("external_id").notNull(), // ID from the external platform
  platform: text("platform").notNull(), // 'coursera', 'udemy', 'edx', 'youtube', etc.
  title: text("title").notNull(),
  description: text("description").notNull(),
  instructor: text("instructor"),
  url: text("url").notNull(),
  imageUrl: text("image_url"),
  duration: text("duration"),
  level: text("level"), // 'beginner', 'intermediate', 'advanced', 'all'
  topics: json("topics").$type<string[]>(),
  rating: integer("rating"),
  price: text("price"),
  free: boolean("free").default(false),
  certificate: boolean("certificate").default(false),
  metadata: json("metadata").$type<Record<string, any>>().default({}),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export const insertCourseSchema = createInsertSchema(courses)
  .omit({ id: true, createdAt: true, updatedAt: true });
  
export const userCourseRegistrations = pgTable("user_course_registrations", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull().references(() => users.id),
  courseId: integer("course_id").notNull().references(() => courses.id),
  platform: text("platform").notNull(), // Denormalized for easier queries
  externalRegistrationId: text("external_registration_id"),
  progress: integer("progress").default(0).notNull(), // 0-100%
  completed: boolean("completed").default(false).notNull(),
  registeredAt: timestamp("registered_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
  lastActivityAt: timestamp("last_activity_at"),
  metadata: json("metadata").$type<Record<string, any>>().default({}),
  certificateUrl: text("certificate_url"),
});

export const insertUserCourseRegistrationSchema = createInsertSchema(userCourseRegistrations)
  .omit({ id: true, registeredAt: true, lastActivityAt: true, completedAt: true });

// Define types based on schemas
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type PathfinderResult = typeof pathfinderResults.$inferSelect;
export type InsertPathfinderResult = z.infer<typeof insertPathfinderResultSchema>;

export type PathfinderJourney = typeof pathfinderJourneys.$inferSelect;
export type InsertPathfinderJourney = z.infer<typeof insertPathfinderJourneySchema>;

export type Quest = typeof quests.$inferSelect;
export type InsertQuest = z.infer<typeof insertQuestSchema>;

export type UserQuest = typeof userQuests.$inferSelect;
export type InsertUserQuest = z.infer<typeof insertUserQuestSchema>;

export type Achievement = typeof achievements.$inferSelect;
export type InsertAchievement = z.infer<typeof insertAchievementSchema>;

export type UserAchievement = typeof userAchievements.$inferSelect;
export type InsertUserAchievement = z.infer<typeof insertUserAchievementSchema>;

export type JournalEntry = typeof journalEntries.$inferSelect;
export type InsertJournalEntry = z.infer<typeof insertJournalEntrySchema>;

export type AiConversation = typeof aiConversations.$inferSelect;
export type InsertAiConversation = z.infer<typeof insertAiConversationSchema>;

export type CommunityPost = typeof communityPosts.$inferSelect;
export type InsertCommunityPost = z.infer<typeof insertCommunityPostSchema>;

export type CommunityComment = typeof communityComments.$inferSelect;
export type InsertCommunityComment = z.infer<typeof insertCommunityCommentSchema>;

export type SubscriptionPlan = typeof subscriptionPlans.$inferSelect;
export type InsertSubscriptionPlan = z.infer<typeof insertSubscriptionPlanSchema>;

export type UserSubscription = typeof userSubscriptions.$inferSelect;
export type InsertUserSubscription = z.infer<typeof insertUserSubscriptionSchema>;

export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;

export type UserCourseRegistration = typeof userCourseRegistrations.$inferSelect;
export type InsertUserCourseRegistration = z.infer<typeof insertUserCourseRegistrationSchema>;
