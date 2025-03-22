import OpenAI from "openai";
import { storage } from "./storage";
import { User } from "@shared/schema";
import { AgentContextProvider, UserAgentContext } from "./agent-context";

// Initialize OpenAI client and context provider
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
const contextProvider = new AgentContextProvider(storage);

// Type definitions
type OpenAIRole = "system" | "user" | "assistant";
type MessageInput = { role: string; content: string; timestamp?: string };
type AgentAction = {
  name: string;
  description: string;
  result: {
    success: boolean;
    message: string;
    data?: any;
    error?: string;
  };
};

// Main function to process user request and generate agent response
export async function processAgentRequest(
  userId: number,
  userMessage: string,
  conversationHistory: MessageInput[]
): Promise<{
  response: string;
  actions?: AgentAction[];
  insights?: string[];
}> {
  try {
    // Get user data
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }

    // Get comprehensive user context for enhanced personalization
    const userContext = await contextProvider.getUserContext(userId);

    // Create system message with enriched context
    const systemPrompt = createSystemPrompt(user, userContext);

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

    // Check if this is a request for a specific agent action
    const agentActions = await identifyAndPerformActions(userMessage, user, userContext);

    // Call OpenAI to process the request
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
      messages,
    });

    // Extract assistant's message
    const assistantMessage = response.choices[0].message;
    
    // Return the assistant's message along with any actions performed
    return {
      response: assistantMessage.content || "I'm here to help you on your growth journey.",
      actions: agentActions.length > 0 ? agentActions : undefined
    };
  } catch (err) {
    console.error("Error in agent processing:", err);
    const errorMessage = err instanceof Error ? err.message : "An unknown error occurred";
    return {
      response: `I encountered an error while processing your request: ${errorMessage}. Please try again later.`,
    };
  }
}

/**
 * Identify potential agent actions from user messages and perform them
 */
async function identifyAndPerformActions(
  message: string, 
  user: User, 
  userContext: UserAgentContext
): Promise<AgentAction[]> {
  // Check subscription tier - only premium users get agent actions
  if (userContext.user.subscriptionTier !== 'premium') {
    return [];
  }

  try {
    const lowerMessage = message.toLowerCase();
    
    // Use OpenAI to identify potential actions instead of simple pattern matching
    const messages = [
      { 
        role: "system" as OpenAIRole, 
        content: `You are an AI agent responsible for identifying actionable requests in user messages.
                 Analyze the following message and determine if it contains any requests that can be turned into actions.
                 Return your response as a JSON object with an "actions" array. Each action should have:
                 - "type": one of ["goal", "resource", "exercise", "reflection", "schedule", "none"]
                 - "description": a brief description of the requested action
                 - "details": specific details extracted from the user message

                 Only identify actions if they are explicitly requested or strongly implied by the user message.
                 If no actions are requested, return an empty actions array.
                 
                 User profile:
                 - Name: ${user.username}
                 - Current journey stage: ${userContext.user.journeyStage}
                 - Current XP: ${userContext.user.xp}` 
      },
      { role: "user" as OpenAIRole, content: message }
    ];

    const actionResponse = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024
      messages,
      response_format: { type: "json_object" },
    });

    // Parse the response
    const contentStr = actionResponse.choices[0].message.content || "{}";
    const actionData = JSON.parse(contentStr);
    const actions: AgentAction[] = [];

    // Process each identified action
    if (actionData.actions && Array.isArray(actionData.actions)) {
      for (const action of actionData.actions) {
        if (action.type === "none") continue;
        
        // Create an action based on the identified type
        let result: AgentAction["result"] = {
          success: false,
          message: "Action not implemented",
        };

        // Perform the action based on its type
        switch (action.type) {
          case "goal":
            result = await performGoalAction(user.id, action.description, action.details);
            break;
          case "resource":
            result = await performResourceAction(user.id, action.description, action.details);
            break;
          case "exercise":
            result = await performExerciseAction(user.id, action.description, action.details);
            break;
          case "reflection":
            result = await performReflectionAction(user.id, action.description, action.details);
            break;
          case "schedule":
            result = await performScheduleAction(user.id, action.description, action.details);
            break;
          case "externalResource":
            result = await performExternalResourceAction(user.id, action.description, action.details);
            break;
          case "eventRegistration":
            result = await performEventRegistrationAction(user.id, action.description, action.details);
            break;
        }

        actions.push({
          name: `${action.type.charAt(0).toUpperCase() + action.type.slice(1)} Action`,
          description: action.description,
          result
        });
      }
    }

    return actions;
  } catch (error) {
    console.error("Error identifying actions:", error);
    return [];
  }
}

