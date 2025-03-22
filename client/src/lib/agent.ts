import { apiRequest } from './queryClient';

// Types for agent actions
export interface GoalAction {
  id?: number;
  category: string;
  goal: string;
  deadline?: string;
  importance?: number;
  createdAt: string;
  completed: boolean;
}

export interface ResourceAction {
  id?: number;
  category: string;
  focus: string;
  difficulty: string;
  timeCommitment: string;
  recommendedAt: string;
  completed: boolean;
  url?: string;
  description?: string;
}

export interface ReflectionPromptAction {
  id?: number;
  theme: string;
  questions: string[];
  context?: string;
  createdAt: string;
}

export interface ExerciseAction {
  id?: number;
  type: string;
  instructions: string;
  duration: string;
  expectedOutcome: string;
  suggestedAt: string;
  completed: boolean;
}

export interface ExternalResourceAction {
  id?: number;
  title: string;
  url: string;
  type: string;      // article, course, video, book, podcast, etc.
  provider: string;  // Coursera, Udemy, YouTube, Medium, etc.
  topic: string;
  difficulty: string;
  format: string;
  expectedTimeMinutes: number;
  recommendedAt: string;
  completed: boolean;
  description?: string;
}

export interface EventRegistrationAction {
  id?: number;
  title: string;
  url: string;
  type: string;      // meetup, workshop, bootcamp, conference, etc.
  topic: string;
  startDate: string;
  endDate?: string;
  location: string;  // physical location or "online"
  organizer: string; // Meetup.com, Eventbrite, General Assembly, etc.
  cost: string;
  recommendedAt: string;
  registrationStatus: string; // recommended, registered, attending
  description?: string;
}

export interface AgentAction {
  name: string;
  description: string;
  result: {
    success: boolean;
    message: string;
    data?: any;
    error?: string;
  };
}

export interface AgentResponse {
  response: string;
  actions?: AgentAction[];
  insights?: string[];
  conversationId?: number;
  title?: string;
}

export interface AgentConversation {
  id: number;
  title: string;
  lastMessageAt: string;
  messageCount: number;
}

/**
 * Main function to send message to agent
 * Uses the enhanced context system to provide a more personalized experience
 */
export async function sendAgentMessage(
  message: string, 
  conversationId?: number,
  includeContext: boolean = true
): Promise<AgentResponse> {
  try {
    const response = await apiRequest('POST', '/api/agent/chat', { 
      message,
      conversationId,
      includeContext
    });
    
    // Parse the response
    const data = await response.json();
    
    // Return in the expected format with defaults if properties are missing
    return {
      response: data.message || data.response || "No response received",
      actions: data.actions || [],
      insights: data.insights || [],
      conversationId: data.conversationId || conversationId,
      title: data.title
    };
  } catch (error) {
    console.error('Error sending message to agent:', error);
    throw error;
  }
}

/**
 * Get all user conversations with the agent
 */
export async function fetchConversations(): Promise<AgentConversation[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/conversations');
    const data = await response.json();
    return data.conversations || [];
  } catch (error) {
    console.error('Error fetching conversations:', error);
    return [];
  }
}

/**
 * Get specific conversation history
 */
export async function fetchConversationMessages(conversationId: number): Promise<any[]> {
  try {
    const response = await apiRequest('GET', `/api/agent/conversations/${conversationId}`);
    const data = await response.json();
    return data.messages || [];
  } catch (error) {
    console.error('Error fetching conversation messages:', error);
    return [];
  }
}

/**
 * Generate title for conversation based on content
 */
export async function generateConversationTitle(conversationId: number): Promise<string> {
  try {
    const response = await apiRequest('POST', `/api/agent/conversations/${conversationId}/title`);
    const data = await response.json();
    return data.title || "Conversation";
  } catch (error) {
    console.error('Error generating conversation title:', error);
    return "Conversation";
  }
}

/**
 * Extract insights from conversation content
 */
export async function extractInsightsFromConversation(conversationId: number): Promise<string[]> {
  try {
    const response = await apiRequest('GET', `/api/agent/conversations/${conversationId}/insights`);
    const data = await response.json();
    return data.insights || [];
  } catch (error) {
    console.error('Error extracting insights:', error);
    return [];
  }
}

/**
 * Manually trigger deep insight extraction from conversation
 * This is especially useful when a conversation has reached a meaningful conclusion
 * and you want to store the insights for long-term reference and growth tracking
 */
export async function triggerInsightExtraction(): Promise<string[]> {
  try {
    const response = await apiRequest('POST', '/api/agent/extract-insights');
    const data = await response.json();
    return data.insights || [];
  } catch (error) {
    console.error('Error triggering insight extraction:', error);
    return [];
  }
}

