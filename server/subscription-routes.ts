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
        // Create a new customer
        const customer = await stripe.customers.create({
          email: user.email || '',
          name: user.displayName || user.username,
          metadata: {
            userId: user.id.toString()
          }
        });
        
        stripeCustomerId = customer.id;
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

  // Get current subscription (mocked)
  app.get("/api/subscription/current", checkAuth, (req: Request, res: Response) => {
    // Return mock subscription data
    // In a real implementation, this would check the database
    res.json({ subscription: null });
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

  // Billing history (mocked)
  app.get("/api/subscription/billing-history", checkAuth, (req: Request, res: Response) => {
    // Return empty billing history
    res.json({ billingHistory: [] });
  });
}