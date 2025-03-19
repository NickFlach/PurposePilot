import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import JourneyOverview from "@/components/dashboard/journey-overview";
import ActionCards from "@/components/dashboard/action-cards";
import AiMentorPreview from "@/components/dashboard/ai-mentor-preview";
import QuestsAchievements from "@/components/dashboard/quests-achievements";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

export default function HomePage() {
  const { user } = useAuth();

  // Fetch user progress data
  const { data: progressData, isLoading: isLoadingProgress } = useQuery({
    queryKey: ['/api/user/progress'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/progress');
      return res.json();
    }
  });

  // Generate daily quests if none exist
  const { data: quests, isLoading: isLoadingQuests } = useQuery({
    queryKey: ['/api/quests'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/quests');
      return res.json();
    }
  });

  // Fetch daily insight
  const { data: dailyInsight, isLoading: isLoadingInsight } = useQuery({
    queryKey: ['/api/daily-insight'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/daily-insight');
      return res.json();
    }
  });

  // Get time of day for greeting
  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour < 12) return "Good morning";
    if (hour < 18) return "Good afternoon";
    return "Good evening";
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          {/* Welcome Header */}
          <div className="mb-8">
            <h2 className="text-3xl font-serif font-semibold mb-2">
              {getGreeting()}, {user?.displayName || 'there'}
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Your journey of self-discovery continues. What will you explore today?
            </p>
          </div>

          {isLoadingProgress ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Journey Overview */}
              <JourneyOverview 
                progressData={progressData}
                dailyInsight={dailyInsight}
              />
              
              {/* Action Cards */}
              <ActionCards />
              
              {/* AI Mentor Preview */}
              <AiMentorPreview />
              
              {/* Quests and Achievements */}
              <QuestsAchievements />
            </>
          )}
        </div>
      </main>
    </div>
  );
}