/**
 * Function to fetch user's goals from the API
 * Now includes rich metadata from across the user's data
 */
export async function fetchGoals(): Promise<GoalAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/goals');
    const data = await response.json();
    return data.goals || [];
  } catch (error) {
    console.error('Error fetching goals:', error);
    return [];
  }
}

/**
 * Function to fetch recommended resources from the API
 * Now includes personalized recommendations based on user context
 */
export async function fetchResources(): Promise<ResourceAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/resources');
    const data = await response.json();
    return data.resources || [];
  } catch (error) {
    console.error('Error fetching resources:', error);
    return [];
  }
}

/**
 * Function to fetch reflection prompts from the API
 * Now includes prompts tailored to recent user activity
 */
export async function fetchReflectionPrompts(): Promise<ReflectionPromptAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/reflections');
    
    // Parse the response data, handling possible format differences
    const data = await response.json();
    
    // Check if the response is already in the expected format or needs conversion
    if (Array.isArray(data)) {
      return data;
    } else if (data.reflections && Array.isArray(data.reflections)) {
      return data.reflections;
    } else if (data.prompts && Array.isArray(data.prompts)) {
      return data.prompts;
    } else {
      return [];
    }
  } catch (error) {
    console.error('Error fetching reflection prompts:', error);
    return [];
  }
}

/**
 * Function to fetch suggested exercises from the API
 * Now includes exercises that build on previous activities
 */
export async function fetchExercises(): Promise<ExerciseAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/exercises');
    const data = await response.json();
    return data.exercises || [];
  } catch (error) {
    console.error('Error fetching exercises:', error);
    return [];
  }
}

/**
 * Function to fetch personal insights from the API
 * Now includes comprehensive analysis from multiple data sources
 */
export async function fetchInsights(): Promise<string[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/insights');
    const data = await response.json();
    return data.insights || [];
  } catch (error) {
    console.error('Error fetching insights:', error);
    return [];
  }
}

/**
 * Create a new goal with intelligent default parameters
 */
export async function createGoal(goalData: Omit<GoalAction, 'createdAt' | 'completed'>): Promise<GoalAction | null> {
  try {
    const response = await apiRequest('POST', '/api/agent/goals', goalData);
    const data = await response.json();
    return data.goal || null;
  } catch (error) {
    console.error('Error creating goal:', error);
    return null;
  }
}

/**
 * Function to mark a goal as complete
 */
export async function completeGoal(
  goalId: number | string, 
  category: string, 
  goal: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/goals/complete', { 
      id: goalId,
      category, 
      goal 
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing goal:', error);
    return false;
  }
}

/**
 * Function to mark a resource as complete
 */
export async function completeResource(
  resourceId: number | string, 
  category: string, 
  focus: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/resources/complete', { 
      id: resourceId,
      category, 
      focus 
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing resource:', error);
    return false;
  }
}

/**
 * Function to mark an exercise as complete
 */
export async function completeExercise(
  exerciseId: number | string, 
  type: string, 
  instructions: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/exercises/complete', { 
      id: exerciseId,
      exerciseType: type, 
      instructions 
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing exercise:', error);
    return false;
  }
}

/**
 * Function to request the agent to generate new content based on user context
 */
export async function generateAgentContent(
  contentType: 'goals' | 'resources' | 'exercises' | 'reflections' | 'externalResources' | 'events',
  prompt?: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/generate', {
      contentType,
      prompt
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error(`Error generating ${contentType}:`, error);
    return false;
  }
}

/**
 * Function to fetch external learning resources recommended by the agent
 * These are resources from platforms like Coursera, Udemy, YouTube, Medium, etc.
 */
export async function fetchExternalResources(): Promise<ExternalResourceAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/external-resources');
    const data = await response.json();
    return data.resources || [];
  } catch (error) {
    console.error('Error fetching external resources:', error);
    return [];
  }
}

/**
 * Function to mark an external resource as complete
 */
export async function completeExternalResource(
  resourceId: number | string, 
  type: string,
  title: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/external-resources/complete', { 
      id: resourceId,
      resourceType: type, 
      title
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing external resource:', error);
    return false;
  }
}

/**
 * Function to fetch events recommended by the agent
 * These are events like meetups, workshops, bootcamps, conferences, etc.
 */
export async function fetchEvents(): Promise<EventRegistrationAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/events');
    const data = await response.json();
    return data.events || [];
  } catch (error) {
    console.error('Error fetching events:', error);
    return [];
  }
}

/**
 * Function to update event registration status
 * Status can be "recommended", "registered", or "attending"
 */
export async function updateEventStatus(
  eventId: number | string,
  status: string,
  title: string
): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/events/status', {
      id: eventId,
      status,
      title
    });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error updating event status:', error);
    return false;
  }
}