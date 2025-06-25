import { Request, Response } from "express";
import Stripe from "stripe";
import { storage } from "./storage";

// Define a middleware type for authentication check
type AuthMiddleware = (req: Request, res: Response, next: Function) => void;

// Initialize Stripe with the secret key
let stripe: Stripe | null = null;
try {
  if (!process.env.STRIPE_SECRET_KEY) {
    console.error("Missing STRIPE_SECRET_KEY environment variable");
  } else {
    stripe = new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2023-10-16" as any, // Cast to any to bypass type error
    });
    console.log("Stripe initialized successfully");
  }
} catch (error) {
  console.error("Error initializing Stripe:", error);
}

// Define middleware to check if user is authenticated
const checkAuth = (req: Request, res: Response, next: Function) => {
  if (!req.isAuthenticated()) {
    return res.status(401).json({ message: "Unauthorized" });
  }
  next();
};

// Register subscription-related routes
export function registerSubscriptionRoutes(app: any) {
  // Simple plans endpoint returning hardcoded plans
  app.get("/api/subscription/plans", (req: Request, res: Response) => {
    try {
      // Return hardcoded plans
      const plans = [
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
      ];
      
      res.json({ plans });
    } catch (error) {
      console.error(error);
      res.status(500).json({ message: "Error retrieving subscription plans" });
    }
  });

  // Create checkout session
  app.post("/api/subscription/create-checkout-session", checkAuth, async (req: Request, res: Response) => {
    if (!stripe) {
      return res.status(500).json({ message: "Stripe is not initialized" });
    }
    
    try {
      const userId = req.user!.id;
      const { planId } = req.body;
      
      if (!planId) {
        return res.status(400).json({ message: "Plan ID is required" });
      }
      
      // Define plan information based on ID
      let planName = '';
      let planDescription = '';
      let priceInCents = 0;
      
      switch (parseInt(planId)) {
        case 1: // Basic Plan
          planName = 'Basic Plan';
          planDescription = 'Essential tools for personal growth';
          priceInCents = 299;
          break;
        case 2: // AI Mentor Plan
          planName = 'AI Mentor Plan';
          planDescription = 'Personalized AI guidance for your journey';
          priceInCents = 1299;
          break;
        case 3: // Premium Plan
          planName = 'Premium Plan';
          planDescription = 'Complete experience with advanced growth tools';
          priceInCents = 3299;
          break;
        default:
          return res.status(404).json({ message: "Invalid plan ID" });
      }
      
      // Get or create Stripe customer
      let user = req.user!;
      let stripeCustomerId = user.stripeCustomerId;
      
      if (!stripeCustomerId) {
        try {
          // Create a new customer
          const customer = await stripe.customers.create({
            email: user.email || '',
            name: user.displayName || user.username,
            metadata: {
              userId: user.id.toString()
            }
          });
          
          stripeCustomerId = customer.id;
          
          // Update user record with Stripe customer ID
          await storage.updateUserStripeInfo(user.id, stripeCustomerId);
          console.log(`Created and saved Stripe customer ID (${stripeCustomerId}) for user ${user.id}`);
        } catch (err) {
          console.error("Error creating Stripe customer:", err);
          return res.status(500).json({ message: "Failed to create customer record" });
        }
      }
      
      // Create a checkout session
      const session = await stripe.checkout.sessions.create({
        customer: stripeCustomerId,
        payment_method_types: ["card"],
        line_items: [
          {
            price_data: {
              currency: "usd",
              product_data: {
                name: planName,
                description: planDescription
              },
              unit_amount: priceInCents,
              recurring: {
                interval: "month"
              }
            },
            quantity: 1
          }
        ],
        mode: "subscription",
        success_url: `${req.headers.origin}/subscription/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${req.headers.origin}/subscription/cancel`,
        metadata: {
          userId: user.id.toString(),
          planId: planId.toString()
        }
      });
      
      res.json({ sessionId: session.id, url: session.url });
    } catch (error: any) {
      console.error("Stripe checkout error:", error);
      res.status(500).json({ message: "Error creating checkout session" });
    }
  });

  // Get current subscription with trial information
  app.get("/api/subscription/current", checkAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if the user is on a trial
      const now = new Date();
      const isOnTrial = user.subscriptionTier === 'basic' && 
                        user.subscriptionExpiresAt && 
                        user.subscriptionExpiresAt > now;
      
      // Format response based on subscription status
      let subscription = null;
      
      if (user.subscriptionTier !== 'free') {
        subscription = {
          id: 0, // We don't have a real subscription record yet
          planId: user.subscriptionTier === 'basic' ? 1 : 
                 user.subscriptionTier === 'mentor' ? 2 : 
                 user.subscriptionTier === 'premium' ? 3 : 0,
          status: user.subscriptionStatus || (isOnTrial ? 'trial' : 'inactive'),
          currentPeriodStart: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
          currentPeriodEnd: user.subscriptionExpiresAt || now,
          cancelAtPeriodEnd: false,
          plan: {
            id: user.subscriptionTier === 'basic' ? 1 : 
                user.subscriptionTier === 'mentor' ? 2 : 
                user.subscriptionTier === 'premium' ? 3 : 0,
            displayName: user.subscriptionTier === 'basic' ? 'Basic Plan' : 
                        user.subscriptionTier === 'mentor' ? 'AI Mentor Plan' : 
                        user.subscriptionTier === 'premium' ? 'Premium Plan' : 'Free Plan',
            name: user.subscriptionTier,
            description: isOnTrial ? 'Free trial' : 'Subscription plan',
            price: user.subscriptionTier === 'basic' ? 299 : 
                  user.subscriptionTier === 'mentor' ? 1299 : 
                  user.subscriptionTier === 'premium' ? 3299 : 0,
            features: [],
            tier: user.subscriptionTier,
            active: true
          },
          trialEndDate: isOnTrial ? user.subscriptionExpiresAt : null
        };
      }
      
      res.json({ 
        subscription,
        userTier: user.subscriptionTier,
        isOnTrial,
        trialEndDate: isOnTrial ? user.subscriptionExpiresAt : null
      });
    } catch (error) {
      console.error("Error retrieving subscription information:", error);
      res.status(500).json({ message: "Failed to retrieve subscription information" });
    }
  });

  // Simplified customer portal endpoint
  app.post("/api/subscription/customer-portal", checkAuth, async (req: Request, res: Response) => {
    if (!stripe) {
      return res.status(500).json({ message: "Stripe is not initialized" });
    }
    
    try {
      const user = req.user!;
      
      if (!user.stripeCustomerId) {
        return res.status(404).json({ message: "No customer record found" });
      }
      
      const session = await stripe.billingPortal.sessions.create({
        customer: user.stripeCustomerId,
        return_url: `${req.headers.origin}/subscription`
      });
      
      res.json({ url: session.url });
    } catch (error: any) {
      console.error("Customer portal error:", error);
      res.status(500).json({ message: "Error creating customer portal session" });
    }
  });

  // Start a one-week free trial for the Basic plan
  app.post("/api/subscription/start-trial", checkAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      // Check if user already had a trial
      if (user.subscriptionTier !== 'free') {
        return res.status(400).json({ 
          message: "Trial unavailable. User already has or had a subscription." 
        });
      }
      
      // Set trial expiration to 7 days from now
      const trialEndDate = new Date();
      trialEndDate.setDate(trialEndDate.getDate() + 7);
      
      // Update user with Basic plan trial
      await storage.updateUser(userId, {
        subscriptionTier: 'basic',
        subscriptionStatus: 'trial',
        subscriptionExpiresAt: trialEndDate
      });
      
      res.json({
        success: true,
        trialEndDate,
        message: "Your 7-day free trial of the Basic Plan has started!"
      });
    } catch (error) {
      console.error("Error starting trial:", error);
      res.status(500).json({ message: "Error starting trial" });
    }
  });
  
  // Check if trial is about to expire
  app.get("/api/subscription/trial-status", checkAuth, async (req: Request, res: Response) => {
    try {
      const userId = req.user!.id;
      const user = await storage.getUser(userId);
      
      if (!user) {
        return res.status(404).json({ message: "User not found" });
      }
      
      const now = new Date();
      const isOnTrial = user.subscriptionTier === 'basic' && 
                        user.subscriptionStatus === 'trial' &&
                        user.subscriptionExpiresAt && 
                        user.subscriptionExpiresAt > now;
      
      // Calculate days left in trial
      let daysLeft = 0;
      if (isOnTrial && user.subscriptionExpiresAt) {
        const msPerDay = 1000 * 60 * 60 * 24;
        daysLeft = Math.ceil((user.subscriptionExpiresAt.getTime() - now.getTime()) / msPerDay);
      }
      
      // Determine if trial is about to expire (3 days or less)
      const isExpiringSoon = isOnTrial && daysLeft <= 3;
      
      res.json({
        isOnTrial,
        daysLeft,
        isExpiringSoon,
        trialEndDate: user.subscriptionExpiresAt
      });
    } catch (error) {
      console.error("Error checking trial status:", error);
      res.status(500).json({ message: "Error checking trial status" });
    }
  });

  // Billing history (mocked)
  app.get("/api/subscription/billing-history", checkAuth, (req: Request, res: Response) => {
    // Return empty billing history
    res.json({ billingHistory: [] });
  });
  
  // Stripe webhook endpoint
  app.post('/api/subscription/webhook', async (req: Request, res: Response) => {
    if (!stripe) {
      console.log('Stripe not initialized, skipping webhook');
      return res.status(500).json({ message: "Stripe is not initialized" });
    }
    
    try {
      const sig = req.headers['stripe-signature'] as string;
      let event;
      
      if (!sig) {
        return res.status(400).json({ message: 'Missing Stripe signature' });
      }
      
      // Verify webhook signature if webhook secret is available
      if (process.env.STRIPE_WEBHOOK_SECRET) {
        try {
          event = stripe.webhooks.constructEvent(
            req.body,
            sig,
            process.env.STRIPE_WEBHOOK_SECRET
          );
          console.log("Webhook signature verified successfully");
        } catch (err: any) {
          console.error(`Webhook signature verification failed: ${err.message}`);
          return res.status(400).json({ message: 'Webhook signature verification failed' });
        }
      } else {
        // For development/testing without webhook secret, process the data directly
        console.log("No webhook secret found, skipping signature verification");
        event = req.body;
      }
      
      // Handle the event
      console.log(`Webhook received: ${event.type}`);
      
      switch (event.type) {
        case 'checkout.session.completed': {
          const session = event.data.object;
          
          // Extract user and plan details from metadata
          const userId = parseInt(session.metadata.userId, 10);
          const planId = parseInt(session.metadata.planId, 10);
          
          // Get plan information
          const planTier = planId === 1 ? 'basic' : 
                         planId === 2 ? 'mentor' : 
                         planId === 3 ? 'premium' : 'free';
          
          // Update user's Stripe customer ID if needed
          if (session.customer) {
            // Get the user
            const user = await storage.getUser(userId);
            
            if (user && !user.stripeCustomerId) {
              await storage.updateUserStripeInfo(userId, session.customer);
            }
          }
          
          // Create subscription record
          if (session.subscription) {
            const subscription = await stripe.subscriptions.retrieve(session.subscription as string);
            
            // Calculate dates
            const currentPeriodStart = new Date(subscription.current_period_start * 1000);
            const currentPeriodEnd = new Date(subscription.current_period_end * 1000);
            
            // Create or update user subscription
            await storage.createUserSubscription({
              userId,
              planId,
              stripeSubscriptionId: subscription.id,
              status: 'active',
              currentPeriodStart,
              currentPeriodEnd,
              cancelAtPeriodEnd: subscription.cancel_at_period_end
            });
            
            // Update user's subscription information
            await storage.updateUser(userId, {
              subscriptionTier: planTier,
              subscriptionStatus: 'active',
              subscriptionExpiresAt: currentPeriodEnd,
              stripeSubscriptionId: subscription.id
            });
          }
          
          break;
        }
        case 'customer.subscription.updated': {
          const subscription = event.data.object;
          const stripeSubscriptionId = subscription.id;
          
          // Find the user subscription
          const userSub = await storage.getUserSubscriptionByStripeSubscriptionId(stripeSubscriptionId);
          
          if (userSub) {
            // Update subscription
            await storage.updateUserSubscription(userSub.id, {
              status: subscription.status,
              currentPeriodEnd: new Date(subscription.current_period_end * 1000),
              cancelAtPeriodEnd: subscription.cancel_at_period_end
            });
            
            // Update user
            await storage.updateUser(userSub.userId, {
              subscriptionStatus: subscription.status,
              subscriptionExpiresAt: new Date(subscription.current_period_end * 1000)
            });
          }
          
          break;
        }
        case 'customer.subscription.deleted': {
          const subscription = event.data.object;
          const stripeSubscriptionId = subscription.id;
          
          // Find the user subscription
          const userSub = await storage.getUserSubscriptionByStripeSubscriptionId(stripeSubscriptionId);
          
          if (userSub) {
            // Update subscription
            await storage.updateUserSubscription(userSub.id, {
              status: 'canceled'
            });
            
            // Update user
            await storage.updateUser(userSub.userId, {
              subscriptionTier: 'free',
              subscriptionStatus: 'inactive'
            });
          }
          
          break;
        }
        // Handle other events as needed
      }
      
      // Return a response to acknowledge receipt of the event
      res.json({ received: true });
    } catch (err) {
      console.error('Webhook error:', err);
      res.status(400).send('Webhook error');
    }
  });
}