import React from 'react';
import { Check, X, Info } from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { FeatureDetails, getFeatureDetails } from './feature-details';

interface PlanFeatureProps {
  feature: string;
  included: boolean | string;
  featureKey?: string;
}

export function PlanFeature({ feature, included, featureKey }: PlanFeatureProps) {
  const hasDetail = featureKey !== undefined;
  const { icon } = featureKey ? getFeatureDetails(featureKey) : { icon: <Info className="h-4 w-4" /> };
  
  return (
    <div className="flex items-center py-2 space-x-2">
      {typeof included === 'boolean' ? (
        included ? (
          <Check className="h-5 w-5 flex-shrink-0 text-green-500" />
        ) : (
          <X className="h-5 w-5 flex-shrink-0 text-gray-300 dark:text-gray-600" />
        )
      ) : (
        <span className="text-sm text-muted-foreground flex-shrink-0 min-w-[60px]">{included}</span>
      )}
      
      <span className="flex-grow">{feature}</span>
      
      {hasDetail && (
        <FeatureDetails feature={feature} trigger={
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button className="inline-flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground ml-1">
                  {icon}
                </button>
              </TooltipTrigger>
              <TooltipContent>
                <p>Click for details</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        }>
          {getFeatureDetails(featureKey).description}
        </FeatureDetails>
      )}
    </div>
  );
}

interface PlanFeaturesProps {
  tier: 'basic' | 'mentor' | 'premium';
}

export function PlanFeatures({ tier }: PlanFeaturesProps) {
  // Common features across all plans
  const commonFeatures = [
    { feature: "Personal Dashboard", included: true },
    { feature: "Daily Quests", included: true, key: "daily_quests" },
    { feature: "Journey Tracking", included: true, key: "journey_tracking" },
    { feature: "Community Access", included: true, key: "community_access" },
    { feature: "Digital Journal", included: true, key: "journaling" },
  ];
  
  // Features specific to AI Mentor plan and above
  const mentorFeatures = [
    { feature: "AI Mentor", included: tier === 'basic' ? "5/month" : "Unlimited", key: "ai_mentor" },
    { feature: "Advanced Assessments", included: tier !== 'basic', key: "advanced_assessments" },
    { feature: "Custom Growth Paths", included: tier !== 'basic' },
    { feature: "Progress Analytics", included: tier !== 'basic' },
  ];
  
  // Features specific to Premium plan
  const premiumFeatures = [
    { feature: "Personal Agent", included: tier === 'premium', key: "personal_agent" },
    { feature: "Action Planning", included: tier === 'premium', key: "action_planning" },
    { feature: "Resource Library", included: tier === 'premium' },
    { feature: "Priority Support", included: tier === 'premium' },
  ];

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-medium mb-2">Core Features</h3>
        <div className="space-y-1">
          {commonFeatures.map((item, index) => (
            <PlanFeature 
              key={index} 
              feature={item.feature} 
              included={item.included} 
              featureKey={item.key}
            />
          ))}
        </div>
      </div>
      
      <div>
        <h3 className="font-medium mb-2">AI Mentor Features</h3>
        <div className="space-y-1">
          {mentorFeatures.map((item, index) => (
            <PlanFeature 
              key={index} 
              feature={item.feature} 
              included={item.included} 
              featureKey={item.key}
            />
          ))}
        </div>
      </div>
      
      <div>
        <h3 className="font-medium mb-2">Premium Features</h3>
        <div className="space-y-1">
          {premiumFeatures.map((item, index) => (
            <PlanFeature 
              key={index} 
              feature={item.feature} 
              included={item.included} 
              featureKey={item.key}
            />
          ))}
        </div>
      </div>
    </div>
  );
}