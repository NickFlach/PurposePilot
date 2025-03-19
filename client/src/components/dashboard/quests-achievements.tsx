import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Link } from "wouter";
import { Loader2, CheckCircle, Award } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import AchievementItem from "@/components/achievements/achievement-item";

export default function QuestsAchievements() {
  // Fetch quests
  const { data: questsData, isLoading: isLoadingQuests } = useQuery({
    queryKey: ['/api/quests'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/quests');
      return res.json();
    }
  });
  
  // Fetch achievements
  const { data: achievementsData, isLoading: isLoadingAchievements } = useQuery({
    queryKey: ['/api/achievements'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/achievements');
      return res.json();
    }
  });
  
  // Filter quests and achievements
  const pendingQuests = questsData?.quests?.filter((q: any) => !q.completed).slice(0, 3) || [];
  const recentAchievements = achievementsData?.achievements?.filter((a: any) => a.unlocked).slice(0, 3) || [];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {/* Daily Quests */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-4">Today's Quests</h2>
        
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4 dark:bg-gray-800">
          {isLoadingQuests ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : pendingQuests.length === 0 ? (
            <div className="text-center py-6">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-3" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">All quests completed for today!</p>
              <Link href="/quests">
                <Button>Generate New Quests</Button>
              </Link>
            </div>
          ) : (
            <>
              {pendingQuests.map((userQuest: any) => (
                <div key={userQuest.id} className="flex items-start space-x-3">
                  <div className="mt-0.5">
                    <Checkbox 
                      id={`quest-${userQuest.quest.id}`} 
                      checked={userQuest.completed}
                      disabled
                    />
                  </div>
                  <div className="flex-1">
                    <label 
                      htmlFor={`quest-${userQuest.quest.id}`}
                      className={`font-medium ${userQuest.completed ? 'line-through text-gray-500 dark:text-gray-400' : ''}`}
                    >
                      {userQuest.quest.title}
                    </label>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{userQuest.quest.description}</p>
                  </div>
                  <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-md dark:bg-primary-900/30 dark:text-primary-300">
                    +{userQuest.quest.xpReward} XP
                  </span>
                </div>
              ))}
              
              <Link href="/quests">
                <a className="block mt-4 text-center text-primary-600 hover:text-primary-700 font-medium py-2 dark:text-primary-400 dark:hover:text-primary-300">
                  View all quests
                </a>
              </Link>
            </>
          )}
        </div>
      </div>
      
      {/* Recent Achievements */}
      <div>
        <h2 className="text-xl font-serif font-semibold mb-4">Recent Achievements</h2>
        
        <div className="bg-white rounded-xl shadow-sm p-6 space-y-4 dark:bg-gray-800">
          {isLoadingAchievements ? (
            <div className="flex justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-primary" />
            </div>
          ) : recentAchievements.length === 0 ? (
            <div className="text-center py-6">
              <Award className="h-12 w-12 mx-auto text-gray-400 mb-3" />
              <p className="text-gray-600 dark:text-gray-400 mb-4">Complete quests to unlock achievements!</p>
              <Link href="/quests">
                <Button>View Available Quests</Button>
              </Link>
            </div>
          ) : (
            <>
              {recentAchievements.map((achievement: any) => (
                <div key={achievement.id} className="flex items-center space-x-4">
                  <div className="w-14 h-14 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0 dark:bg-primary-900/30">
                    <i className={`fas fa-${achievement.icon} text-primary-600 text-xl dark:text-primary-400`}></i>
                  </div>
                  <div className="flex-1">
                    <h4 className="font-medium">{achievement.title}</h4>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{achievement.description}</p>
                  </div>
                  <span className="px-2 py-1 bg-primary-100 text-primary-800 text-xs rounded-md dark:bg-primary-900/30 dark:text-primary-300">
                    +{achievement.xpReward} XP
                  </span>
                </div>
              ))}
              
              <Link href="/profile">
                <a className="block mt-4 text-center text-primary-600 hover:text-primary-700 font-medium py-2 dark:text-primary-400 dark:hover:text-primary-300">
                  View all achievements
                </a>
              </Link>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
