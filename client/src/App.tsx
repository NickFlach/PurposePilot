import { Switch, Route } from "wouter";
import { Toaster } from "@/components/ui/toaster";
import NotFound from "@/pages/not-found";
import HomePage from "@/pages/home-page";
import AuthPage from "@/pages/auth-page";
import AiMentorPage from "@/pages/ai-mentor-page";
import JourneyPage from "@/pages/journey-page";
import QuestsPage from "@/pages/quests-page";
import JournalPage from "@/pages/journal-page";
import CommunityPage from "@/pages/community-page";
import ProfilePage from "@/pages/profile-page";
import PathfinderPage from "@/pages/pathfinder-page";
import AgentPage from "@/pages/agent-page";
import SubscriptionPage from "@/pages/subscription-page";
import SubscriptionSuccessPage from "@/pages/subscription/success-page";
import SubscriptionCancelPage from "@/pages/subscription/cancel-page";
import { ProtectedRoute } from "./lib/protected-route";

function App() {
  return (
    <>
      <Switch>
        <Route path="/auth" component={AuthPage} />
        <ProtectedRoute path="/" component={HomePage} />
        <ProtectedRoute path="/mentor" component={AiMentorPage} />
        <ProtectedRoute path="/journey" component={JourneyPage} />
        <ProtectedRoute path="/quests" component={QuestsPage} />
        <ProtectedRoute path="/journal" component={JournalPage} />
        <ProtectedRoute path="/community" component={CommunityPage} />
        <ProtectedRoute path="/profile" component={ProfilePage} />
        <ProtectedRoute path="/pathfinder" component={PathfinderPage} />
        <ProtectedRoute path="/agent" component={AgentPage} />
        <ProtectedRoute path="/subscription" component={SubscriptionPage} />
        <ProtectedRoute path="/subscription/success" component={SubscriptionSuccessPage} />
        <ProtectedRoute path="/subscription/cancel" component={SubscriptionCancelPage} />
        <Route component={NotFound} />
      </Switch>
      <Toaster />
    </>
  );
}

export default App;
