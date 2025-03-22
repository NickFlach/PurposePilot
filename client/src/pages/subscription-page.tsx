import { useState, useEffect, useRef } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, X, Loader2, ArrowRight, HelpCircle } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';
import { OnboardingGuide } from '@/components/subscription/onboarding-guide';
import { PlanFeatures } from '@/components/subscription/plan-features';
import { FAQSection } from '@/components/subscription/faq-section';
import { PlanDetailsModal } from '@/components/subscription/plan-details-modal';
import { BillingHistory } from '@/components/subscription/billing-history';

interface SubscriptionPlan {
  id: number;
  displayName: string;
  name: string;
  description: string;
  price: number;
  features: string[];
  tier: string;
  active: boolean;
}

interface Subscription {
  id: number;
  userId: number;
  planId: number;
  status: string;
  stripeSubscriptionId: string | null;
  currentPeriodStart: string;
  currentPeriodEnd: string;
  cancelAtPeriodEnd: boolean;
  plan?: SubscriptionPlan;
}

export default function SubscriptionPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [loadingPlanId, setLoadingPlanId] = useState<number | null>(null);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [activePlanTab, setActivePlanTab] = useState<string>('all');
  const plansRef = useRef<HTMLDivElement>(null);

  // Use hardcoded subscription plans instead of fetching from API
  const [plansData, setPlansData] = useState<SubscriptionPlan[]>([
    {
      id: 1,
      displayName: 'Basic Plan',
      name: 'basic',
      description: 'Essential tools for personal growth',
      price: 299, // $2.99 in cents
      features: [
        'Personal growth tracking',
        'Daily reflection prompts',
        'Basic community access',
        'Weekly progress insights'
      ],
      tier: 'basic',
      active: true
    },
    {
      id: 2,
      displayName: 'AI Mentor Plan',
      name: 'mentor',
      description: 'Personalized AI guidance for your journey',
      price: 1299, // $12.99 in cents
      features: [
        'Everything in Basic',
        'Unlimited AI mentor sessions',
        'Personalized growth recommendations',
        'Advanced insight tracking',
        'Full community access'
      ],
      tier: 'mentor',
      active: true
    },
    {
      id: 3,
      displayName: 'Premium Plan',
      name: 'premium',
      description: 'Complete experience with advanced growth tools',
      price: 3299, // $32.99 in cents
      features: [
        'Everything in AI Mentor',
        'Priority support',
        'Agent-powered personalized actions',
        'Advanced analytics dashboard',
        'Goal achievement forecasting',
        'Exclusive workshop access'
      ],
      tier: 'premium',
      active: true
    }
  ]);
  const plansLoading = false;

  // Fetch current subscription
  const { data: currentSubscriptionData, isLoading: subscriptionLoading } = useQuery({
    queryKey: ['/api/subscription/current'],
    queryFn: async () => {
      const res = await fetch('/api/subscription/current');
      if (!res.ok) throw new Error('Failed to fetch current subscription');
      const data = await res.json();
      return data.subscription as Subscription | null;
    },
    enabled: !!user
  });

  const handleSubscribe = async (planId: number) => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to subscribe to a plan",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoadingPlanId(planId);
      
      const response = await apiRequest('POST', '/api/subscription/create-checkout-session', { planId });
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No checkout URL returned');
      }
    } catch (error) {
      console.error('Subscription error:', error);
      toast({
        title: "Subscription failed",
        description: "There was a problem initiating your subscription. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingPlanId(null);
    }
  };

  const handleCancelSubscription = async () => {
    if (!currentSubscriptionData) return;
    
    try {
      const response = await apiRequest('POST', '/api/subscription/cancel', {});
      const data = await response.json();
      
      if (data.success) {
        queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
        toast({
          title: "Subscription canceled",
          description: "Your subscription will be canceled at the end of the current billing period.",
        });
      } else {
        throw new Error('Failed to cancel subscription');
      }
    } catch (error) {
      console.error('Cancellation error:', error);
      toast({
        title: "Cancellation failed",
        description: "There was a problem canceling your subscription. Please try again.",
        variant: "destructive"
      });
    }
  };
  
  const handleManageSubscription = async () => {
    try {
      setLoadingPlanId(-1); // Use -1 as loading indicator for manage subscription
      
      const response = await apiRequest('POST', '/api/subscription/customer-portal', {});
      const data = await response.json();
      
      if (data.url) {
        window.location.href = data.url;
      } else {
        throw new Error('No portal URL returned');
      }
    } catch (error) {
      console.error('Management portal error:', error);
      toast({
        title: "Portal access failed",
        description: "There was a problem accessing the subscription management portal. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingPlanId(null);
    }
  };
  
  const handleStartTrial = async () => {
    if (!user) {
      toast({
        title: "Authentication required",
        description: "Please log in to start a free trial",
        variant: "destructive"
      });
      return;
    }

    try {
      setLoadingPlanId(1); // Basic plan ID for trial
      
      const response = await apiRequest('POST', '/api/subscription/start-trial', {});
      const data = await response.json();
      
      if (data.success) {
        toast({
          title: "Trial started!",
          description: "Your 7-day free trial of the Basic plan has started. Enjoy!",
          variant: "default"
        });
        
        // Refetch current subscription
        queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
      } else {
        throw new Error(data.message || 'Failed to start trial');
      }
    } catch (error) {
      console.error('Trial start error:', error);
      toast({
        title: "Trial activation failed",
        description: error instanceof Error ? error.message : "There was a problem starting your free trial. Please try again.",
        variant: "destructive"
      });
    } finally {
      setLoadingPlanId(null);
    }
  };

  const handlePlanSelect = (tier: string) => {
    setActivePlanTab(tier);
    setShowOnboarding(false);
    // Scroll to the plan cards
    if (plansRef.current) {
      plansRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  };

  // Check if a subscription session is in the URL
  useEffect(() => {
    const checkSession = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      const sessionId = urlParams.get('session_id');
      
      if (sessionId) {
        try {
          const response = await fetch(`/api/subscription/session?sessionId=${sessionId}`);
          const data = await response.json();
          
          if (data.success) {
            queryClient.invalidateQueries({ queryKey: ['/api/subscription/current'] });
            // Clean up URL
            window.history.replaceState({}, document.title, window.location.pathname);
            
            toast({
              title: "Subscription successful",
              description: "Your subscription has been activated successfully!",
            });
          }
        } catch (error) {
          console.error('Session verification error:', error);
          toast({
            title: "Verification failed",
            description: "There was a problem verifying your subscription. Please contact support.",
            variant: "destructive"
          });
        }
      }
    };
    
    checkSession();
  }, [toast]);

  // Check if this is a new user who hasn't seen the onboarding
  useEffect(() => {
    const hasSeenOnboarding = localStorage.getItem('subscription_onboarding_shown');
    if (!hasSeenOnboarding && !currentSubscriptionData) {
      setShowOnboarding(true);
      localStorage.setItem('subscription_onboarding_shown', 'true');
    }
  }, [currentSubscriptionData]);

  if (plansLoading || subscriptionLoading) {
    return (
      <div className="flex items-center justify-center min-h-[70vh]">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }

  const plans = plansData || [];
  const currentSubscription = currentSubscriptionData;
  
  const isPlanActive = (planId: number) => {
    return currentSubscription?.planId === planId && 
           (currentSubscription?.status === 'active' || currentSubscription?.status === 'canceling');
  };

  const filteredPlans = activePlanTab === 'all' 
    ? plans 
    : plans.filter(plan => plan.tier === activePlanTab);

  return (
    <div className="container mx-auto py-12">
      {showOnboarding ? (
        <div className="mb-10">
          <OnboardingGuide 
            onPlanSelect={handlePlanSelect} 
            onClose={() => setShowOnboarding(false)} 
          />
        </div>
      ) : (
        <div className="mb-10 text-center">
          <h1 className="text-4xl font-bold mb-4">Choose Your Growth Path</h1>
          <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
            Invest in your personal development with our flexible subscription plans designed to support your unique journey.
          </p>
          <Button 
            variant="outline" 
            className="mt-4"
            onClick={() => setShowOnboarding(true)}
          >
            Help Me Choose <HelpCircle className="ml-2 h-4 w-4" />
          </Button>
        </div>
      )}

      {/* Free Trial Banner */}
      {!currentSubscription && (
        <div className="mb-12 max-w-2xl mx-auto">
          <div className="bg-primary/10 border border-primary/30 rounded-lg p-6 shadow-sm">
            <h2 className="text-2xl font-semibold mb-2">Try Project Aletheia For Free!</h2>
            <div className="mb-4">
              <p className="text-muted-foreground">
                Start your 7-day free trial of the Basic Plan today. No credit card required!
              </p>
              <ul className="mt-4 space-y-2">
                <li className="flex items-center">
                  <Check className="h-4 w-4 text-primary mr-2" /> Personal growth tracking
                </li>
                <li className="flex items-center">
                  <Check className="h-4 w-4 text-primary mr-2" /> Daily reflection prompts
                </li>
                <li className="flex items-center">
                  <Check className="h-4 w-4 text-primary mr-2" /> Basic community access
                </li>
              </ul>
            </div>
            <Button 
              variant="default" 
              className="w-full md:w-auto"
              onClick={handleStartTrial}
              disabled={loadingPlanId === 1}
            >
              {loadingPlanId === 1 ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Starting Trial...
                </>
              ) : (
                "Start Your Free Trial"
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Current subscription status */}
      {currentSubscription && (
        <div className="mb-12 max-w-2xl mx-auto">
          <div className="bg-card border rounded-lg p-6 shadow-sm">
            <h2 className="text-2xl font-semibold mb-2">Your Current Subscription</h2>
            <div className="flex items-center gap-2 mb-4">
              <Badge variant={currentSubscription.status === 'active' ? 'default' : 'outline'}>
                {currentSubscription.status === 'active' 
                  ? 'Active' 
                  : currentSubscription.status === 'canceling' 
                  ? 'Canceling' 
                  : currentSubscription.status}
              </Badge>
              <p className="text-sm text-muted-foreground">
                {currentSubscription.status === 'active' 
                  ? 'Your subscription is active.' 
                  : currentSubscription.status === 'canceling' 
                  ? 'Your subscription will end on the current billing period.' 
                  : 'Your subscription is pending activation.'}
              </p>
            </div>
            <div className="mb-4">
              <p><strong>Plan:</strong> {currentSubscription.plan?.displayName}</p>
              <p><strong>Renews:</strong> {new Date(currentSubscription.currentPeriodEnd).toLocaleDateString()}</p>
            </div>
            <div className="flex gap-3">
              {currentSubscription.status === 'active' && (
                <Button variant="outline" onClick={handleCancelSubscription}>
                  Cancel Subscription
                </Button>
              )}
              <Button 
                variant="default" 
                onClick={handleManageSubscription}
                disabled={loadingPlanId === -1}
              >
                {loadingPlanId === -1 ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                    Opening Portal...
                  </>
                ) : (
                  "Manage Subscription"
                )}
              </Button>
            </div>
            
            {/* Billing History Component */}
            <BillingHistory />
          </div>
        </div>
      )}

      {/* Plan filtering tabs */}
      <div className="mb-8" ref={plansRef}>
        <Tabs 
          defaultValue="all" 
          value={activePlanTab} 
          onValueChange={setActivePlanTab}
          className="w-full max-w-md mx-auto"
        >
          <TabsList className="grid grid-cols-4 w-full">
            <TabsTrigger value="all">All Plans</TabsTrigger>
            <TabsTrigger value="basic">Basic</TabsTrigger>
            <TabsTrigger value="mentor">AI Mentor</TabsTrigger>
            <TabsTrigger value="premium">Premium</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Subscription plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
        {filteredPlans.map(plan => (
          <Card 
            key={plan.id} 
            className={`flex flex-col ${plan.tier === 'premium' ? 'border-primary border-2 relative overflow-hidden' : ''}`}
          >
            {plan.tier === 'premium' && (
              <div className="absolute top-0 right-0 bg-primary text-primary-foreground py-1 px-3 transform rotate-45 translate.x-[25%] translate-y-[25%] origin-bottom-left">
                Popular
              </div>
            )}
            {plan.tier === 'basic' && (
              <div className="absolute top-0 right-0 bg-green-600 text-white py-1 px-3 transform rotate-45 translate.x-[25%] translate-y-[25%] origin-bottom-left">
                Free Trial
              </div>
            )}
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {plan.displayName}
                {plan.tier === 'premium' && (
                  <Badge className="ml-2 invisible">POPULAR</Badge>
                )}
              </CardTitle>
              <CardDescription>{plan.description}</CardDescription>
              <div className="mt-2">
                <span className="text-3xl font-bold">${(plan.price / 100).toFixed(2)}</span>
                <span className="text-muted-foreground ml-1">/month</span>
              </div>
            </CardHeader>
            <CardContent className="flex-grow">
              <Separator className="mb-4" />
              
              {/* Detailed plan features */}
              <PlanFeatures tier={plan.tier as 'basic' | 'mentor' | 'premium'} />
              
              {/* View details button with modal */}
              <div className="mt-6 text-center">
                <PlanDetailsModal 
                  planTier={plan.tier as 'basic' | 'mentor' | 'premium'}
                  trigger={
                    <Button variant="link" size="sm" className="text-xs">
                      Full Plan Details <ArrowRight className="h-3 w-3 ml-1" />
                    </Button>
                  }
                  onSubscribe={() => handleSubscribe(plan.id)}
                />
              </div>
            </CardContent>
            <CardFooter className={plan.tier === 'basic' ? 'flex flex-col gap-2' : ''}>
              {plan.tier === 'basic' && !isPlanActive(plan.id) && !currentSubscription && (
                <Button 
                  className="w-full" 
                  variant="default"
                  disabled={loadingPlanId !== null}
                  onClick={handleStartTrial}
                >
                  {loadingPlanId === plan.id ? (
                    <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  ) : (
                    'Start Free Trial'
                  )}
                </Button>
              )}
              
              <Button 
                className="w-full" 
                variant={plan.tier === 'premium' ? 'default' : (plan.tier === 'basic' && !currentSubscription ? 'outline' : 'outline')}
                disabled={loadingPlanId !== null || isPlanActive(plan.id)}
                onClick={() => handleSubscribe(plan.id)}
              >
                {loadingPlanId === plan.id ? (
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                ) : (
                  isPlanActive(plan.id) ? 'Current Plan' : 'Subscribe'
                )}
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {/* FAQ Section */}
      <div className="mt-20 mb-16">
        <FAQSection />
      </div>

      {/* Money-back guarantee */}
      <div className="bg-muted p-8 rounded-lg mt-8 max-w-3xl mx-auto text-center">
        <h3 className="text-xl font-semibold mb-2">30-Day Money-Back Guarantee</h3>
        <p className="mb-4">
          Try any plan risk-free. If you're not completely satisfied with your subscription
          within 30 days, we'll refund your payment in full.
        </p>
        <Button variant="outline" onClick={() => setShowOnboarding(true)}>
          Help Me Choose the Right Plan
        </Button>
      </div>
    </div>
  );
}