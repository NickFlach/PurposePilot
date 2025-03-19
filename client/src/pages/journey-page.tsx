import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import ProgressCircle from "@/components/journey/progress-circle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Link } from "wouter";
import {
  ChevronRight,
  Map,
  Target,
  Brain,
  Heart,
  Lightbulb,
  Star,
  Loader2,
} from "lucide-react";

// Journey stages and descriptions
const journeyStages = [
  {
    id: "calling",
    title: "The Calling",
    description: "Beginning the path of self-discovery",
    icon: <Map className="h-6 w-6" />,
    color: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400",
  },
  {
    id: "illumination",
    title: "Illumination",
    description: "Gaining clarity about your strengths and direction",
    icon: <Lightbulb className="h-6 w-6" />,
    color: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400",
  },
  {
    id: "pathway",
    title: "The Pathway",
    description: "Taking action and experimenting with your path",
    icon: <Target className="h-6 w-6" />,
    color: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
  },
  {
    id: "momentum",
    title: "Momentum",
    description: "Building mastery and consistent growth",
    icon: <Brain className="h-6 w-6" />,
    color: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400",
  },
  {
    id: "integration",
    title: "Integration",
    description: "Living with purpose and mentoring others",
    icon: <Heart className="h-6 w-6" />,
    color: "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400",
  },
];

