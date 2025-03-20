import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { ArrowRight, ArrowLeft, Brain, Bot, Rocket, Star, CheckCircle2 } from 'lucide-react';

interface OnboardingGuideProps {
  onPlanSelect: (planTier: string) => void;
  onClose: () => void;
}

export function OnboardingGuide({ onPlanSelect, onClose }: OnboardingGuideProps) {
  const [currentStep, setCurrentStep] = useState(0);
  
  const steps = [
    {
      title: "Welcome to Project Aletheia",
      description: "Let's find the right subscription plan for your personal growth journey.",
      content: (
        <div className="space-y-6 py-4">
          <p className="text-center">
            Project Aletheia offers personalized plans to help you discover your purpose, build meaningful connections,
            and achieve personal growth through AI-powered mentorship and development tools.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 py-4">
            <div className="flex flex-col items-center text-center p-4 rounded-lg border bg-card">
              <Brain className="h-8 w-8 text-primary mb-2" />
              <h3 className="font-medium">AI Mentorship</h3>
              <p className="text-sm text-muted-foreground">Personalized guidance through your growth journey</p>
            </div>
            <div className="flex flex-col items-center text-center p-4 rounded-lg border bg-card">
              <Star className="h-8 w-8 text-primary mb-2" />
              <h3 className="font-medium">Structured Growth</h3>
              <p className="text-sm text-muted-foreground">Journey tracking, quests and achievements</p>
            </div>
            <div className="flex flex-col items-center text-center p-4 rounded-lg border bg-card">
              <Bot className="h-8 w-8 text-primary mb-2" />
              <h3 className="font-medium">Personal Agent</h3>
              <p className="text-sm text-muted-foreground">Smart assistance for real-world actions</p>
            </div>
          </div>
        </div>
      )
    },
    {
      title: "What are your goals?",
      description: "This helps us recommend the right plan for your needs.",
      content: (
        <div className="space-y-6 py-4">
          <Tabs defaultValue="discovery" className="w-full">
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="discovery">Self-Discovery</TabsTrigger>
              <TabsTrigger value="growth">Personal Growth</TabsTrigger>
              <TabsTrigger value="mastery">Life Mastery</TabsTrigger>
            </TabsList>
            <TabsContent value="discovery" className="pt-4">
              <div className="space-y-4">
                <h3 className="font-medium text-lg">You want to discover your path</h3>
                <p>Perfect for beginners on their personal development journey. You're looking to understand yourself better and find direction.</p>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="font-medium">Recommended Plan: Basic</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-2" 
                    onClick={() => onPlanSelect('basic')}
                  >
                    View Basic Plan <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="growth" className="pt-4">
              <div className="space-y-4">
                <h3 className="font-medium text-lg">You're actively working on personal growth</h3>
                <p>You're committed to making progress and want AI assistance to accelerate your journey with thoughtful guidance.</p>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="font-medium">Recommended Plan: AI Mentor</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-2" 
                    onClick={() => onPlanSelect('mentor')}
                  >
                    View AI Mentor Plan <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </TabsContent>
            <TabsContent value="mastery" className="pt-4">
              <div className="space-y-4">
                <h3 className="font-medium text-lg">You're ready for comprehensive transformation</h3>
                <p>You want the most advanced tools to take your life to the next level with AI-powered assistance across all areas.</p>
                <div className="bg-muted p-4 rounded-lg">
                  <p className="font-medium">Recommended Plan: Premium</p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    className="mt-2" 
                    onClick={() => onPlanSelect('premium')}
                  >
                    View Premium Plan <ArrowRight className="ml-2 h-4 w-4" />
                  </Button>
                </div>
              </div>
            </TabsContent>
          </Tabs>
        </div>
      )
    },
    {
      title: "Plan Comparison",
      description: "See how our subscription plans compare",
      content: (
        <div className="space-y-6 py-4">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr>
                  <th className="text-left p-2">Features</th>
                  <th className="p-2 text-center">Basic</th>
                  <th className="p-2 text-center">AI Mentor</th>
                  <th className="p-2 text-center">Premium</th>
                </tr>
              </thead>
              <tbody>
                <tr className="border-t">
                  <td className="p-2">Personal Dashboard</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Daily Quests</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Journey Tracking</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Community Access</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">AI Mentor Sessions</td>
                  <td className="p-2 text-center">5/month</td>
                  <td className="p-2 text-center">Unlimited</td>
                  <td className="p-2 text-center">Unlimited</td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Advanced Assessments</td>
                  <td className="p-2 text-center">—</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Personal Agent</td>
                  <td className="p-2 text-center">—</td>
                  <td className="p-2 text-center">—</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Action Planning</td>
                  <td className="p-2 text-center">—</td>
                  <td className="p-2 text-center">—</td>
                  <td className="p-2 text-center"><CheckCircle2 className="inline h-4 w-4 text-primary" /></td>
                </tr>
                <tr className="border-t">
                  <td className="p-2">Monthly Price</td>
                  <td className="p-2 text-center font-medium">$2</td>
                  <td className="p-2 text-center font-medium">$12</td>
                  <td className="p-2 text-center font-medium">$32</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )
    }
  ];

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleBack = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  return (
    <Card className="w-full max-w-4xl mx-auto">
      <CardHeader>
        <CardTitle>{steps[currentStep].title}</CardTitle>
        <CardDescription>{steps[currentStep].description}</CardDescription>
      </CardHeader>
      <CardContent>
        {steps[currentStep].content}
        
        <div className="flex justify-between mt-6">
          <Button 
            variant="outline" 
            onClick={currentStep === 0 ? onClose : handleBack}
          >
            {currentStep === 0 ? 'Skip Guide' : (
              <>
                <ArrowLeft className="mr-2 h-4 w-4" /> Back
              </>
            )}
          </Button>
          
          {currentStep < steps.length - 1 ? (
            <Button onClick={handleNext}>
              Next <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          ) : (
            <Button onClick={onClose}>
              View All Plans
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}