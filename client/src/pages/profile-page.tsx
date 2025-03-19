import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import AchievementItem from "@/components/achievements/achievement-item";
import { Button } from "@/components/ui/button";
import { Loader2, User, Award, History, Book, Settings, LogOut } from "lucide-react";
import { format } from "date-fns";

export default function ProfilePage() {
  const { user, logoutMutation } = useAuth();
  
  // Fetch user achievements
  const { data: achievementsData, isLoading: isLoadingAchievements } = useQuery({
    queryKey: ['/api/achievements'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/achievements');
      return res.json();
    }
  });
  
  // Fetch user progress data
  const { data: progressData, isLoading: isLoadingProgress } = useQuery({
    queryKey: ['/api/user/progress'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/progress');
      return res.json();
    }
  });
  
  // Fetch journal entries (for history)
  const { data: journalData, isLoading: isLoadingJournal } = useQuery({
    queryKey: ['/api/journal'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/journal');
      return res.json();
    }
  });
  
  // Fetch quests (for history)
  const { data: questsData, isLoading: isLoadingQuests } = useQuery({
    queryKey: ['/api/quests'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/quests');
      return res.json();
    }
  });

  const handleLogout = () => {
    logoutMutation.mutate();
  };
  
  // Filter achievements
  const unlockedAchievements = achievementsData?.achievements?.filter((a: any) => a.unlocked) || [];
  const lockedAchievements = achievementsData?.achievements?.filter((a: any) => !a.unlocked) || [];
  
  // Get completed quests
  const completedQuests = questsData?.quests?.filter((q: any) => q.completed) || [];
  
  // Recent activities: combine journal entries and completed quests
  const getRecentActivities = () => {
    const activities = [];
    
    // Add journal entries
    if (journalData?.entries) {
      journalData.entries.slice(0, 10).forEach((entry: any) => {
        activities.push({
          type: 'journal',
          date: new Date(entry.createdAt),
          title: entry.title,
          id: entry.id,
        });
      });
    }
    
    // Add completed quests
    if (completedQuests.length > 0) {
      completedQuests.slice(0, 10).forEach((userQuest: any) => {
        activities.push({
          type: 'quest',
          date: new Date(userQuest.completedAt),
          title: userQuest.quest.title,
          id: userQuest.id,
        });
      });
    }
    
    // Sort by date, newest first
    return activities.sort((a, b) => b.date.getTime() - a.date.getTime()).slice(0, 10);
  };

  const activities = getRecentActivities();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-serif font-semibold mb-2">
              Profile
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              View your progress, achievements, and account settings
            </p>
          </div>
          
          {isLoadingProgress ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
              {/* Profile Summary */}
              <Card className="md:col-span-1">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <User className="h-5 w-5" />
                    Profile Summary
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="flex flex-col items-center text-center">
                    <Avatar className="h-24 w-24 mb-4">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback className="bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300 text-2xl">
                        {user?.displayName?.charAt(0) || user?.username?.charAt(0)}
                      </AvatarFallback>
                    </Avatar>
                    
                    <h3 className="text-xl font-medium mb-1">{user?.displayName}</h3>
                    <p className="text-gray-500 dark:text-gray-400 mb-1">@{user?.username}</p>
                    <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
                      {user?.email}
                    </p>
                    
                    <div className="w-full p-4 mb-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
                      <div className="flex justify-between mb-1">
                        <span className="text-sm font-medium">Level {progressData?.level || 1}</span>
                        <span className="text-sm text-gray-500">{progressData?.xp || 0} XP</span>
                      </div>
                      <div className="w-full bg-gray-300 rounded-full h-2 dark:bg-gray-700">
                        <div 
                          className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full"
                          style={{ width: `${(progressData?.xp % 100)}%` }}
                        ></div>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        {progressData?.xp % 100}/100 XP to next level
                      </p>
                    </div>
                    
                    <div className="w-full p-4 bg-gray-100 dark:bg-gray-800 rounded-lg">
                      <div className="flex justify-between mb-3">
                        <div className="text-center">
                          <p className="text-2xl font-semibold">{progressData?.questStats?.completed || 0}</p>
                          <p className="text-xs text-gray-500">Quests</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-semibold">{journalData?.entries?.length || 0}</p>
                          <p className="text-xs text-gray-500">Entries</p>
                        </div>
                        <div className="text-center">
                          <p className="text-2xl font-semibold">{unlockedAchievements.length}</p>
                          <p className="text-xs text-gray-500">Trophies</p>
                        </div>
                      </div>
                      
                      <div className="w-full my-4 border-t border-gray-300 dark:border-gray-700"></div>
                      
                      <div className="text-center">
                        <p className="text-sm font-medium mb-1">Current Journey Stage</p>
                        <div className="py-1 px-3 rounded-full bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300 inline-block">
                          {progressData?.journeyStage === 'calling' 
                            ? 'The Calling' 
                            : progressData?.journeyStage === 'illumination' 
                              ? 'Illumination'
                              : progressData?.journeyStage === 'pathway'
                                ? 'The Pathway'
                                : progressData?.journeyStage === 'momentum'
                                  ? 'Momentum'
                                  : 'Integration'
                          }
                        </div>
                      </div>
                    </div>
                    
                    <Button 
                      variant="destructive" 
                      className="mt-6 w-full"
                      onClick={handleLogout}
                    >
                      <LogOut className="mr-2 h-4 w-4" />
                      Logout
                    </Button>
                  </div>
                </CardContent>
              </Card>
              
              {/* Tabs for achievements and history */}
              <Card className="md:col-span-2">
                <Tabs defaultValue="achievements">
                  <CardHeader>
                    <div className="flex justify-between items-center">
                      <TabsList>
                        <TabsTrigger value="achievements" className="gap-2">
                          <Award className="h-4 w-4" />
                          Achievements
                        </TabsTrigger>
                        <TabsTrigger value="history" className="gap-2">
                          <History className="h-4 w-4" />
                          Activity History
                        </TabsTrigger>
                        <TabsTrigger value="settings" className="gap-2">
                          <Settings className="h-4 w-4" />
                          Settings
                        </TabsTrigger>
                      </TabsList>
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <TabsContent value="achievements" className="mt-0">
                      {isLoadingAchievements ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                      ) : (
                        <div>
                          <h3 className="font-medium mb-4">Unlocked Achievements ({unlockedAchievements.length})</h3>
                          {unlockedAchievements.length === 0 ? (
                            <p className="text-gray-500 text-center py-6">
                              You haven't unlocked any achievements yet. Complete quests and activities to earn them!
                            </p>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
                              {unlockedAchievements.map((achievement: any) => (
                                <AchievementItem
                                  key={achievement.id}
                                  achievement={achievement}
                                  unlocked={true}
                                />
                              ))}
                            </div>
                          )}
                          
                          <h3 className="font-medium mb-4 mt-8">Locked Achievements ({lockedAchievements.length})</h3>
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {lockedAchievements.map((achievement: any) => (
                              <AchievementItem
                                key={achievement.id}
                                achievement={achievement}
                                unlocked={false}
                              />
                            ))}
                          </div>
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="history" className="mt-0">
                      {isLoadingJournal || isLoadingQuests ? (
                        <div className="flex justify-center py-12">
                          <Loader2 className="h-6 w-6 animate-spin text-primary" />
                        </div>
                      ) : (
                        <div>
                          <h3 className="font-medium mb-4">Recent Activity</h3>
                          {activities.length === 0 ? (
                            <p className="text-gray-500 text-center py-6">
                              No recent activity. Start by completing quests or writing journal entries!
                            </p>
                          ) : (
                            <div className="space-y-4">
                              {activities.map((activity, index) => (
                                <div key={`${activity.type}-${activity.id}`} className="flex">
                                  <div className="mr-4 relative">
                                    <div className={`
                                      w-10 h-10 rounded-full flex items-center justify-center
                                      ${activity.type === 'journal' 
                                        ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' 
                                        : 'bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400'
                                      }
                                    `}>
                                      {activity.type === 'journal' ? (
                                        <Book className="h-5 w-5" />
                                      ) : (
                                        <Award className="h-5 w-5" />
                                      )}
                                    </div>
                                    {index < activities.length - 1 && (
                                      <div className="absolute top-10 bottom-0 left-1/2 w-0.5 bg-gray-200 dark:bg-gray-700 -translate-x-1/2 h-full"></div>
                                    )}
                                  </div>
                                  <div className="flex-1 pb-6">
                                    <p className="text-sm text-gray-500 dark:text-gray-400">
                                      {format(activity.date, 'MMM d, yyyy • h:mm a')}
                                    </p>
                                    <h4 className="font-medium mt-1">{activity.title}</h4>
                                    <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                                      {activity.type === 'journal' 
                                        ? 'Created a journal entry' 
                                        : 'Completed a quest'
                                      }
                                    </p>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="settings" className="mt-0">
                      <div className="space-y-6">
                        <div>
                          <h3 className="font-medium mb-4">Account Settings</h3>
                          <p className="text-gray-500 mb-4">
                            Account settings will be available in a future update. Stay tuned!
                          </p>
                          <Button variant="outline" disabled>Update Profile</Button>
                        </div>
                        
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                          <h3 className="font-medium mb-4">Notifications</h3>
                          <p className="text-gray-500 mb-4">
                            Notification settings will be available in a future update. Stay tuned!
                          </p>
                          <Button variant="outline" disabled>Manage Notifications</Button>
                        </div>
                        
                        <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                          <h3 className="font-medium mb-4 text-red-600 dark:text-red-400">Danger Zone</h3>
                          <p className="text-gray-500 mb-4">
                            These actions cannot be undone. Please be certain.
                          </p>
                          <div className="space-x-4">
                            <Button variant="outline" className="border-red-200 text-red-600 hover:bg-red-50 dark:border-red-900 dark:text-red-400 dark:hover:bg-red-950/30" disabled>
                              Delete Account
                            </Button>
                            <Button variant="destructive" onClick={handleLogout}>
                              Logout
                            </Button>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </CardContent>
                </Tabs>
              </Card>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
