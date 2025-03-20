import { useLocation } from "wouter";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { XCircle } from "lucide-react";

export default function SubscriptionCancelPage() {
  const [, setLocation] = useLocation();

  return (
    <div className="container mx-auto py-12 flex items-center justify-center min-h-[80vh]">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl">Subscription Canceled</CardTitle>
          <CardDescription>
            Your subscription process was canceled
          </CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center gap-6">
          <XCircle className="h-16 w-16 text-muted-foreground" />
          <div className="text-center space-y-6">
            <p>You've canceled the subscription process. No charges have been made to your account.</p>
            <p>You can still access all the free features of Project Aletheia, or return to the subscription page to try again.</p>
            <div className="flex flex-col gap-3">
              <Button onClick={() => setLocation("/subscription")}>
                Return to Subscription Plans
              </Button>
              <Button variant="outline" onClick={() => setLocation("/")}>
                Go to Home
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}