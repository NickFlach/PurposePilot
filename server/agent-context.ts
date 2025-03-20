import { IStorage } from "./storage";
import { User } from "@shared/schema";
import { 
  JournalEntry, 
  PathfinderResult, 
  CommunityPost, 
  CommunityComment, 
  AiConversation,
  PathfinderJourney,
  UserQuest,
  Quest,
  UserAchievement,
  Achievement
} from "@shared/schema";

/**
 * AgentContextProvider aggregates user data from various parts of the application
 * to provide rich context for the AI Agent to make personalized and relevant actions.
 */
export class AgentContextProvider {
  private storage: IStorage;

  constructor(storage: IStorage) {
    this.storage = storage;
  }

  /**
   * Collects a comprehensive context for a user to feed into the AI Agent
   */
  async getUserContext(userId: number): Promise<UserAgentContext> {
    const [
      user,
      journalEntries,
      pathfinderResult,
      pathfinderJourney,
      conversations,
      userQuests,
      userAchievements,
      communityActivity
    ] = await Promise.all([
      this.storage.getUser(userId),
      this.storage.getUserJournalEntries(userId),
      this.storage.getPathfinderResultByUserId(userId),
      this.getPathfinderJourney(userId), // May be undefined if not implemented yet
      this.storage.getAiConversationByUserId(userId),
      this.getUserQuestsWithDetails(userId),
      this.getUserAchievementsWithDetails(userId),
      this.getUserCommunityActivity(userId)
    ]);

    if (!user) {
      throw new Error(`User with ID ${userId} not found`);
    }

    return {
      user: this.sanitizeUserForAgent(user),
      journalInsights: this.extractJournalInsights(journalEntries || []),
      pathfinderProfile: pathfinderResult 
        ? this.formatPathfinderProfile(pathfinderResult)
        : null,
      growthJourney: pathfinderJourney,
      conversationHistory: conversations 
        ? this.processConversationHistory(conversations)
        : [],
      questActivity: userQuests || [],
      achievements: userAchievements || [],
      communityActivity: communityActivity || { posts: [], comments: [] }
    };
  }

  /**
   * Extract key data points from the user's profile, removing sensitive information
   */
  private sanitizeUserForAgent(user: User): AgentUserProfile {
    return {
      username: user.username,
      displayName: user.displayName || user.username,
      email: user.email,
      bio: user.bio || '',
      journeyStage: user.journeyStage || 'discovery',
      xp: user.xp || 0,
      joinedAt: user.createdAt,
      preferences: user.preferences || {},
      subscriptionTier: this.determineSubscriptionTier(user)
    };
  }

  /**
   * Determine user's subscription tier for feature access control
   */
  private determineSubscriptionTier(user: User): 'basic' | 'mentor' | 'premium' {
    // This will need to be updated based on actual subscription data
    return user.stripeSubscriptionId ? 'premium' : 'basic';
  }

  /**
   * Extract meaningful insights from journal entries
   */
  private extractJournalInsights(entries: JournalEntry[]): JournalInsight[] {
    // Sort entries by date, most recent first
    const sortedEntries = [...entries].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );

