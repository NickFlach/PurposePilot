import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { generateDailyChallenges } from "@/lib/openai";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import QuestItem from "@/components/quests/quest-item";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function QuestsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  // Fetch quests
  const { data: questsData, isLoading } = useQuery({
    queryKey: ['/api/quests'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/quests');
      return res.json();
    }
  });
  
  // Generate quests mutation
  const generateQuestsMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest('POST', '/api/quests/generate');
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/quests'] });
      toast({
        title: "New quests generated",
        description: "Your daily quests have been updated",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to generate quests",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  });
  
  // Complete quest mutation
  const completeQuestMutation = useMutation({
    mutationFn: async (questId: number) => {
      const res = await apiRequest('POST', `/api/quests/${questId}/complete`);
      return res.json();
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/quests'] });
      queryClient.invalidateQueries({ queryKey: ['/api/user/progress'] });
      toast({
        title: "Quest completed!",
        description: `You earned ${data.xpEarned} XP`,
      });
    }
  });
  
  const handleGenerateQuests = () => {
    generateQuestsMutation.mutate();
  };
  
  const handleCompleteQuest = (questId: number) => {
    completeQuestMutation.mutate(questId);
  };

  // Filter quests
  const pendingQuests = questsData?.quests?.filter(q => !q.completed) || [];
  const completedQuests = questsData?.quests?.filter(q => q.completed) || [];

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h2 className="text-3xl font-serif font-semibold mb-2">
                Daily Quests
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Complete challenges to grow and earn experience
              </p>
            </div>
            
            <Button 
              onClick={handleGenerateQuests}
              disabled={generateQuestsMutation.isPending}
              className="mt-4 sm:mt-0"
            >
              {generateQuestsMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Plus className="mr-2 h-4 w-4" />
              )}
              Generate New Quests
            </Button>
          </div>
          
          {isLoading ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Tabs defaultValue="pending" className="w-full">
              <TabsList className="mb-6">
                <TabsTrigger value="pending">Pending ({pendingQuests.length})</TabsTrigger>
                <TabsTrigger value="completed">Completed ({completedQuests.length})</TabsTrigger>
              </TabsList>
              
              <TabsContent value="pending">
                <div className="space-y-4">
                  {pendingQuests.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm p-8 text-center dark:bg-gray-800">
                      <p className="text-gray-600 dark:text-gray-400 mb-4">
                        You don't have any pending quests. Generate new ones to continue your journey!
                      </p>
                      <Button onClick={handleGenerateQuests}>
                        Generate Quests
                      </Button>
                    </div>
                  ) : (
                    pendingQuests.map((userQuest) => (
                      <QuestItem
                        key={userQuest.id}
                        quest={userQuest.quest}
                        completed={userQuest.completed}
                        onComplete={() => handleCompleteQuest(userQuest.quest.id)}
                      />
                    ))
                  )}
                </div>
              </TabsContent>
              
              <TabsContent value="completed">
                <div className="space-y-4">
                  {completedQuests.length === 0 ? (
                    <div className="bg-white rounded-xl shadow-sm p-8 text-center dark:bg-gray-800">
                      <p className="text-gray-600 dark:text-gray-400">
                        You haven't completed any quests yet. Start with your pending quests!
                      </p>
                    </div>
                  ) : (
                    completedQuests.map((userQuest) => (
                      <QuestItem
                        key={userQuest.id}
                        quest={userQuest.quest}
                        completed={userQuest.completed}
                        completedAt={userQuest.completedAt}
                      />
                    ))
                  )}
                </div>
              </TabsContent>
            </Tabs>
          )}
        </div>
      </main>
    </div>
  );
}
