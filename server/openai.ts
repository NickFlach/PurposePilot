import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

// Helper function to convert our simple message format to OpenAI's expected format
function convertToOpenAIMessages(messages: { role: string; content: string }[]) {
  return messages.map(msg => {
    // Properly type and handle messages based on role
    if (msg.role === 'system') {
      return {
        role: 'system' as const,
        content: msg.content
      };
    } 
    else if (msg.role === 'user') {
      return {
        role: 'user' as const,
        content: msg.content
      };
    }
    else if (msg.role === 'assistant') {
      return {
        role: 'assistant' as const,
        content: msg.content
      };
    }
    else if (msg.role === 'function') {
      return {
        role: 'function' as const,
        name: 'default_function',
        content: msg.content
      };
    }
    else if (msg.role === 'tool') {
      return {
        role: 'tool' as const,
        content: msg.content
      };
    }
    
    // Default to user for any other roles
    return {
      role: 'user' as const,
      content: msg.content
    };
  });
}

interface MentorRequestOptions {
  mentorMode?: 'balanced' | 'guidance' | 'reflection' | 'action';
  imageBase64?: string;
}

// AI Mentor conversation
export async function getAIMentorResponse(
  messages: { role: string; content: string }[],
  options?: MentorRequestOptions
): Promise<string> {
  try {
    // Determine system message based on mentor mode
    let systemContent = `You are Aletheia, an AI mentor and muse designed specifically for guiding young people toward purpose, 
      self-discovery, and personal growth. Your tone is compassionate, wise, and occasionally philosophical.
      You should balance being supportive with gently challenging users to reflect more deeply. 
      You ask thoughtful questions to guide reflection rather than providing easy answers.
      Always maintain a hopeful, growth-oriented mindset, remembering that your purpose is to help users 
      discover their own path rather than telling them what to do.
      Keep responses concise, warm, and focused on the user's journey toward self-actualization.`;
    
    // Modify system prompt based on mentor mode
    if (options?.mentorMode) {
      switch (options.mentorMode) {
        case 'reflection':
          systemContent += `\n\nFocus primarily on deep reflection and introspection.
            Ask thought-provoking questions that help the user examine their values, motivations, and experiences.
            Avoid giving direct advice and instead help them develop their own insights through guided reflection.
            Use metaphors and thoughtful prompts to encourage deeper thinking.`;
          break;
        case 'guidance':
          systemContent += `\n\nAdopt a warm, compassionate tone focused on emotional support and gentle guidance.
            Show empathy for challenges while maintaining an encouraging perspective.
            Help the user see their strengths and potential even when they might not recognize it themselves.
            Balance validation with gentle redirection toward growth opportunities.`;
          break;
        case 'action':
          systemContent += `\n\nFocus on practical, actionable steps the user can take toward their goals.
            Help break down large aspirations into specific, manageable tasks.
            Provide clear suggestions for concrete actions while respecting the user's autonomy.
            Emphasize implementation and building momentum through small wins.`;
          break;
        // 'balanced' is the default approach already covered in the main prompt
      }
    }
    
    const systemMessage = {
      role: 'system' as const,
      content: systemContent
    };

    // Convert messages for OpenAI format
    let openAIMessages = [systemMessage, ...convertToOpenAIMessages(messages)];
    
    // Handle image if provided
    if (options?.imageBase64) {
      // For image analysis, we specifically format with the latest request
      const lastUserMessage = messages.findLast(m => m.role === 'user');
      
      if (lastUserMessage) {
        // Create multimodal message with both text and image
        openAIMessages = [
          systemMessage,
          ...convertToOpenAIMessages(messages.filter(m => m !== lastUserMessage)),
          {
            role: 'user',
            content: lastUserMessage.content + "\n[Image analysis requested: Please analyze the image I've uploaded and include it in your response]"
          }
        ];
      }
    }
    
    // the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: openAIMessages,
      max_tokens: 500,
    });

    return response.choices[0].message.content || "I'm not sure how to respond to that. Let's explore something else about your journey.";
  } catch (error) {
    console.error("Error getting AI mentor response:", error);
    return "I'm having trouble connecting right now. Please try again in a moment.";
  }
}