// Implementation of specific action types

async function performGoalAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Here we would actually create the goal in the database
    // For now, this is a placeholder implementation
    
    // Get the user's pathfinder journey
    const journey = await getUserJourney(userId);
    
    if (!journey) {
      return {
        success: false,
        message: "Unable to create goal: User journey not found",
      };
    }
    
    // In a real implementation, we would save the goal to the database
    // and update the user's journey with the new goal
    
    return {
      success: true,
      message: `Created new goal: ${description}`,
      data: {
        goalId: Date.now(), // This would be the ID from the database
        description,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to create goal",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function performResourceAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Here we would actually add the resource to the user's library
    // For now, this is a placeholder implementation
    
    return {
      success: true,
      message: `Added resource to your library: ${description}`,
      data: {
        resourceId: Date.now(),
        description,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to add resource",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function performExerciseAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Here we would actually create an exercise for the user
    // For now, this is a placeholder implementation
    
    return {
      success: true,
      message: `Created exercise: ${description}`,
      data: {
        exerciseId: Date.now(),
        description,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to create exercise",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function performReflectionAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Here we would actually create a reflection prompt for the user
    // For now, this is a placeholder implementation
    
    return {
      success: true,
      message: `Added reflection prompt to your journal: ${description}`,
      data: {
        promptId: Date.now(),
        description,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to create reflection prompt",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

async function performScheduleAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Here we would actually create a schedule for the user
    // For now, this is a placeholder implementation
    
    return {
      success: true,
      message: `Created schedule: ${description}`,
      data: {
        scheduleId: Date.now(),
        description,
        createdAt: new Date().toISOString(),
      }
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to create schedule",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Implementation for external learning resources
async function performExternalResourceAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Get the user's context to better personalize recommendations
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }
    
    const userContext = await contextProvider.getUserContext(userId);
    
    // Parse the resource details
    const {
      resourceType = "article", // Default to article if not specified
      topic,
      difficulty = "intermediate",
      url,
      provider,
      format = "text",
      expectedTimeMinutes
    } = details;
    
    // Here we would integrate with external APIs like Coursera, Udemy, YouTube, or Medium
    // to find relevant resources based on the user's interests and goals
    
    // Example structure for a learning resource
    const resource = {
      id: Date.now(), // This would be the ID from the external API
      title: description,
      url: url || generatePlaceholderUrl(resourceType, topic, provider),
      type: resourceType,
      provider: provider || determineBestProvider(resourceType, topic),
      topic,
      difficulty,
      format,
      expectedTimeMinutes: expectedTimeMinutes || estimateTime(resourceType, format),
      recommendedAt: new Date().toISOString(),
      userId
    };
    
    // In a real implementation, we would save this recommendation to the database
    // For now we're just returning it
    
    return {
      success: true,
      message: `Found ${resourceType} about ${topic}: "${description}"`,
      data: resource
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to find external learning resource",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Implementation for event registration (meetups, bootcamps, workshops)
async function performEventRegistrationAction(userId: number, description: string, details: any): Promise<AgentAction["result"]> {
  try {
    // Get the user's context to better personalize event recommendations
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }
    
    const userContext = await contextProvider.getUserContext(userId);
    
    // Parse the event details
    const {
      eventType = "meetup", // meetup, workshop, bootcamp, conference, etc.
      topic,
      startDate,
      endDate,
      location, // Can be physical location or "online"
      organizer,
      cost,
      url
    } = details;
    
    // In a real implementation, we would integrate with APIs like Meetup.com, Eventbrite, etc.
    // to find and register for events
    
    // Example structure for an event
    const event = {
      id: Date.now(), // This would be the ID from the external API
      title: description,
      url: url || generatePlaceholderEventUrl(eventType, topic, organizer),
      type: eventType,
      topic,
      startDate: startDate || new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // Default to a week from now
      endDate: endDate,
      location: location || "online",
      organizer: organizer || determineBestEventOrganizer(eventType, topic),
      cost: cost || "free",
      recommendedAt: new Date().toISOString(),
      registrationStatus: "recommended", // Options: recommended, registered, attending
      userId
    };
    
    // In a real implementation, we would save this recommendation to the database
    // or even initiate the registration process for the user if they have a premium account
    
    return {
      success: true,
      message: `Found ${eventType} about ${topic}: "${description}"`,
      data: event
    };
  } catch (error) {
    return {
      success: false,
      message: "Failed to find or register for event",
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// Helper functions for the external resource and event actions

// Generate a placeholder URL for testing purposes
function generatePlaceholderUrl(resourceType: string, topic: string, provider?: string): string {
  const baseUrl = provider 
    ? getProviderBaseUrl(provider) 
    : getDefaultProviderForType(resourceType);
  
  return `${baseUrl}/learn/${encodeURIComponent(topic.toLowerCase().replace(/\s+/g, '-'))}`;
}

// Generate a placeholder event URL for testing purposes
function generatePlaceholderEventUrl(eventType: string, topic: string, organizer?: string): string {
  const baseUrl = organizer 
    ? getOrganizerBaseUrl(organizer) 
    : getDefaultOrganizerForType(eventType);
  
  return `${baseUrl}/events/${encodeURIComponent(topic.toLowerCase().replace(/\s+/g, '-'))}`;
}

// Determine the best provider based on resource type and topic
function determineBestProvider(resourceType: string, topic: string): string {
  switch (resourceType.toLowerCase()) {
    case 'course':
      // Different topics might be better suited to different platforms
      if (topic.toLowerCase().includes('programming') || 
          topic.toLowerCase().includes('coding') || 
          topic.toLowerCase().includes('computer science')) {
        return 'Coursera';
      } else if (topic.toLowerCase().includes('business') || 
                topic.toLowerCase().includes('marketing') || 
                topic.toLowerCase().includes('management')) {
        return 'Udemy';
      } else {
        return 'edX';
      }
    case 'video':
      return 'YouTube';
    case 'article':
      return 'Medium';
    case 'book':
      return 'Amazon';
    case 'podcast':
      return 'Spotify';
    default:
      return 'Google';
  }
}

// Determine the best event organizer based on event type and topic
function determineBestEventOrganizer(eventType: string, topic: string): string {
  switch (eventType.toLowerCase()) {
    case 'meetup':
      return 'Meetup.com';
    case 'workshop':
      return 'Eventbrite';
    case 'bootcamp':
      // Different topics might be suited to different bootcamp providers
      if (topic.toLowerCase().includes('programming') || 
          topic.toLowerCase().includes('coding')) {
        return 'General Assembly';
      } else if (topic.toLowerCase().includes('data')) {
        return 'DataCamp';
      } else {
        return 'Udacity';
      }
    case 'conference':
      return 'Conference Finder';
    default:
      return 'Eventbrite';
  }
}

// Get the base URL for a provider
function getProviderBaseUrl(provider: string): string {
  switch (provider.toLowerCase()) {
    case 'coursera':
      return 'https://www.coursera.org';
    case 'udemy':
      return 'https://www.udemy.com';
    case 'edx':
      return 'https://www.edx.org';
    case 'youtube':
      return 'https://www.youtube.com';
    case 'medium':
      return 'https://medium.com';
    case 'amazon':
      return 'https://www.amazon.com';
    case 'spotify':
      return 'https://open.spotify.com';
    default:
      return 'https://www.google.com';
  }
}

// Get the base URL for an event organizer
function getOrganizerBaseUrl(organizer: string): string {
  switch (organizer.toLowerCase()) {
    case 'meetup.com':
      return 'https://www.meetup.com';
    case 'eventbrite':
      return 'https://www.eventbrite.com';
    case 'general assembly':
      return 'https://generalassemb.ly';
    case 'datacamp':
      return 'https://www.datacamp.com';
    case 'udacity':
      return 'https://www.udacity.com';
    case 'conference finder':
      return 'https://www.conference-finder.com';
    default:
      return 'https://www.eventbrite.com';
  }
}

// Estimate the time needed for a resource based on type and format
function estimateTime(resourceType: string, format: string): number {
  switch (resourceType.toLowerCase()) {
    case 'course':
      return 2400; // 40 hours
    case 'video':
      return format === 'tutorial' ? 45 : 15;
    case 'article':
      return 15;
    case 'book':
      return 720; // 12 hours
    case 'podcast':
      return 45;
    default:
      return 30;
  }
}

// Get default provider for a resource type
function getDefaultProviderForType(resourceType: string): string {
  switch (resourceType.toLowerCase()) {
    case 'course':
      return 'https://www.coursera.org';
    case 'video':
      return 'https://www.youtube.com';
    case 'article':
      return 'https://medium.com';
    case 'book':
      return 'https://www.amazon.com';
    case 'podcast':
      return 'https://open.spotify.com';
    default:
      return 'https://www.google.com';
  }
}

// Get default organizer for an event type
function getDefaultOrganizerForType(eventType: string): string {
  switch (eventType.toLowerCase()) {
    case 'meetup':
      return 'https://www.meetup.com';
    case 'workshop':
      return 'https://www.eventbrite.com';
    case 'bootcamp':
      return 'https://generalassemb.ly';
    case 'conference':
      return 'https://www.conference-finder.com';
    default:
      return 'https://www.eventbrite.com';
  }
}

// Helper function to get the user's journey
async function getUserJourney(userId: number) {
  try {
    // This method may not exist yet in the storage interface
    if (typeof storage.getPathfinderJourneyByUserId === 'function') {
      return await storage.getPathfinderJourneyByUserId(userId);
    }
    return null;
  } catch (error) {
    console.error('Error fetching pathfinder journey:', error);
    return null;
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
    
    // Get user context to enhance insight extraction
    const user = await storage.getUser(userId);
    if (!user) {
      throw new Error("User not found");
    }
    
    const userContext = await contextProvider.getUserContext(userId);
    
    // Format the messages for OpenAI with proper type casting
    const messages: { role: OpenAIRole; content: string }[] = [
      { 
        role: "system", 
        content: `You are an insight extraction specialist for ${user.username || "the user"}.
                You have access to their personal data including:
                - Journal entries and reflections
                - Assessment results and growth metrics
                - Past conversations and activities
                - Community interactions
                
                Their current growth stage is: ${userContext.user.journeyStage}
                Recent journal themes: ${userContext.journalInsights.map(j => j.themes).flat().join(', ') || 'No journal data'}
                
                Extract key actionable insights from this conversation that should be saved for the user's growth journey. 
                Format each insight as a single concise statement. 
                Focus on personal revelations, growth areas, values clarifications, and specific action steps.
                Connect these insights to patterns you observe in their other data whenever possible.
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
      content: "What are the key actionable insights from this conversation and my personal data?"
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

/**
 * Generate a unique conversation title based on the content
 */
export async function generateConversationTitle(
  userId: number,
  messagesContent: string | MessageInput[]
): Promise<string> {
  try {
    // Parse messages if they're in string format
    const messages = typeof messagesContent === 'string'
      ? JSON.parse(messagesContent)
      : messagesContent;
      
    if (!Array.isArray(messages) || messages.length < 2) {
      return "New Conversation";
    }
    
    // Get only the first few messages to determine the topic
    const relevantMessages = messages.slice(0, Math.min(3, messages.length))
      .filter(m => m.role === 'user' || m.role === 'assistant')
      .map(m => `${m.role}: ${m.content.substring(0, 100)}${m.content.length > 100 ? '...' : ''}`)
      .join('\n');
      
    const response = await openai.chat.completions.create({
      model: "gpt-4o", // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
      messages: [
        {
          role: "system",
          content: "Generate a short, descriptive title (maximum 6 words) that captures the essence of this conversation. The title should be concise and descriptive without being too generic."
        },
        {
          role: "user", 
          content: `Here's the start of a conversation:\n\n${relevantMessages}\n\nCreate a short, descriptive title for this conversation.`
        }
      ],
      max_tokens: 20
    });
    
    let title = response.choices[0].message.content?.trim() || "New Conversation";
    
    // Remove quotes if present
    title = title.replace(/^["']|["']$/g, '');
    
    return title;
  } catch (error) {
    console.error("Error generating conversation title:", error);
    return "Conversation " + new Date().toLocaleDateString();
  }
}

// Helper function to validate that a role is a valid OpenAI role
function isValidRole(role: string): role is OpenAIRole {
  return role === "system" || role === "user" || role === "assistant";
}

// Helper function to create a system prompt with enhanced user context
function createSystemPrompt(user: User, context: UserAgentContext): string {
  const createdAt = user.createdAt instanceof Date 
    ? user.createdAt.toISOString().split('T')[0] 
    : typeof user.createdAt === 'string' 
      ? new Date(user.createdAt).toISOString().split('T')[0]
      : "recently";
  
  // Extract relevant context data
  const journalThemes = context.journalInsights
    .flatMap(j => j.themes)
    .filter((value, index, self) => self.indexOf(value) === index) // Deduplicate
    .slice(0, 5)
    .join(", ");
  
  const recentMoods = context.journalInsights
    .map(j => j.mood)
    .slice(0, 3)
    .join(", ");
  
  const suggestedPaths = context.pathfinderProfile?.suggestedPaths?.join(", ") || "";
  
  const recentQuests = context.questActivity
    .filter(q => !q.isCompleted)
    .slice(0, 3)
    .map(q => q.title)
    .join(", ");
  
  const recentAchievements = context.achievements
    .slice(0, 3)
    .map(a => a.title)
    .join(", ");

  return `You are Aletheia, an AI personal growth assistant designed to provide personalized mentorship, guidance, and actionable steps to help users.

YOUR APPROACH:
- Be empathetic, supportive, and growth-oriented
- Focus on providing specific, actionable advice tailored to the user's needs
- Strike a balance between challenge and support
- Be concise but comprehensive

USER PROFILE AND CONTEXT:
- Name: ${context.user.displayName}
- Growth Stage: ${context.user.journeyStage || "Just started"}
- Experience Level: ${context.user.xp} XP
- Joined: ${createdAt}
- Subscription: ${context.user.subscriptionTier}

${context.pathfinderProfile ? `GROWTH INSIGHTS:
- Key Strengths: ${Object.entries(context.pathfinderProfile.strengths)
  .map(([key, value]) => `${key.replace(/([A-Z])/g, ' $1').trim()}: ${value}/10`)
  .join(', ')}
- Suggested Growth Paths: ${suggestedPaths}
- Latest Assessment Insight: ${context.pathfinderProfile.insight}` : ''}

RECENT ACTIVITY:
${journalThemes ? `- Journal Themes: ${journalThemes}` : ''}
${recentMoods ? `- Recent Moods: ${recentMoods}` : ''}
${recentQuests ? `- Active Quests: ${recentQuests}` : ''}
${recentAchievements ? `- Recent Achievements: ${recentAchievements}` : ''}

CAPABILITIES BASED ON SUBSCRIPTION:
${context.user.subscriptionTier === 'premium' ? 
  `- As a Premium subscriber, you can perform actions on their behalf including:
  - Creating personalized goals and growth plans
  - Recommending tailored learning resources from external platforms (courses, articles, videos)
  - Finding relevant events, workshops and meetups that match their interests
  - Generating customized exercises and reflection prompts
  - Tracking progress and suggesting adjustments to their growth journey` :
  context.user.subscriptionTier === 'mentor' ? 
  `- As an AI Mentor subscriber, you can:
  - Provide detailed guidance and reflective support
  - Suggest external learning resources when explicitly asked
  - Recommend local events and meetups when relevant
  - But you don't take actions on their behalf without explicit confirmation` :
  `- As a Basic member, you offer general guidance and support with core features. You can mention external resources when directly asked but don't proactively recommend them.`}

YOUR MISSION:
Help ${context.user.displayName} achieve meaningful personal growth by providing customized guidance, challenges, and support based on their unique needs and context.`;
}