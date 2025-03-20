import { apiRequest } from './queryClient';

// Types for agent actions
export interface GoalAction {
  category: string;
  goal: string;
  deadline?: string;
  importance?: number;
  createdAt: string;
  completed: boolean;
}

export interface ResourceAction {
  category: string;
  focus: string;
  difficulty: string;
  timeCommitment: string;
  recommendedAt: string;
  completed: boolean;
}

export interface ReflectionPromptAction {
  theme: string;
  questions: string[];
  context?: string;
  createdAt: string;
}

export interface ExerciseAction {
  type: string;
  instructions: string;
  duration: string;
  expectedOutcome: string;
  suggestedAt: string;
  completed: boolean;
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
}

// Main function to send message to agent
export async function sendAgentMessage(message: string): Promise<AgentResponse> {
  try {
    const response = await apiRequest('POST', '/api/agent/chat', { message });
    
    // Parse the response
    const data = await response.json();
    
    // Return in the expected format with defaults if properties are missing
    return {
      response: data.message || data.response || "No response received",
      actions: data.actions || [],
      insights: data.insights || []
    };
  } catch (error) {
    console.error('Error sending message to agent:', error);
    throw error;
  }
}

// Function to fetch user's goals from the API
export async function fetchGoals(): Promise<GoalAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/goals');
    return await response.json();
  } catch (error) {
    console.error('Error fetching goals:', error);
    return [];
  }
}

// Function to fetch recommended resources from the API
export async function fetchResources(): Promise<ResourceAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/resources');
    return await response.json();
  } catch (error) {
    console.error('Error fetching resources:', error);
    return [];
  }
}

// Function to fetch reflection prompts from the API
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
    } else {
      return [];
    }
  } catch (error) {
    console.error('Error fetching reflection prompts:', error);
    return [];
  }
}

// Function to fetch suggested exercises from the API
export async function fetchExercises(): Promise<ExerciseAction[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/exercises');
    return await response.json();
  } catch (error) {
    console.error('Error fetching exercises:', error);
    return [];
  }
}

// Function to fetch personal insights from the API
export async function fetchInsights(): Promise<string[]> {
  try {
    const response = await apiRequest('GET', '/api/agent/insights');
    return await response.json();
  } catch (error) {
    console.error('Error fetching insights:', error);
    return [];
  }
}

// Function to mark a goal as complete
export async function completeGoal(category: string, goal: string): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/goals/complete', { category, goal });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing goal:', error);
    return false;
  }
}

// Function to mark a resource as complete
export async function completeResource(category: string, focus: string): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/resources/complete', { category, focus });
    const result = await response.json();
    return result.success;
  } catch (error) {
    console.error('Error completing resource:', error);
    return false;
  }
}

// Function to mark an exercise as complete
export async function completeExercise(type: string, instructions: string): Promise<boolean> {
  try {
    const response = await apiRequest('POST', '/api/agent/exercises/complete', { 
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