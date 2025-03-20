import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import ProgressCircle from "@/components/journey/progress-circle";
import TimelinePath, { JourneyStage } from "@/components/journey/timeline-path";
import GrowthChart from "@/components/journey/growth-chart";
import MilestoneCard from "@/components/journey/milestone-card";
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
  Award,
  BookOpen,
  MessageSquare,
  CheckSquare,
  BarChart,
  BookMarked,
  Zap,
  Dumbbell
} from "lucide-react";

// Journey stages and descriptions
const journeyStages: JourneyStage[] = [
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

// Journey milestones - key achievements for each stage
const journeyMilestones = [
  {
    title: "Start Your Journey",
    description: "Begin your self-discovery path",
    stageId: "calling",
    icon: "check",
  },
  {
    title: "Complete Pathfinder Quiz",
    description: "Discover your strengths and potential paths",
    stageId: "calling",
    icon: "award",
  },
  {
    title: "First Journal Entry",
    description: "Begin documenting your personal growth",
    stageId: "calling",
    icon: "gift",
  },
  {
    title: "Strength Insight",
    description: "Gain clarity about your natural strengths",
    stageId: "illumination",
    icon: "trophy",
  },
  {
    title: "5 Quest Completions",
    description: "Take consistent actions toward growth",
    stageId: "illumination",
    icon: "award",
  },
  {
    title: "Path Exploration",
    description: "Explore potential directions for your journey",
    stageId: "pathway",
    icon: "trophy",
  },
  {
    title: "Mentor Consultation",
    description: "Connect deeply with your AI mentor",
    stageId: "pathway",
    icon: "gift",
  },
  {
    title: "Mastery Focus",
    description: "Develop key skills in your chosen direction",
    stageId: "momentum",
    icon: "award",
  },
  {
    title: "Community Contribution",
    description: "Share insights with the community",
    stageId: "momentum",
    icon: "trophy",
  },
  {
    title: "Purpose Integration",
    description: "Live with aligned purpose and values",
    stageId: "integration",
    icon: "trophy",
  },
];

export default function JourneyPage() {
  const [activeTab, setActiveTab] = useState("overview");
  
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
  
  // Fetch user achievements
  const { data: achievementsData, isLoading: isLoadingAchievements } = useQuery({
    queryKey: ['/api/user/achievements'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/user/achievements');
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
  
  // Prepare metrics for growth chart
  const getGrowthMetrics = () => {
    if (!pathfinderData?.results?.strengthsData) return [];
    
    return [
      {
        name: "Self-Awareness",
        value: pathfinderData.results.strengthsData.selfAwareness,
        color: "#6366f1" // primary
      },
      {
        name: "Direction Clarity",
        value: pathfinderData.results.strengthsData.directionClarity,
        color: "#ec4899" // secondary
      },
      {
        name: "Emotional Intelligence",
        value: pathfinderData.results.strengthsData.emotionalIntelligence,
        color: "#8b5cf6" // indigo
      }
    ];
  };
  
  // Get milestone completion status
  const getMilestoneStatus = (milestone: any) => {
    if (!progressData || !achievementsData) return false;
    
    const stageMap: Record<string, number> = {
      "calling": 0,
      "illumination": 1,
      "pathway": 2,
      "momentum": 3,
      "integration": 4
    };
    
    const currentStageValue = stageMap[progressData.journeyStage] || 0;
    const milestoneStageValue = stageMap[milestone.stageId] || 0;
    
    // If milestone is from a previous stage, mark as completed
    if (milestoneStageValue < currentStageValue) return true;
    
    // Check specific milestones
    if (milestone.title === "Start Your Journey") return true;
    if (milestone.title === "Complete Pathfinder Quiz") return !!pathfinderData?.results;
    if (milestone.title === "First Journal Entry") {
      // Here we would check if the user has created at least one journal entry
      // For now, we'll use a simple heuristic based on the user's level
      return progressData.level >= 2;
    }
    if (milestone.title === "5 Quest Completions") {
      return (progressData.questStats?.completed || 0) >= 5;
    }
    
    // For other milestones, check if achievement exists
    const matchingAchievement = achievementsData?.userAchievements?.find(
      (ua: any) => ua.achievement.title.includes(milestone.title)
    );
    
    return !!matchingAchievement;
  };
  
  const isLoading = isLoadingProgress || isLoadingPathfinder || isLoadingAchievements;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-8">
            <div>
              <h2 className="text-3xl font-serif font-semibold mb-2">
                Your Journey
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Track your progress and growth through the stages of self-discovery
              </p>
            </div>
            
            {progressData && (
              <div className="flex items-center bg-white dark:bg-gray-800 rounded-lg p-3 shadow-sm">
                <div className="mr-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">Current Level</p>
                  <p className="text-2xl font-bold">
                    {progressData.level}
                  </p>
                </div>
                <div className="ml-3 border-l border-gray-200 dark:border-gray-700 pl-3">
                  <p className="text-xs text-gray-500 dark:text-gray-400">XP</p>
                  <div className="flex items-center">
                    <p className="font-medium">{progressData.xp}</p>
                    <div className="ml-2 w-16 bg-gray-200 rounded-full h-1.5 dark:bg-gray-700">
                      <div 
                        className="bg-gradient-to-r from-primary-500 to-secondary-500 h-1.5 rounded-full"
                        style={{ width: `${(progressData.xp % 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          
          {isLoading ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <>
              <Tabs defaultValue="overview" value={activeTab} onValueChange={setActiveTab} className="mb-8">
                <TabsList className="grid w-full grid-cols-3 md:w-auto">
                  <TabsTrigger value="overview" className="gap-2">
                    <Map className="h-4 w-4" />
                    <span className="hidden sm:inline">Journey Map</span>
                    <span className="sm:hidden">Map</span>
                  </TabsTrigger>
                  <TabsTrigger value="growth" className="gap-2">
                    <BarChart className="h-4 w-4" />
                    <span className="hidden sm:inline">Growth Chart</span>
                    <span className="sm:hidden">Growth</span>
                  </TabsTrigger>
                  <TabsTrigger value="milestones" className="gap-2">
                    <Award className="h-4 w-4" />
                    <span className="hidden sm:inline">Milestones</span>
                    <span className="sm:hidden">Milestones</span>
                  </TabsTrigger>
                </TabsList>
                
                <TabsContent value="overview" className="mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Your Journey Map</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <TimelinePath 
                        stages={journeyStages} 
                        currentStageIndex={currentStageIndex} 
                        showTakePathfinderButton={currentStageIndex === 0 && !pathfinderData?.results}
                      />
                    </CardContent>
                  </Card>
                  
                  {/* Strengths and Progress */}
                  {pathfinderData?.results && (
                    <div className="mt-8">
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
                                  <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                                    <div 
                                      className="h-2 rounded-full bg-primary-500 transition-all duration-1000 ease-out" 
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
                                  <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                                    <div 
                                      className="h-2 rounded-full bg-secondary-500 transition-all duration-1000 ease-out" 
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
                                  <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700 overflow-hidden">
                                    <div 
                                      className="h-2 rounded-full bg-indigo-500 transition-all duration-1000 ease-out" 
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
                </TabsContent>
                
                <TabsContent value="growth" className="mt-6">
                  <div className="grid grid-cols-1 gap-6">
                    <GrowthChart 
                      metrics={getGrowthMetrics()}
                      title="Growth Over Time"
                      subtitle="Your development across key areas"
                      height={350}
                    />
                    
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg">XP Growth</CardTitle>
                            <div className="p-2 rounded-full bg-primary-100 dark:bg-primary-900/20">
                              <Zap className="h-5 w-5 text-primary-500" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="mt-2 space-y-2">
                            <p className="text-4xl font-bold">{progressData?.xp || 0}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Total experience points earned
                            </p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-4">
                              <div 
                                className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2.5 rounded-full"
                                style={{ width: `${(progressData?.xp % 100)}%` }}
                              ></div>
                            </div>
                            <p className="text-xs text-right mt-1 text-gray-600 dark:text-gray-400">
                              {progressData?.xp % 100}/100 XP to next level
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg">Quest Activity</CardTitle>
                            <div className="p-2 rounded-full bg-green-100 dark:bg-green-900/20">
                              <CheckSquare className="h-5 w-5 text-green-500" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="mt-2 space-y-2">
                            <p className="text-4xl font-bold">{progressData?.questStats?.completed || 0}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Quests completed out of {progressData?.questStats?.total || 0}
                            </p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-4">
                              <div 
                                className="bg-gradient-to-r from-green-500 to-emerald-500 h-2.5 rounded-full"
                                style={{ width: `${progressData?.questStats ? (progressData.questStats.completed / progressData.questStats.total) * 100 : 0}%` }}
                              ></div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      
                      <Card>
                        <CardHeader className="pb-2">
                          <div className="flex items-start justify-between">
                            <CardTitle className="text-lg">Achievements</CardTitle>
                            <div className="p-2 rounded-full bg-amber-100 dark:bg-amber-900/20">
                              <Award className="h-5 w-5 text-amber-500" />
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="mt-2 space-y-2">
                            <p className="text-4xl font-bold">{progressData?.achievementStats?.unlocked || 0}</p>
                            <p className="text-sm text-gray-500 dark:text-gray-400">
                              Achievements unlocked out of {progressData?.achievementStats?.total || 0}
                            </p>
                            <div className="w-full bg-gray-200 rounded-full h-2.5 dark:bg-gray-700 mt-4">
                              <div 
                                className="bg-gradient-to-r from-amber-500 to-orange-500 h-2.5 rounded-full"
                                style={{ width: `${progressData?.achievementStats ? (progressData.achievementStats.unlocked / progressData.achievementStats.total) * 100 : 0}%` }}
                              ></div>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </TabsContent>
                
                <TabsContent value="milestones" className="mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle>Journey Milestones</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {journeyMilestones.map((milestone, index) => (
                          <MilestoneCard
                            key={index}
                            title={milestone.title}
                            description={milestone.description}
                            stageId={milestone.stageId}
                            icon={milestone.icon as any}
                            unlocked={getMilestoneStatus(milestone)}
                            index={index}
                          />
                        ))}
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
              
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
