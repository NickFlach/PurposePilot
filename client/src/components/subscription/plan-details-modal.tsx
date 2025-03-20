import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PlanFeatures } from "./plan-features";
import { ArrowRight } from "lucide-react";

interface PlanDetailsModalProps {
  planTier: 'basic' | 'mentor' | 'premium';
  trigger: React.ReactNode;
  onSubscribe: () => void;
}

export function PlanDetailsModal({ planTier, trigger, onSubscribe }: PlanDetailsModalProps) {
  const planTitles = {
    basic: 'Basic Plan',
    mentor: 'AI Mentor Plan',
    premium: 'Premium Plan'
  };

  const planDescriptions = {
    basic: 'Essential tools for self-discovery and personal growth',
    mentor: 'AI-powered guidance and advanced growth tracking',
    premium: 'Comprehensive development with personal agent assistance'
  };

  const planPrices = {
    basic: 2,
    mentor: 12,
    premium: 32
  };

  const planBenefits = {
    basic: [
      'Access to core journal and daily quests features',
      'Basic journey tracking for personal growth',
      'Limited AI mentor sessions each month',
      'Community access for support and motivation',
    ],
    mentor: [
      'Unlimited AI mentor conversations',
      'Advanced assessments and insights',
      'Custom growth paths based on your strengths',
      'Progress analytics with trends and recommendations',
      'Everything in the Basic plan'
    ],
    premium: [
      'Personal Agent with action planning',
      'Resource recommendations for focused growth',
      'Priority support for all your questions',
      'Advanced growth tracking and analytics',
      'Everything in the AI Mentor plan'
    ]
  };

  const idealFor = {
    basic: [
      'Those beginning their personal development journey',
      'Users who want to establish growth habits',
      'People who need a structured approach to self-discovery',
      'Those on a budget but still seeking quality tools'
    ],
    mentor: [
      'Growth-oriented individuals seeking personalized guidance',
      'Those who value reflective conversations with an AI mentor',
      'Users who want data-driven insights about their progress',
      'People looking for a balanced approach to personal development'
    ],
    premium: [
      'Committed individuals seeking comprehensive growth support',
      'Professionals wanting to optimize their personal development',
      'Those who value proactive assistance and resource curation',
      'Users who want a complete system for life transformation'
    ]
  };

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="sm:max-w-[800px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{planTitles[planTier]}</DialogTitle>
          <DialogDescription>
            {planDescriptions[planTier]}
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4">
          <div className="text-3xl font-bold mb-6">
            ${planPrices[planTier]}<span className="text-base font-normal text-muted-foreground">/month</span>
          </div>

          <Tabs defaultValue="features" className="mt-6">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="features">Features</TabsTrigger>
              <TabsTrigger value="benefits">Key Benefits</TabsTrigger>
              <TabsTrigger value="ideal">Ideal For</TabsTrigger>
            </TabsList>
            <TabsContent value="features" className="py-4">
              <PlanFeatures tier={planTier} />
            </TabsContent>
            <TabsContent value="benefits" className="py-4">
              <h3 className="font-medium mb-4">What You Get</h3>
              <ul className="space-y-2">
                {planBenefits[planTier].map((benefit, index) => (
                  <li key={index} className="flex items-start">
                    <ArrowRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
            <TabsContent value="ideal" className="py-4">
              <h3 className="font-medium mb-4">This Plan is Perfect For:</h3>
              <ul className="space-y-2">
                {idealFor[planTier].map((ideal, index) => (
                  <li key={index} className="flex items-start">
                    <ArrowRight className="h-5 w-5 text-primary mr-2 mt-0.5 flex-shrink-0" />
                    <span>{ideal}</span>
                  </li>
                ))}
              </ul>
            </TabsContent>
          </Tabs>

          <div className="bg-muted p-4 rounded-lg mt-6">
            <h3 className="font-medium mb-2">30-Day Money-Back Guarantee</h3>
            <p className="text-sm text-muted-foreground mb-4">
              Try it risk-free. If you're not completely satisfied with your subscription
              within 30 days, we'll refund your payment in full.
            </p>
            <Button onClick={onSubscribe} className="w-full">
              {planTier === 'basic' ? 'Start with Basic' : 
               planTier === 'mentor' ? 'Get AI Mentor' : 'Go Premium'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}