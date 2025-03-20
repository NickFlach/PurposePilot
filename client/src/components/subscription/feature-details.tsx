import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { InfoIcon, MessageSquare, Bot, BarChart3, Users, BookOpen, CheckSquare, Map, Rocket } from 'lucide-react';

interface FeatureDetailsProps {
  feature: string;
  children: React.ReactNode;
  trigger?: React.ReactNode;
}

export function FeatureDetails({ feature, children, trigger }: FeatureDetailsProps) {
  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger || (
          <Button variant="ghost" size="sm" className="h-6 w-6 p-0 rounded-full">
            <InfoIcon className="h-4 w-4" />
            <span className="sr-only">More info about {feature}</span>
          </Button>
        )}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{feature}</DialogTitle>
          <DialogDescription>
            Learn more about this feature
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {children}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function getFeatureDetails(feature: string): {
  title: string;
  icon: React.ReactNode;
  description: React.ReactNode;
} {
  const featureMap: Record<string, { 
    title: string; 
    icon: React.ReactNode; 
    description: React.ReactNode;
  }> = {
    "ai_mentor": {
      title: "AI Mentor",
      icon: <MessageSquare className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            The AI Mentor is your personal growth companion, designed to provide guidance,
            reflection, and insights tailored to your unique journey.
          </p>
          <p>
            <strong>What you can do with AI Mentor:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Have natural conversations about your goals, challenges, and growth</li>
            <li>Receive personalized advice and insights based on your situation</li>
            <li>Get reflection prompts and exercises to deepen your self-awareness</li>
            <li>Explore different perspectives on your personal and professional development</li>
            <li>Track your progress and receive encouraging feedback</li>
          </ul>
          <p>
            The AI Mentor adapts to your needs and can focus on guidance, reflection, or action
            planning based on what you're looking for at any moment.
          </p>
        </div>
      )
    },
    "personal_agent": {
      title: "Personal Agent",
      icon: <Bot className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            The Aletheia Agent is an advanced AI assistant that can take meaningful actions to
            help you achieve your goals in the real world.
          </p>
          <p>
            <strong>What your Personal Agent can do:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Set up specific, achievable goals with deadlines and track progress</li>
            <li>Recommend tailored resources like books, courses, or articles</li>
            <li>Create personalized reflection prompts based on your journey</li>
            <li>Design custom exercises to build skills in specific areas</li>
            <li>Generate insights by analyzing patterns in your conversations and activities</li>
          </ul>
          <p>
            Unlike the AI Mentor which focuses on conversation, the Personal Agent is designed to
            take action and implement real-world tasks that move you forward.
          </p>
        </div>
      )
    },
    "journey_tracking": {
      title: "Journey Tracking",
      icon: <Map className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            Journey Tracking visualizes your personal growth path, helping you see how far
            you've come and where you're heading.
          </p>
          <p>
            <strong>Features of Journey Tracking:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Visual representation of your personal development journey</li>
            <li>Progress tracking across key growth dimensions</li>
            <li>Milestone celebration and achievement recognition</li>
            <li>Personalized path recommendations based on your assessments</li>
            <li>Historical view of your growth trajectory over time</li>
          </ul>
          <p>
            This feature helps maintain motivation by showing tangible evidence of your
            progress and growth over time.
          </p>
        </div>
      )
    },
    "daily_quests": {
      title: "Daily Quests",
      icon: <CheckSquare className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            Daily Quests are personalized micro-challenges designed to build momentum
            and create consistent growth through small, meaningful actions.
          </p>
          <p>
            <strong>How Daily Quests work:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Receive tailored daily challenges based on your goals and journey stage</li>
            <li>Track completion and earn experience points for your profile</li>
            <li>Build streaks to reinforce consistent personal development habits</li>
            <li>Unlock achievements as you complete various quest types</li>
            <li>Get increasing difficulty and complexity as you progress</li>
          </ul>
          <p>
            Daily Quests make personal growth engaging and gamified, helping you build
            momentum through consistent small actions.
          </p>
        </div>
      )
    },
    "advanced_assessments": {
      title: "Advanced Assessments",
      icon: <BarChart3 className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            Advanced Assessments provide deep insights into your strengths, values, and growth
            opportunities through comprehensive evaluation tools.
          </p>
          <p>
            <strong>Advanced Assessment types:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Purpose and Values Assessment - Discover what matters most to you</li>
            <li>Strengths Finder - Identify your natural talents and abilities</li>
            <li>Growth Mindset Evaluation - Assess your learning orientation</li>
            <li>Emotional Intelligence Analysis - Understand your emotional landscape</li>
            <li>Life Balance Assessment - See where you need more alignment</li>
          </ul>
          <p>
            These assessments are analyzed by our AI to provide personalized insights and
            recommendations for your growth journey.
          </p>
        </div>
      )
    },
    "community_access": {
      title: "Community Access",
      icon: <Users className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            The Aletheia Community connects you with like-minded individuals on their own
            personal growth journeys, creating opportunities for support and shared learning.
          </p>
          <p>
            <strong>Community features include:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Discussion forums focused on personal development topics</li>
            <li>Ability to share your journey milestones and achievements</li>
            <li>Comment and interaction with others' experiences</li>
            <li>Curated growth resources shared by community members</li>
            <li>Support and encouragement from others on similar paths</li>
          </ul>
          <p>
            Growth happens best in community, and this feature ensures you don't have
            to walk your journey alone.
          </p>
        </div>
      )
    },
    "journaling": {
      title: "Journaling",
      icon: <BookOpen className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            The Digital Journal provides a private space for reflection, with AI-generated
            prompts and insights to deepen your self-awareness.
          </p>
          <p>
            <strong>Journal features include:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Daily reflection prompts tailored to your journey stage</li>
            <li>Rich text editor with formatting options</li>
            <li>Private, secure storage of your thoughts and reflections</li>
            <li>Optional AI insights that analyze patterns in your entries</li>
            <li>Mood and growth tracking through journaling metadata</li>
          </ul>
          <p>
            Regular journaling is one of the most powerful habits for personal growth, and our
            digital journal makes it easy and insightful.
          </p>
        </div>
      )
    },
    "action_planning": {
      title: "Action Planning",
      icon: <Rocket className="h-5 w-5" />,
      description: (
        <div className="space-y-4">
          <p>
            Action Planning transforms your insights into concrete, actionable steps with
            AI-powered guidance to help you implement meaningful change.
          </p>
          <p>
            <strong>What Action Planning includes:</strong>
          </p>
          <ul className="list-disc pl-5 space-y-2">
            <li>Conversion of goals into specific, measurable action steps</li>
            <li>Priority setting and resource allocation guidance</li>
            <li>Accountability tracking with progress monitoring</li>
            <li>Obstacles anticipation and mitigation strategies</li>
            <li>Regular plan adjustments based on progress and feedback</li>
          </ul>
          <p>
            This premium feature bridges the gap between understanding and implementation,
            ensuring your personal insights lead to real-world transformation.
          </p>
        </div>
      )
    }
  };

  return featureMap[feature] || {
    title: feature,
    icon: <InfoIcon className="h-5 w-5" />,
    description: <p>No detailed information available for this feature.</p>
  };
}