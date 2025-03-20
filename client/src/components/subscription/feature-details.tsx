import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  BookOpen, 
  Brain, 
  Calendar, 
  Compass, 
  Trophy, 
  PenTool, 
  Users, 
  Bot,
  Target,
  Lightbulb,
  BookMarked,
  HeartHandshake
} from "lucide-react";
import React from "react";

interface FeatureInfo {
  title: string;
  description: string;
  icon: React.ReactNode;
  benefits: string[];
  details: string;
}

interface FeatureDetailsProps {
  feature: string;
  trigger: React.ReactNode;
  children?: React.ReactNode;
}

export function getFeatureDetails(featureKey: string): {
  title: string;
  description: string;
  icon: React.ReactNode;
} {
  const fullDetails = featureDetailsMap[featureKey] || defaultFeatureDetails;
  return {
    title: fullDetails.title,
    description: fullDetails.description,
    icon: fullDetails.icon,
  };
}

export function FeatureDetails({ feature, trigger, children }: FeatureDetailsProps) {
  const featureKey = Object.keys(featureDetailsMap).find(
    key => featureDetailsMap[key].title.toLowerCase() === feature.toLowerCase()
  );
  
  const details = featureKey 
    ? featureDetailsMap[featureKey]
    : { 
        title: feature, 
        description: children as string || "Feature details not available.",
        icon: <Lightbulb className="h-4 w-4" />,
        benefits: [],
        details: children as string || ""
      };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <div className="flex items-center gap-2">
            <span className="bg-primary/10 p-2 rounded-full">
              {details.icon}
            </span>
            <DialogTitle>{details.title}</DialogTitle>
          </div>
          <DialogDescription>
            {details.description}
          </DialogDescription>
        </DialogHeader>
        <div className="mt-4 space-y-4">
          {details.benefits.length > 0 && (
            <div>
              <h4 className="font-medium mb-2">Key Benefits</h4>
              <ul className="list-disc pl-5 space-y-1">
                {details.benefits.map((benefit, index) => (
                  <li key={index}>{benefit}</li>
                ))}
              </ul>
            </div>
          )}
          {details.details && (
            <div>
              <h4 className="font-medium mb-2">How It Works</h4>
              <p className="text-sm text-muted-foreground">{details.details}</p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

const defaultFeatureDetails: FeatureInfo = {
  title: "Feature",
  description: "Details about this feature.",
  icon: <Lightbulb className="h-4 w-4" />,
  benefits: [],
  details: ""
};

const featureDetailsMap: Record<string, FeatureInfo> = {
  "daily_quests": {
    title: "Daily Quests",
    description: "Personalized daily tasks designed to help you build positive habits and make progress toward your goals.",
    icon: <Calendar className="h-4 w-4" />,
    benefits: [
      "Build consistent habits through gamified daily tasks",
      "Track completion and earn XP to visualize progress",
      "Tailored to your specific growth path and goals",
      "Gradually increases in challenge as you develop",
    ],
    details: "Our quest system analyzes your goals, strengths, and current growth stage to generate meaningful, achievable daily tasks. Each completed quest contributes to your overall journey progress and unlocks achievements. The AI continuously optimizes quest assignments based on your completion patterns and feedback."
  },
  "journey_tracking": {
    title: "Journey Tracking",
    description: "Visualize your personal growth journey with detailed progress tracking across multiple dimensions.",
    icon: <Compass className="h-4 w-4" />,
    benefits: [
      "Visualize progress across multiple growth dimensions",
      "Identify patterns and breakthrough moments",
      "Set milestones and celebrate achievements",
      "Generate shareable progress reports",
    ],
    details: "The Journey feature creates a visual timeline of your personal development path. It tracks metrics like consistency, challenge completion, skill development, and emotional well-being. Regular assessments help measure progress, while AI-powered insights identify patterns and suggest new growth opportunities. Your journey is completely private unless you choose to share specific milestones."
  },
  "community_access": {
    title: "Community Access",
    description: "Connect with like-minded individuals on similar growth paths to share experiences, advice, and motivation.",
    icon: <Users className="h-4 w-4" />,
    benefits: [
      "Connect with people sharing similar growth journeys",
      "Exchange tips and experiences in a supportive environment",
      "Participate in challenges and collective goal-setting",
      "Learn from others' experiences and insights",
    ],
    details: "Our community platform allows you to share your journey, ask questions, and provide support to others. You can join interest groups, participate in guided discussions, and find accountability partners. All community interactions adhere to strict guidelines to maintain a positive, supportive atmosphere focused on growth and mutual encouragement."
  },
  "journaling": {
    title: "Digital Journal",
    description: "A structured journaling system with AI-guided prompts to support reflection and personal insights.",
    icon: <PenTool className="h-4 w-4" />,
    benefits: [
      "Process thoughts and emotions with guided reflection",
      "Identify patterns and insights through consistent journaling",
      "Track mood and personal growth over time",
      "Receive personalized prompts based on your journey",
    ],
    details: "Our digital journal provides structured templates and AI-generated prompts tailored to your current challenges and goals. The system identifies patterns in your entries to surface insights about your progress and emotional state. Advanced encryption ensures your journal remains completely private, while you can optionally share specific reflections with your AI mentor for deeper guidance."
  },
  "ai_mentor": {
    title: "AI Mentor",
    description: "Your personalized AI growth companion, offering guidance, support, and insights based on your unique journey.",
    icon: <Bot className="h-4 w-4" />,
    benefits: [
      "Receive personalized guidance and feedback",
      "Process challenges through reflective conversation",
      "Gain insights into patterns and growth opportunities",
      "Access on-demand support for any situation",
    ],
    details: "The AI Mentor adapts to your communication style and needs, offering personalized guidance through conversation. Unlike generic AI assistants, it maintains context of your entire journey, building a relationship that deepens over time. The mentor can operate in different modes—from deeply reflective to action-oriented—based on your current needs and can integrate insights from your journal, assessments, and progress data."
  },
  "advanced_assessments": {
    title: "Advanced Assessments",
    description: "Comprehensive assessments to identify your strengths, growth opportunities, and optimal development paths.",
    icon: <Target className="h-4 w-4" />,
    benefits: [
      "Gain deep insights into your strengths and growth areas",
      "Track development across multiple dimensions over time",
      "Receive personalized growth recommendations",
      "Benchmark progress with longitudinal comparisons",
    ],
    details: "Our assessment system combines validated psychological tools with proprietary algorithms to create a comprehensive profile of your strengths, motivations, and growth opportunities. Regular reassessments track your development over time, with detailed visualizations to highlight progress. The AI synthesizes assessment data with your activity patterns to continuously refine and personalize your growth journey."
  },
  "personal_agent": {
    title: "Personal Agent",
    description: "An AI-powered agent that takes action on your behalf, creating plans, finding resources, and generating exercises tailored to your needs.",
    icon: <HeartHandshake className="h-4 w-4" />,
    benefits: [
      "Receive actionable plans tailored to your goals",
      "Discover curated resources matched to your learning style",
      "Get personalized exercises to develop specific skills",
      "Automate progress tracking and insight generation",
    ],
    details: "Your Personal Agent goes beyond conversation to take concrete actions that support your growth. It can create detailed action plans, curate resources from our extensive library, generate custom exercises, and analyze your progress data for meaningful insights. The agent continuously learns from your feedback and results to refine its recommendations and better align with your unique needs and preferences."
  },
  "action_planning": {
    title: "Action Planning",
    description: "Structured goal-setting and planning tools to transform aspirations into achievable steps with AI-assisted optimization.",
    icon: <Target className="h-4 w-4" />,
    benefits: [
      "Break down large goals into actionable steps",
      "Receive AI-optimized plans based on your capacity and constraints",
      "Track progress with visual dashboards",
      "Adjust plans dynamically based on your progress",
    ],
    details: "Our action planning system helps you define clear goals and break them down into manageable steps. The AI analyzes your schedule, energy patterns, and previous completion rates to suggest optimal timelines and approaches. Built-in accountability features help you stay on track, while the system automatically adjusts expectations and steps based on your real-world progress and changing circumstances."
  },
  "resource_library": {
    title: "Resource Library",
    description: "A curated collection of growth resources matched to your learning style, interests, and current development needs.",
    icon: <BookMarked className="h-4 w-4" />,
    benefits: [
      "Access personalized recommendations from thousands of resources",
      "Find content matched to your learning style and preferences",
      "Track comprehension and application of resources",
      "Discover new perspectives and approaches to growth",
    ],
    details: "Our resource library contains thousands of carefully vetted articles, exercises, videos, and tools for personal development. The recommendation system matches resources to your specific needs, learning style, and current growth challenges. You can save favorites, track completion, and provide feedback to improve future recommendations. The library is continuously updated with new content and personalized based on your interaction patterns."
  }
};