export default function JourneyPage() {
  // Fetch user progress data
  const { data: progressData, isLoading: isLoadingProgress } = useQuery({
    queryKey: ['/api/user/progress'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/progress');
      return res.json();
    }
  });
  
  // Fetch pathfinder results
  const { data: pathfinderData, isLoading: isLoadingPathfinder } = useQuery({
    queryKey: ['/api/pathfinder/results'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/pathfinder/results');
      return res.json();
    }
  });

  const getCurrentStageIndex = () => {
    if (!progressData) return 0;
    
    const stageMap: Record<string, number> = {
      "calling": 0,
      "illumination": 1,
      "pathway": 2,
      "momentum": 3,
      "integration": 4
    };
    
    return stageMap[progressData.journeyStage] || 0;
  };

  const currentStageIndex = getCurrentStageIndex();

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-serif font-semibold mb-2">
              Your Journey
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Track your progress and growth through the stages of self-discovery
            </p>
          </div>
          
          {isLoadingProgress || isLoadingPathfinder ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              {/* Journey Map */}
              <div className="mb-8">
                <Card>
                  <CardHeader>
                    <CardTitle>Your Journey Map</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="relative mb-12">
                      {/* Journey path */}
                      <div className="absolute top-9 left-6 right-6 h-1 bg-gray-200 dark:bg-gray-700"></div>
                      <div 
                        className="absolute top-9 left-6 h-1 bg-gradient-to-r from-primary-500 to-secondary-500"
                        style={{ width: `${(currentStageIndex / (journeyStages.length - 1)) * 100}%` }}
                      ></div>
                      
                      {/* Journey stages */}
                      <div className="flex justify-between relative">
                        {journeyStages.map((stage, index) => {
                          const isActive = index <= currentStageIndex;
                          const isCurrent = index === currentStageIndex;
                          
                          return (
                            <div key={stage.id} className="flex flex-col items-center">
                              <div 
                                className={`
                                  w-8 h-8 rounded-full flex items-center justify-center z-10
                                  transition-all duration-300
                                  ${isActive 
                                    ? 'bg-gradient-to-br from-primary-500 to-secondary-500 text-white'
                                    : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                                  }
                                  ${isCurrent ? 'ring-4 ring-primary-100 dark:ring-primary-900' : ''}
                                `}
                              >
                                {isActive ? (
                                  <Star className="h-4 w-4" />
                                ) : (
                                  <span>{index + 1}</span>
                                )}
                              </div>
                              <div className={`mt-3 text-center max-w-[120px] transition-colors ${isCurrent ? 'font-medium text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400'}`}>
                                <p className="text-sm">{stage.title}</p>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                    
                    {/* Current stage details */}
                    <div className="mt-8">
                      <div className="flex items-center mb-4">
                        <div className={`w-12 h-12 rounded-full flex items-center justify-center ${journeyStages[currentStageIndex].color}`}>
                          {journeyStages[currentStageIndex].icon}
                        </div>
                        <div className="ml-4">
                          <h3 className="text-xl font-medium">{journeyStages[currentStageIndex].title}</h3>
                          <p className="text-gray-600 dark:text-gray-400">{journeyStages[currentStageIndex].description}</p>
                        </div>
                      </div>
                      
                      <p className="text-gray-700 dark:text-gray-300 mb-6">
                        {currentStageIndex === 0 ? (
                          <>You're at the beginning of your journey. Take the Pathfinder Quiz to discover your strengths and potential paths.</>
                        ) : currentStageIndex === 1 ? (
                          <>You've begun to understand your strengths and are gaining clarity about your direction. Continue exploring your potential paths.</>
                        ) : currentStageIndex === 2 ? (
                          <>You're actively exploring and experimenting with different paths. Keep taking action and learning from your experiences.</>
                        ) : currentStageIndex === 3 ? (
                          <>You're building momentum and mastery in your chosen areas. Focus on consistent growth and developing your skills.</>
                        ) : (
                          <>You're living with purpose and have integrated your strengths and values. Consider mentoring others on their journey.</>
                        )}
                      </p>
                      
                      {currentStageIndex === 0 && !pathfinderData?.results && (
                        <Link href="/pathfinder">
                          <Button>
                            Take the Pathfinder Quiz
                            <ChevronRight className="ml-2 h-4 w-4" />
                          </Button>
                        </Link>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              {/* Strengths and Progress */}
              {pathfinderData?.results && (
                <div className="mb-8">
                  <Card>
                    <CardHeader>
                      <CardTitle>Your Strengths & Progress</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <div className="md:col-span-2">
                          <h3 className="text-lg font-medium mb-4">Development Areas</h3>
                          <div className="space-y-6">
                            <div>
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium">Self-Awareness</span>
                                <span className="text-sm font-medium">
                                  {pathfinderData.results.strengthsData.selfAwareness}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                                <div 
                                  className="h-2 rounded-full bg-primary-500" 
                                  style={{ width: `${pathfinderData.results.strengthsData.selfAwareness}%` }}
                                ></div>
                              </div>
                            </div>
                            
                            <div>
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium">Direction Clarity</span>
                                <span className="text-sm font-medium">
                                  {pathfinderData.results.strengthsData.directionClarity}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                                <div 
                                  className="h-2 rounded-full bg-secondary-500" 
                                  style={{ width: `${pathfinderData.results.strengthsData.directionClarity}%` }}
                                ></div>
                              </div>
                            </div>
                            
                            <div>
                              <div className="flex justify-between mb-1">
                                <span className="text-sm font-medium">Emotional Intelligence</span>
                                <span className="text-sm font-medium">
                                  {pathfinderData.results.strengthsData.emotionalIntelligence}%
                                </span>
                              </div>
                              <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                                <div 
                                  className="h-2 rounded-full bg-indigo-500" 
                                  style={{ width: `${pathfinderData.results.strengthsData.emotionalIntelligence}%` }}
                                ></div>
                              </div>
                            </div>
                          </div>
                          
                          {progressData?.questStats && (
                            <div className="mt-8">
                              <h3 className="text-lg font-medium mb-4">Activity Stats</h3>
                              <div className="grid grid-cols-2 gap-4">
                                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                                  <p className="text-sm text-gray-600 dark:text-gray-400">Quests Completed</p>
                                  <p className="text-2xl font-semibold">
                                    {progressData.questStats.completed} <span className="text-sm text-gray-500">/ {progressData.questStats.total}</span>
                                  </p>
                                </div>
                                <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4">
                                  <p className="text-sm text-gray-600 dark:text-gray-400">Achievements Unlocked</p>
                                  <p className="text-2xl font-semibold">
                                    {progressData.achievementStats.unlocked} <span className="text-sm text-gray-500">/ {progressData.achievementStats.total}</span>
                                  </p>
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                        
                        <div className="flex flex-col items-center justify-center">
                          <h3 className="text-lg font-medium mb-4">Overall Progress</h3>
                          <ProgressCircle 
                            percentage={pathfinderData.results.strengthsData.overallProgress} 
                            size={180} 
                            strokeWidth={15}
                          />
                          <div className="mt-6">
                            <h4 className="text-center font-medium mb-2">Level {progressData?.level}</h4>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700">
                              <div 
                                className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2.5 rounded-full"
                                style={{ width: `${(progressData?.xp % 100)}%` }}
                              ></div>
                            </div>
                            <p className="text-xs text-center mt-2 text-gray-600 dark:text-gray-400">
                              {progressData?.xp % 100}/100 XP to next level
                            </p>
                          </div>
                        </div>
                      </div>
                      
                      {/* Suggested Paths */}
                      {pathfinderData.results.suggestedPaths && pathfinderData.results.suggestedPaths.length > 0 && (
                        <div className="mt-8 pt-6 border-t border-gray-200 dark:border-gray-700">
                          <h3 className="text-lg font-medium mb-4">Suggested Paths</h3>
                          <div className="flex flex-wrap gap-2">
                            {pathfinderData.results.suggestedPaths.map((path: string, index: number) => (
                              <div 
                                key={index}
                                className="py-2 px-4 rounded-full bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
                              >
                                {path}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              )}
              
              {/* Next Steps */}
              {currentStageIndex < 4 && (
                <div>
                  <Card>
                    <CardHeader>
                      <CardTitle>Next Steps</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-4">
                        {currentStageIndex === 0 && !pathfinderData?.results && (
                          <div className="flex items-start">
                            <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                              <Target className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                            </div>
                            <div>
                              <h4 className="font-medium">Take the Pathfinder Quiz</h4>
                              <p className="text-gray-600 dark:text-gray-400 mt-1">Discover your strengths and potential paths</p>
                              <Link href="/pathfinder">
                                <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                                  Start Quiz <ChevronRight className="ml-1 h-4 w-4" />
                                </Button>
                              </Link>
                            </div>
                          </div>
                        )}
                        
                        <div className="flex items-start">
                          <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                            <MessageSquare className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          </div>
                          <div>
                            <h4 className="font-medium">Connect with your AI Mentor</h4>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">Gain insights and guidance for your journey</p>
                            <Link href="/mentor">
                              <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                                Open Chat <ChevronRight className="ml-1 h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                        
                        <div className="flex items-start">
                          <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                            <CheckSquare className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          </div>
                          <div>
                            <h4 className="font-medium">Complete Daily Quests</h4>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">Take small, meaningful actions every day</p>
                            <Link href="/quests">
                              <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                                View Quests <ChevronRight className="ml-1 h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                        
                        <div className="flex items-start">
                          <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                            <BookOpen className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                          </div>
                          <div>
                            <h4 className="font-medium">Journal Your Thoughts</h4>
                            <p className="text-gray-600 dark:text-gray-400 mt-1">Reflect on your experiences and insights</p>
                            <Link href="/journal">
                              <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                                Open Journal <ChevronRight className="ml-1 h-4 w-4" />
                              </Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </>
          )}
        </div>
      </main>
    </div>
  );
}