    // For now, just return a simplified version of the last 5 entries
    // In a more sophisticated implementation, we could use NLP to extract themes and sentiments
    return sortedEntries.slice(0, 5).map(entry => ({
      date: entry.createdAt,
      title: entry.title,
      summary: this.summarizeText(entry.content, 100),
      mood: entry.mood || 'neutral',
      themes: entry.tags || []
    }));
  }

  /**
   * Format pathfinder assessment results into a profile
   */
  private formatPathfinderProfile(result: PathfinderResult): PathfinderProfile {
    return {
      strengths: result.strengthsData || {
        selfAwareness: 0,
        directionClarity: 0,
        emotionalIntelligence: 0,
        overallProgress: 0
      },
      suggestedPaths: result.suggestedPaths || [],
      insight: result.insight || '',
      assessmentDate: result.createdAt,
      assessmentType: result.assessmentType || 'general',
      completionCount: result.completionCount || 1
    };
  }

  /**
   * Process AI conversation history for context
   */
  private processConversationHistory(conversation: AiConversation): ConversationMessage[] {
    try {
      if (!conversation.messages) return [];
      
      // Parse the messages if they're stored as a string
      const messages = typeof conversation.messages === 'string'
        ? JSON.parse(conversation.messages)
        : conversation.messages;
      
      // Return the last 10 messages for context
      return Array.isArray(messages) 
        ? messages.slice(-10).map(msg => ({
            role: msg.role,
            content: msg.content,
            timestamp: msg.timestamp || new Date().toISOString()
          }))
        : [];
    } catch (error) {
      console.error('Error processing conversation history:', error);
      return [];
    }
  }

  /**
   * Get user's pathfinder journey if available
   */
  private async getPathfinderJourney(userId: number): Promise<PathfinderJourney | null> {
    try {
      // This method may not exist yet in the storage interface
      if (typeof this.storage.getPathfinderJourneyByUserId === 'function') {
        return await this.storage.getPathfinderJourneyByUserId(userId);
      }
      return null;
    } catch (error) {
      console.error('Error fetching pathfinder journey:', error);
      return null;
    }
  }

  /**
   * Get user quests with detailed information about each quest
   */
  private async getUserQuestsWithDetails(userId: number): Promise<UserQuestDetails[]> {
    try {
      const userQuests = await this.storage.getUserQuests(userId);
      
      // We already have the quest details joined from the storage method
      return userQuests.map(uq => ({
        id: uq.id,
        questId: uq.questId,
        title: uq.quest.title,
        description: uq.quest.description,
        type: uq.quest.type,
        difficulty: uq.quest.difficulty,
        xpReward: uq.quest.xpReward,
        completedAt: uq.completedAt,
        assignedAt: uq.createdAt,
        isCompleted: !!uq.completedAt
      }));
    } catch (error) {
      console.error('Error fetching user quests:', error);
      return [];
    }
  }

  /**
   * Get user achievements with detailed information
   */
  private async getUserAchievementsWithDetails(userId: number): Promise<UserAchievementDetails[]> {
    try {
      const userAchievements = await this.storage.getUserAchievements(userId);
      
      return userAchievements.map(ua => ({
        id: ua.id,
        achievementId: ua.achievementId,
        title: ua.achievement.title,
        description: ua.achievement.description,
        category: ua.achievement.category,
        unlockedAt: ua.createdAt
      }));
    } catch (error) {
      console.error('Error fetching user achievements:', error);
      return [];
    }
  }

  /**
   * Get user's community activity (posts and comments)
   */
  private async getUserCommunityActivity(userId: number): Promise<CommunityActivity> {
    try {
      // In a real implementation, we would have methods to get user's posts and comments
      // For now, we'll return empty arrays
      const posts: CommunityPost[] = [];
      const comments: CommunityComment[] = [];

      return {
        posts: posts.map(post => ({
          id: post.id,
          title: post.title,
          content: this.summarizeText(post.content, 100),
          createdAt: post.createdAt,
          likes: post.likes || 0,
          tags: post.tags || []
        })),
        comments: comments.map(comment => ({
          id: comment.id,
          postId: comment.postId,
          content: comment.content,
          createdAt: comment.createdAt
        }))
      };
    } catch (error) {
      console.error('Error fetching user community activity:', error);
      return { posts: [], comments: [] };
    }
  }

  /**
   * Utility to summarize long text
   */
  private summarizeText(text: string, maxLength: number): string {
    if (!text) return '';
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + '...';
  }
}

// Types for the agent context

export interface UserAgentContext {
  user: AgentUserProfile;
  journalInsights: JournalInsight[];
  pathfinderProfile: PathfinderProfile | null;
  growthJourney: PathfinderJourney | null;
  conversationHistory: ConversationMessage[];
  questActivity: UserQuestDetails[];
  achievements: UserAchievementDetails[];
  communityActivity: CommunityActivity;
}

export interface AgentUserProfile {
  username: string;
  displayName: string;
  email: string;
  bio: string;
  journeyStage: string;
  xp: number;
  joinedAt: Date;
  preferences: Record<string, any>;
  subscriptionTier: 'basic' | 'mentor' | 'premium';
}

export interface JournalInsight {
  date: Date;
  title: string;
  summary: string;
  mood: string;
  themes: string[];
}

export interface PathfinderProfile {
  strengths: {
    selfAwareness: number;
    directionClarity: number;
    emotionalIntelligence: number;
    overallProgress: number;
  };
  suggestedPaths: string[];
  insight: string;
  assessmentDate: Date;
  assessmentType: string;
  completionCount: number;
}

export interface ConversationMessage {
  role: string;
  content: string;
  timestamp: string;
}

export interface UserQuestDetails {
  id: number;
  questId: number;
  title: string;
  description: string;
  type: string;
  difficulty: string;
  xpReward: number;
  assignedAt: Date;
  completedAt: Date | null;
  isCompleted: boolean;
}

export interface UserAchievementDetails {
  id: number;
  achievementId: number;
  title: string;
  description: string;
  category: string;
  unlockedAt: Date;
}

export interface CommunityActivity {
  posts: {
    id: number;
    title: string;
    content: string;
    createdAt: Date;
    likes: number;
    tags: string[];
  }[];
  comments: {
    id: number;
    postId: number;
    content: string;
    createdAt: Date;
  }[];
}