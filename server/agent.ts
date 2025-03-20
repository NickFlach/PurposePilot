import OpenAI from "openai";
import { storage } from "./storage";
import { User } from "@shared/schema";

// Initialize OpenAI client
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

// Type definitions
type OpenAIRole = "system" | "user" | "assistant";
type MessageInput = { role: string; content: string };

// Main function to process user request and generate agent response
export async function processAgentRequest(
  userId: number,
  userMessage: string,
  conversationHistory: MessageInput[]
): Promise<{
  response: string;
  actions?: Array<{
    name: string;
    description: string;
    result: any;
  }>;
}> {
  try {
    // Get user data
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Create system message with context
    const systemPrompt = createSystemPrompt(user);

    // Prepare messages for OpenAI
    const messages: { role: OpenAIRole; content: string }[] = [
      { role: "system", content: systemPrompt },
    ];
    
    // Add conversation history with proper role type validation
    for (const msg of conversationHistory) {
      if (isValidRole(msg.role)) {
        messages.push({
          role: msg.role as OpenAIRole,
          content: msg.content
        });
      }
    }
    
    // Add the current user message
    messages.push({ role: "user", content: userMessage });

    // Call OpenAI to process the request
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
      messages,
    });

    // Extract assistant's message
    const assistantMessage = response.choices[0].message;
    
    // Return the assistant's message
    return {
      response: assistantMessage.content || "I'm here to help you on your growth journey.",
    };
  } catch (err) {
    console.error("Error in agent processing:", err);
    const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
    return {
      response: `I encountered an error while processing your request: ${errorMessage}. Please try again later.`,
    };
  }
}

// Helper function to extract actionable insights from user conversations
export async function extractInsightsFromConversation(
  userId: number,
  conversation: MessageInput[]
): Promise<string[]> {
  try {
    // Filter the conversation to only valid roles for OpenAI
    const validConversation = conversation.filter(msg => isValidRole(msg.role));
    
    // Make sure we don't exceed the context limits
    const recentConversation = validConversation.slice(-10);
    
    // Format the messages for OpenAI with proper type casting
    const messages: { role: OpenAIRole; content: string }[] = [
      { 
        role: "system", 
        content: `Extract key actionable insights from this conversation that should be saved for the user's growth journey. 
                Format each insight as a single concise statement. 
                Focus on personal revelations, growth areas, values clarifications, and specific action steps.
                Return your response as a JSON object with an "insights" array containing the insight strings.`
      }
    ];
    
    // Add conversation messages with proper type handling
    for (const msg of recentConversation) {
      if (isValidRole(msg.role)) {
        messages.push({
          role: msg.role as OpenAIRole,
          content: msg.content
        });
      }
    }
    
    // Add the final question message
    messages.push({ 
      role: "user",
      content: "What are the key actionable insights from this conversation?"
    });
    
    // Call OpenAI for insight extraction
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
      messages,
      response_format: { type: "json_object" },
    });
    
    // Extract and parse insights
    let insights: string[] = [];
    try {
      const contentStr = response.choices[0].message.content || "{}";
      const result = JSON.parse(contentStr);
      if (result.insights && Array.isArray(result.insights)) {
        insights = result.insights.filter((insight: any) => typeof insight === 'string');
      }
    } catch (e) {
      console.error("Error parsing insights:", e);
      insights = [];
    }
    
    return insights;
  } catch (err) {
    console.error("Error extracting insights:", err);
    return [];
  }
}

// Helper function to validate that a role is a valid OpenAI role
function isValidRole(role: string): role is OpenAIRole {
  return role === "system" || role === "user" || role === "assistant";
}

// Helper function to create a system prompt with user context
function createSystemPrompt(user: User): string {
  const createdAt = user.createdAt instanceof Date 
    ? user.createdAt.toISOString().split('T')[0] 
    : typeof user.createdAt === 'string' 
      ? new Date(user.createdAt).toISOString().split('T')[0]
      : "recently";

  return `You are Aletheia, an AI personal growth assistant designed to provide personalized mentorship, guidance, and actionable steps to help users.

YOUR APPROACH:
- Be empathetic, supportive, and growth-oriented
- Focus on providing specific, actionable advice tailored to the user's needs
- Strike a balance between challenge and support
- Be concise but comprehensive

USER CONTEXT:
- Name: ${user.username || "User"}
- Current XP Level: ${user.xp || 0}
- Created account: ${createdAt}

YOUR MISSION:
Help the user achieve meaningful personal growth by providing customized guidance, challenges, and support based on their unique needs and context.`;
}