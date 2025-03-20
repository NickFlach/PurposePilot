import { useState, useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Check, X, Loader2 } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { useQuery } from '@tanstack/react-query';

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

  // Fetch subscription plans
  const { data: plansData, isLoading: plansLoading } = useQuery({
    queryKey: ['/api/subscription/plans'],
    queryFn: async () => {
      const res = await fetch('/api/subscription/plans');
      if (!res.ok) throw new Error('Failed to fetch subscription plans');
      const data = await res.json();
      return data.plans as SubscriptionPlan[];
    }
  });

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

  return (
    <div className="container mx-auto py-12">
      <div className="text-center mb-16">
        <h1 className="text-4xl font-bold mb-4">Choose Your Growth Path</h1>
        <p className="text-lg text-muted-foreground max-w-2xl mx-auto">
          Invest in your personal development with our flexible subscription plans designed to support your unique journey.
        </p>
      </div>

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
            {currentSubscription.status === 'active' && (
              <Button variant="outline" onClick={handleCancelSubscription}>
                Cancel Subscription
              </Button>
            )}
          </div>
        </div>
      )}

      {/* Subscription plans */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {plans.map(plan => (
          <Card key={plan.id} className={`flex flex-col ${plan.tier === 'premium' ? 'border-primary border-2' : ''}`}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                {plan.displayName}
                {plan.tier === 'premium' && (
                  <Badge className="ml-2">POPULAR</Badge>
                )}
              </CardTitle>
              <CardDescription>{plan.description}</CardDescription>
              <div className="mt-2">
                <span className="text-3xl font-bold">${plan.price}</span>
                <span className="text-muted-foreground ml-1">/month</span>
              </div>
            </CardHeader>
            <CardContent className="flex-grow">
              <Separator className="mb-4" />
              <ul className="space-y-2">
                {plan.features.map((feature, index) => (
                  <li key={index} className="flex items-start">
                    <Check className="h-5 w-5 text-primary mr-2 mt-0.5" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </CardContent>
            <CardFooter>
              <Button 
                className="w-full" 
                variant={plan.tier === 'premium' ? 'default' : 'outline'}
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
    </div>
  );
}