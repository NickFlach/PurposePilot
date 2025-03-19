import { useState } from "react";
import { Button } from "@/components/ui/button";
import { CheckCircle, Clock, Award } from "lucide-react";
import { format } from "date-fns";

interface QuestItemProps {
  quest: {
    id: number;
    title: string;
    description: string;
    xpReward: number;
    questType: string;
  };
  completed: boolean;
  completedAt?: string | null;
  onComplete?: () => void;
}

export default function QuestItem({
  quest,
  completed,
  completedAt,
  onComplete
}: QuestItemProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  // Map quest type to icon
  const getQuestTypeIcon = () => {
    switch (quest.questType.toLowerCase()) {
      case 'reflection':
        return <Clock className="h-4 w-4" />;
      case 'action':
        return <Award className="h-4 w-4" />;
      case 'social':
        return <Award className="h-4 w-4" />;
      case 'creative':
        return <Award className="h-4 w-4" />;
      case 'assessment':
        return <Award className="h-4 w-4" />;
      default:
        return <Award className="h-4 w-4" />;
    }
  };
  
  // Map quest type to color
  const getQuestTypeColor = () => {
    switch (quest.questType.toLowerCase()) {
      case 'reflection':
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300';
      case 'action':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'social':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'creative':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      case 'assessment':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
    }
  };

  return (
    <div 
      className={`
        relative rounded-lg p-5 transition-all
        ${completed 
          ? 'bg-gray-100 dark:bg-gray-800' 
          : isHovered 
            ? 'bg-primary-50 dark:bg-gray-700' 
            : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
        }
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {/* Quest Header */}
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center">
          <div className={`mr-3 p-2 rounded-full ${getQuestTypeColor()}`}>
            {getQuestTypeIcon()}
          </div>
          <div>
            <h3 className={`font-medium ${completed ? 'line-through text-gray-500 dark:text-gray-400' : ''}`}>
              {quest.title}
            </h3>
            <div className="flex items-center text-xs text-gray-500 dark:text-gray-400 mt-1">
              <span className="capitalize">{quest.questType}</span>
              <span className="mx-1">•</span>
              <span>{quest.xpReward} XP</span>
            </div>
          </div>
        </div>
        
        {completed && (
          <div className="bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300 py-1 px-2 rounded text-xs font-medium flex items-center">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </div>
        )}
      </div>
      
      {/* Quest Description */}
      <p className="text-gray-600 dark:text-gray-400 mb-4">
        {quest.description}
      </p>
      
      {/* Quest Footer */}
      <div className="flex justify-between items-center">
        {completed ? (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {completedAt && `Completed on ${format(new Date(completedAt), 'MMM d, yyyy')}`}
          </div>
        ) : (
          <div className="flex-1"></div>
        )}
        
        {!completed && onComplete && (
          <Button onClick={onComplete} className="ml-auto">
            Mark as Completed
          </Button>
        )}
      </div>
    </div>
  );
}
