import { apiRequest } from "./queryClient";

export interface ConversationMessage {
  role: string;
  content: string;
}

export async function getAIMentorResponse(message: string): Promise<string> {
  try {
    // The API expects just the new message, the server will handle retrieving history
    const response = await apiRequest('POST', '/api/mentor/chat', { message });
    const data = await response.json();
    return data.message;
  } catch (error) {
    console.error('Error getting AI mentor response:', error);
    throw new Error('Failed to get response from AI mentor');
  }
}

export async function getConversationHistory(): Promise<ConversationMessage[]> {
  try {
    const response = await apiRequest('GET', '/api/mentor/conversation');
    const data = await response.json();
    return data.messages || [];
  } catch (error) {
    console.error('Error getting conversation history:', error);
    return [];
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
