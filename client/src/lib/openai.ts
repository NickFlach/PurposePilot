import { apiRequest } from "./queryClient";

export type MentorMode = 'balanced' | 'guidance' | 'reflection' | 'action';

export interface ConversationMessage {
  role: string;
  content: string;
  imageUrl?: string;
}

export interface ChatOptions {
  mentorMode?: MentorMode;
  imageFile?: File | null;
}

export async function getAIMentorResponse(message: string, options?: ChatOptions): Promise<string> {
  try {
    console.log("[Client] Sending message to AI Mentor:", message);
    console.log("[Client] Options:", options);
    
    const formData = new FormData();
    formData.append('message', message);
    
    // Add mentor mode if specified
    if (options?.mentorMode) {
      formData.append('mentorMode', options.mentorMode);
    }
    
    // Add image if provided
    if (options?.imageFile) {
      formData.append('image', options.imageFile);
      console.log("[Client] Image attached:", options.imageFile.name);
    }
    
    // Use different request approach for FormData
    console.log("[Client] Sending request to /api/mentor/chat");
    const response = await fetch('/api/mentor/chat', {
      method: 'POST',
      body: formData,
      credentials: 'include',
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error("[Client] Server error response:", errorText);
      throw new Error(`Server responded with ${response.status}: ${response.statusText}`);
    }
    
    const data = await response.json();
    console.log("[Client] Received response from server:", data);
    return data.message;
  } catch (error) {
    console.error('[Client] Error getting AI mentor response:', error);
    throw new Error('Failed to get response from AI mentor');
  }
}

export async function getConversationHistory(): Promise<ConversationMessage[]> {
  try {
    const response = await apiRequest('GET', '/api/mentor/conversation');
    const data = await response.json();
    // Make sure we always return an array, even if the API returns null or not an array
    if (!data.messages || !Array.isArray(data.messages)) {
      console.warn('Conversation history is not an array, returning empty array instead');
      return [];
    }
    return data.messages;
  } catch (error) {
    console.error('Error getting conversation history:', error);
    return [];
  }
}

export async function clearConversationHistory(): Promise<boolean> {
  try {
    const response = await apiRequest('DELETE', '/api/mentor/conversation');
    return response.ok;
  } catch (error) {
    console.error('Error clearing conversation history:', error);
    return false;
  }
}

export async function getJournalPrompts(): Promise<string[]> {
  try {
    const response = await apiRequest('GET', '/api/journal/prompts');
    const data = await response.json();
    return data.prompts || [];
  } catch (error) {
    console.error('Error getting journal prompts:', error);
    return [
      'Reflect on a time when you felt most alive and engaged. What elements were present?',
      'What values do you hold that you\'re not currently honoring in your daily life?',
      'If you could give advice to your younger self, what would you say and why?'
    ];
  }
}

export async function getDailyInsight(): Promise<{
  quote: string;
  author: string;
  reflection: string;
}> {
  try {
    const response = await apiRequest('GET', '/api/daily-insight');
    return await response.json();
  } catch (error) {
    console.error('Error getting daily insight:', error);
    return {
      quote: 'The meaning of life is not simply to exist, to survive, but to move ahead, to go up, to achieve, to conquer.',
      author: 'Arnold Schwarzenegger',
      reflection: 'Your AI Muse suggests reflecting on a time when you felt most accomplished. What motivated you then?'
    };
  }
}

export interface PathfinderResult {
  strengthsData: {
    selfAwareness: number;
    directionClarity: number;
    emotionalIntelligence: number;
    overallProgress: number;
  };
  suggestedPaths: string[];
  insight: string;
}

export async function analyzePathfinderResults(
  answers: Record<string, any>
): Promise<PathfinderResult> {
  try {
    const response = await apiRequest('POST', '/api/pathfinder/analyze', { answers });
    const data = await response.json();
    return {
      strengthsData: data.result.strengthsData,
      suggestedPaths: data.result.suggestedPaths,
      insight: data.insight
    };
  } catch (error) {
    console.error('Error analyzing pathfinder results:', error);
    throw new Error('Failed to analyze pathfinder results');
  }
}

export async function generateDailyChallenges(): Promise<void> {
  try {
    await apiRequest('POST', '/api/quests/generate');
  } catch (error) {
    console.error('Error generating daily challenges:', error);
    throw new Error('Failed to generate daily challenges');
  }
}