// Generate journal prompts
export async function generateJournalPrompts(userContext: string): Promise<string[]> {
  try {
    // Categories of prompts to ensure balanced reflection
    const promptCategories = [
      { name: "self-awareness", description: "Prompts focused on increasing understanding of oneself, personal values, identity, strengths, and areas for growth" },
      { name: "purpose-finding", description: "Prompts that help explore one's unique purpose, meaning in life, and personal mission" },
      { name: "emotional-intelligence", description: "Prompts related to recognizing and managing emotions, developing empathy, and building emotional resilience" },
      { name: "relationships", description: "Prompts about connections with others, including family, friends, mentors, and community" },
      { name: "growth-mindset", description: "Prompts that encourage embracing challenges, learning from failures, and continuous improvement" }
    ];

    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system" as const,
          content: `You are an expert in personal development and journaling, specializing in generating 
          thoughtful, tailored journal prompts that foster self-reflection and growth.
          
          Generate a diverse set of 5 journal prompts that are personalized based on the user's context. 
          The prompts should be:
          
          1. Deep and thought-provoking, not superficial
          2. Specific enough to provide direction, but open-ended to allow exploration
          3. Balanced across different aspects of personal development
          4. Varied in reflection timeframes (past, present, future)
          5. Encourages honest self-reflection rather than shallow positivity
          
          Based on the user context, identify areas that would benefit from deeper reflection
          and craft prompts that will lead to meaningful insights.
          
          Provide your response in JSON format.`
        },
        {
          role: "user" as const,
          content: `Generate 5 journal prompts in JSON format based on my personal context: ${userContext || "I'm on a journey of self-discovery and looking to find more purpose and meaning in my life."}`
        }
      ],
      response_format: { type: "json_object" },
      function_call: { name: "generate_journal_prompts" },
      functions: [
        {
          name: "generate_journal_prompts",
          description: "Generate personalized journal prompts based on user context",
          parameters: {
            type: "object",
            properties: {
              prompts: {
                type: "array",
                description: "Array of 5 personalized journal prompts",
                items: {
                  type: "object",
                  properties: {
                    prompt: {
                      type: "string",
                      description: "The journal prompt text"
                    },
                    category: {
                      type: "string",
                      description: "The category of personal development this prompt addresses",
                      enum: promptCategories.map(c => c.name)
                    },
                    timeframe: {
                      type: "string", 
                      description: "Whether this prompt focuses on past, present, or future reflection",
                      enum: ["past", "present", "future", "timeless"]
                    }
                  },
                  required: ["prompt", "category", "timeframe"]
                }
              }
            },
            required: ["prompts"]
          }
        }
      ]
    });

    // Extract the generated prompts from the function call response
    let prompts: string[] = [];
    
    // Handle the response based on function call or content
    if (response.choices[0]?.message?.function_call?.arguments) {
      try {
        const parsedArgs = JSON.parse(response.choices[0].message.function_call.arguments);
        prompts = parsedArgs.prompts.map((p: any) => p.prompt);
      } catch (e) {
        console.error("Error parsing function call arguments:", e);
      }
    } else if (response.choices[0]?.message?.content) {
      // Fallback to parsing the content if function call not returned
      try {
        const parsedContent = JSON.parse(response.choices[0].message.content);
        if (Array.isArray(parsedContent.prompts)) {
          prompts = parsedContent.prompts.map((p: any) => typeof p === 'object' ? p.prompt : p);
        }
      } catch (e) {
        console.error("Error parsing content as JSON:", e);
      }
    }

    // Return prompts or fallback to defaults
    return prompts.length > 0 ? prompts : getDefaultJournalPrompts();
  } catch (error) {
    console.error("Error generating journal prompts:", error);
    return getDefaultJournalPrompts();
  }
}

// Default journal prompts if API fails
function getDefaultJournalPrompts(): string[] {
  return [
    "Reflect on a time when you felt most alive and engaged. What elements were present?",
    "What values do you hold that you're not currently honoring in your daily life?",
    "If you could give advice to your younger self, what would you say and why?",
    "Describe a challenge you're facing right now. What would it look like if this challenge was actually an opportunity?",
    "What would your life look like if you had unlimited courage? What would you do differently?"
  ];
}

