import { useEffect, useState } from "react";
import { useLocation } from "wouter";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckCircle, Loader2 } from "lucide-react";

export default function SubscriptionSuccessPage() {
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  const [processing, setProcessing] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const processSubscription = async () => {
      try {
        // Get session_id from URL
        const params = new URLSearchParams(window.location.search);
        const sessionId = params.get("session_id");

        if (!sessionId) {
          setError("No session ID found. Please try subscribing again.");
          setProcessing(false);
          return;
        }

        // Verify the subscription with the backend
        const response = await apiRequest(
          "GET",
          `/api/subscription/session?sessionId=${sessionId}`
        );
        const data = await response.json();

        if (data.success) {
          // Invalidate current subscription query to refresh the data
          queryClient.invalidateQueries({ queryKey: ["/api/subscription/current"] });
          setProcessing(false);
          
          toast({
            title: "Subscription activated!",
            description: "Thank you for subscribing to Project Aletheia."
          });
        } else {
          setError("Could not verify your subscription. Please contact support.");
          setProcessing(false);
        }
      } catch (error) {
        console.error("Error processing subscription:", error);
        setError("An unexpected error occurred. Please contact support.");
        setProcessing(false);
      }
    };

    processSubscription();
  }, [toast]);

  return (
    <div className="container mx-auto py-12 flex items-center justify-center min-h-[80vh]">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Subscription {processing ? "Processing" : "Successful"}</CardTitle>
          <CardDescription>
            {processing
              ? "We're confirming your subscription..."
              : error
                ? "There was an issue with your subscription"
                : "Your subscription has been activated successfully"}
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          {processing ? (
            <Loader2 className="h-16 w-16 animate-spin text-primary" />
          ) : error ? (
            <div className="text-center space-y-4">
              <p className="text-destructive">{error}</p>
              <Button onClick={() => setLocation("/subscription")}>
                Try Again
              </Button>
            </div>
          ) : (
            <>
              <CheckCircle className="h-16 w-16 text-primary" />
              <div className="text-center space-y-6">
                <p>Thank you for subscribing to Project Aletheia! Your journey to personal growth and development is now enhanced with premium features.</p>
                <div className="flex flex-col gap-3">
                  <Button onClick={() => setLocation("/")}>
                    Go to Dashboard
                  </Button>
                  <Button variant="outline" onClick={() => setLocation("/subscription")}>
                    View Subscription Details
                  </Button>
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}