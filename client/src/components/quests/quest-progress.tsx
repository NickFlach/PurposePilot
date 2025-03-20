import { useMemo } from "react";
import { Award, CheckCircle2, BadgeCheck } from "lucide-react";
import { Progress } from "@/components/ui/progress";

interface QuestProgressProps {
  quests: Array<{
    completed: boolean;
    quest: {
      xpReward: number;
    };
    [key: string]: any;
  }>;
}

export default function QuestProgress({ quests }: QuestProgressProps) {
  const stats = useMemo(() => {
    const total = quests.length;
    const completed = quests.filter(q => q.completed).length;
    const completionRate = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    const totalXP = quests.reduce((sum, userQuest) => {
      if (userQuest.completed) {
        return sum + userQuest.quest.xpReward;
      }
      return sum;
    }, 0);
    
    const availableXP = quests.reduce((sum, userQuest) => {
      if (!userQuest.completed) {
        return sum + userQuest.quest.xpReward;
      }
      return sum;
    }, 0);
    
    return {
      total,
      completed,
      completionRate,
      totalXP,
      availableXP
    };
  }, [quests]);
  
  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      {/* Overall quest progress */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center mb-3">
          <CheckCircle2 className="h-5 w-5 mr-2 text-primary" />
          <h3 className="font-medium">Quest Completion</h3>
        </div>
        
        <div className="text-3xl font-bold mb-2">
          {stats.completionRate}%
        </div>
        
        <Progress value={stats.completionRate} className="h-2" />
        
        <div className="mt-3 text-sm text-gray-600 dark:text-gray-400">
          {stats.completed} of {stats.total} quests completed
        </div>
      </div>
      
      {/* XP Earned */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center mb-3">
          <Award className="h-5 w-5 mr-2 text-primary" />
          <h3 className="font-medium">XP Earned</h3>
        </div>
        
        <div className="text-3xl font-bold mb-1">
          {stats.totalXP} XP
        </div>
        
        <div className="text-sm text-gray-600 dark:text-gray-400">
          from completed quests
        </div>
      </div>
      
      {/* Available XP */}
      <div className="bg-white dark:bg-gray-800 rounded-lg p-5 border border-gray-200 dark:border-gray-700">
        <div className="flex items-center mb-3">
          <BadgeCheck className="h-5 w-5 mr-2 text-primary" />
          <h3 className="font-medium">Available XP</h3>
        </div>
        
        <div className="text-3xl font-bold mb-1">
          {stats.availableXP} XP
        </div>
        
        <div className="text-sm text-gray-600 dark:text-gray-400">
          from pending quests
        </div>
      </div>
    </div>
  );
}