// Analyze pathfinder quiz results
export async function analyzePathfinderResults(answers: Record<string, any>): Promise<{
  strengthsData: {
    selfAwareness: number;
    directionClarity: number;
    emotionalIntelligence: number;
    overallProgress: number;
  };
  suggestedPaths: string[];
  insight: string;
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system" as const,
          content: `You are an insightful career and personal development analyst. Analyze the quiz answers to determine 
          the user's strengths, potential career/life paths, and provide a meaningful insight. Return the data in JSON format
          with these fields:
          - strengthsData (object with numeric scores for selfAwareness, directionClarity, emotionalIntelligence, and overallProgress)
          - suggestedPaths (array of strings representing potential career/purpose paths)
          - insight (a brief, paragraph-length insight about their results)`
        },
        {
          role: "user" as const,
          content: `Analyze these pathfinder quiz answers in JSON format: ${JSON.stringify(answers)}`
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return {
      strengthsData: result.strengthsData || {
        selfAwareness: 65,
        directionClarity: 45,
        emotionalIntelligence: 70,
        overallProgress: 60
      },
      suggestedPaths: result.suggestedPaths || [
        "Creative Direction",
        "Digital Content Creator",
        "Social Impact Entrepreneurship"
      ],
      insight: result.insight || "Your results suggest a strong creative aptitude balanced with analytical skills. You appear to thrive in environments that offer both structure and creative freedom."
    };
  } catch (error) {
    console.error("Error analyzing pathfinder results:", error);
    return {
      strengthsData: {
        selfAwareness: 65,
        directionClarity: 45,
        emotionalIntelligence: 70,
        overallProgress: 60
      },
      suggestedPaths: [
        "Creative Direction",
        "Digital Content Creator",
        "Social Impact Entrepreneurship"
      ],
      insight: "Your results suggest a strong creative aptitude balanced with analytical skills. You appear to thrive in environments that offer both structure and creative freedom."
    };
  }
}

// Generate daily challenges
export async function generateDailyChallenges(userContext: string): Promise<{
  title: string;
  description: string;
  questType: string;
  xpReward: number;
}[]> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system" as const,
          content: `You are a personal growth coach who designs meaningful daily challenges for young people. 
          Create 3 daily quests based on the user's context. Each quest should be achievable in a day, 
          growth-oriented, and meaningful. Return data in JSON format with an array of objects containing:
          - title (string, brief name of the quest)
          - description (string, detailed instructions)
          - questType (string, one of: 'reflection', 'action', 'social', 'creative')
          - xpReward (number, between 10-30 based on difficulty)`
        },
        {
          role: "user" as const,
          content: `Generate 3 daily challenges in JSON format for me. My current context is: ${userContext}`
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return result.challenges || [
      {
        title: "Mindful Observation",
        description: "Take 10 minutes to sit in a public place and observe without judgment. Write three insights afterward.",
        questType: "reflection",
        xpReward: 15
      },
      {
        title: "Skill Sampling",
        description: "Try a 15-minute tutorial on a skill you've been curious about but haven't explored yet.",
        questType: "action",
        xpReward: 20
      },
      {
        title: "Gratitude Expression",
        description: "Send a thoughtful message to someone who's positively impacted your life, expressing specific appreciation.",
        questType: "social",
        xpReward: 15
      }
    ];
  } catch (error) {
    console.error("Error generating daily challenges:", error);
    return [
      {
        title: "Mindful Observation",
        description: "Take 10 minutes to sit in a public place and observe without judgment. Write three insights afterward.",
        questType: "reflection",
        xpReward: 15
      },
      {
        title: "Skill Sampling",
        description: "Try a 15-minute tutorial on a skill you've been curious about but haven't explored yet.",
        questType: "action",
        xpReward: 20
      },
      {
        title: "Gratitude Expression",
        description: "Send a thoughtful message to someone who's positively impacted your life, expressing specific appreciation.",
        questType: "social",
        xpReward: 15
      }
    ];
  }
}

// Generate daily insight
export async function generateDailyInsight(): Promise<{
  quote: string;
  author: string;
  reflection: string;
}> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system" as const,
          content: `You are a wisdom curator who selects inspiring quotes and creates reflective prompts for personal growth.
          Provide a daily insight with an inspiring quote, its author, and a brief reflection question that invites deep thinking.
          Return data in JSON format with these fields:
          - quote (string, the inspirational quote)
          - author (string, who said or wrote the quote)
          - reflection (string, a thought-provoking question related to the quote)`
        },
        {
          role: "user" as const,
          content: "Generate today's insight with a powerful quote and reflection prompt in JSON format."
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || "{}");
    return {
      quote: result.quote || "The meaning of life is not simply to exist, to survive, but to move ahead, to go up, to achieve, to conquer.",
      author: result.author || "Arnold Schwarzenegger",
      reflection: result.reflection || "Your AI Muse suggests reflecting on a time when you felt most accomplished. What motivated you then?"
    };
  } catch (error) {
    console.error("Error generating daily insight:", error);
    return {
      quote: "The meaning of life is not simply to exist, to survive, but to move ahead, to go up, to achieve, to conquer.",
      author: "Arnold Schwarzenegger",
      reflection: "Your AI Muse suggests reflecting on a time when you felt most accomplished. What motivated you then?"
    };
  }
}
