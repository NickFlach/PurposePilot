import { useState } from "react";
import { Button } from "@/components/ui/button";
import { 
  CheckCircle, 
  Clock, 
  Award,
  UserRound, 
  Brain, 
  Lightbulb, 
  Palette,
  Star,
  Timer
} from "lucide-react";
import { format } from "date-fns";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";

interface QuestItemProps {
  quest: {
    id: number;
    title: string;
    description: string;
    xpReward: number;
    questType: string;
    isDaily?: boolean;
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
  const [showFullDescription, setShowFullDescription] = useState(false);
  
  // Map quest type to icon
  const getQuestTypeIcon = () => {
    switch (quest.questType.toLowerCase()) {
      case 'reflection':
        return <Brain className="h-4 w-4" />;
      case 'action':
        return <Lightbulb className="h-4 w-4" />;
      case 'social':
        return <UserRound className="h-4 w-4" />;
      case 'creative':
        return <Palette className="h-4 w-4" />;
      case 'assessment':
        return <Star className="h-4 w-4" />;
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

  // Determine if the description needs truncation
  const isLongDescription = quest.description.length > 160;
  const displayDescription = isLongDescription && !showFullDescription 
    ? `${quest.description.substring(0, 160)}...` 
    : quest.description;

  return (
    <div 
      className={`
        relative rounded-lg p-5 transition-all
        ${completed 
          ? 'bg-gray-100 dark:bg-gray-800' 
          : isHovered 
            ? 'bg-primary-50 dark:bg-gray-700/40' 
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
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <span className="flex items-center">
                      <Award className="h-3 w-3 mr-1 inline" />
                      {quest.xpReward} XP
                    </span>
                  </TooltipTrigger>
                  <TooltipContent side="bottom">
                    <p>Experience points earned upon completion</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              
              {quest.isDaily && (
                <>
                  <span className="mx-1">•</span>
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <span className="flex items-center">
                          <Timer className="h-3 w-3 mr-1 inline" />
                          Daily
                        </span>
                      </TooltipTrigger>
                      <TooltipContent side="bottom">
                        <p>This is a daily challenge</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </>
              )}
            </div>
          </div>
        </div>
        
        {completed ? (
          <Badge variant="outline" className="flex items-center bg-green-50 text-green-700 border-green-200 dark:bg-green-900/20 dark:text-green-300 dark:border-green-800">
            <CheckCircle className="h-3 w-3 mr-1" />
            Completed
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-primary-50 text-primary-700 border-primary-200 dark:bg-primary-900/20 dark:text-primary-300 dark:border-primary-800">
            Pending
          </Badge>
        )}
      </div>
      
      {/* Quest Description */}
      <div className="text-gray-600 dark:text-gray-400 mb-4">
        <p>{displayDescription}</p>
        
        {isLongDescription && (
          <button 
            onClick={() => setShowFullDescription(!showFullDescription)}
            className="text-primary-600 hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300 text-sm mt-1 focus:outline-none"
          >
            {showFullDescription ? 'Show less' : 'Read more'}
          </button>
        )}
      </div>
      
      {/* Quest Footer */}
      <div className="flex justify-between items-center">
        {completed ? (
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {completedAt && (
              <div className="flex items-center">
                <Clock className="h-3 w-3 mr-1" />
                {`Completed on ${format(new Date(completedAt), 'MMM d, yyyy')}`}
              </div>
            )}
          </div>
        ) : (
          <div className="flex-1"></div>
        )}
        
        {!completed && onComplete && (
          <Button 
            onClick={onComplete} 
            className="ml-auto"
            variant={isHovered ? "default" : "outline"}
          >
            <CheckCircle className="h-4 w-4 mr-2" />
            Mark as Completed
          </Button>
        )}
      </div>
    </div>
  );
}
