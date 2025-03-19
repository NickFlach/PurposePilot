import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Redirect, Route } from "wouter";
import React from "react";

export function ProtectedRoute({
  path,
  component: Component,
}: {
  path: string;
  component: React.ComponentType;
}) {
  const { user, isLoading } = useAuth();

  return (
    <Route path={path}>
      {() => {
        // Show loading spinner while checking auth status
        if (isLoading) {
          return (
            <div className="flex flex-col items-center justify-center min-h-screen bg-background">
              <Loader2 className="h-12 w-12 animate-spin text-primary mb-4" />
              <p className="text-muted-foreground">Loading your journey...</p>
            </div>
          );
        }
        
        // Redirect to auth page if not authenticated
        if (!user) {
          return <Redirect to="/auth" />;
        }
        
        // Render the protected component if authenticated
        return <Component />;
      }}
    </Route>
  );
}
