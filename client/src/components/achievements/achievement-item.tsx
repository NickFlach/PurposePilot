import { useState } from "react";
import { format } from "date-fns";
import { Lock, Award, Calendar } from "lucide-react";

interface AchievementProps {
  achievement: {
    id: number;
    title: string;
    description: string;
    icon: string;
    xpReward: number;
    achievementType: string;
    unlocked?: boolean;
    unlockedAt?: string | null;
  };
  unlocked: boolean;
}

export default function AchievementItem({ achievement, unlocked }: AchievementProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  // Map achievement icon to component
  const getIconComponent = () => {
    // Using the icon string from the achievement record
    // In a real implementation, you'd map this to the appropriate icon component
    return <Award className="h-5 w-5" />;
  };
  
  // Map achievement type to color
  const getTypeColor = () => {
    switch (achievement.achievementType.toLowerCase()) {
      case 'journey':
        return 'bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300';
      case 'social':
        return 'bg-purple-100 text-purple-800 dark:bg-purple-900/30 dark:text-purple-300';
      case 'quest':
        return 'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300';
      case 'assessment':
        return 'bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300';
      case 'journal':
        return 'bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900/30 dark:text-gray-300';
    }
  };

  return (
    <div 
      className={`
        relative rounded-lg p-4 transition-all 
        ${unlocked 
          ? isHovered 
            ? 'bg-primary-50 dark:bg-gray-700' 
            : 'bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700' 
          : 'bg-gray-100 dark:bg-gray-800 border border-gray-200 dark:border-gray-700'
        }
      `}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="flex items-center space-x-4">
        {/* Achievement Icon */}
        <div className={`
          w-12 h-12 rounded-full flex items-center justify-center flex-shrink-0
          ${unlocked ? getTypeColor() : 'bg-gray-200 dark:bg-gray-700 text-gray-500 dark:text-gray-400'}
        `}>
          {unlocked ? (
            getIconComponent()
          ) : (
            <Lock className="h-5 w-5" />
          )}
        </div>
        
        {/* Achievement Details */}
        <div className="flex-1">
          <h4 className={`font-medium ${!unlocked && 'text-gray-500 dark:text-gray-400'}`}>
            {achievement.title}
          </h4>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            {achievement.description}
          </p>
          
          {/* Achievement Metadata */}
          <div className="flex items-center mt-2 text-xs text-gray-500 dark:text-gray-400">
            {unlocked && achievement.unlockedAt && (
              <>
                <Calendar className="h-3 w-3 mr-1" />
                <span>Unlocked on {format(new Date(achievement.unlockedAt), 'MMM d, yyyy')}</span>
                <span className="mx-1">•</span>
              </>
            )}
            <span>+{achievement.xpReward} XP</span>
          </div>
        </div>
        
        {/* Achievement Status Badge */}
        {unlocked ? (
          <div className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full dark:bg-green-900/30 dark:text-green-300">
            Unlocked
          </div>
        ) : (
          <div className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full dark:bg-gray-700 dark:text-gray-300">
            Locked
          </div>
        )}
      </div>
      
      {/* Visual indicator for unlocked achievements */}
      {unlocked && (
        <div className="absolute top-0 left-0 w-2 h-2 rounded-full bg-green-500 m-1"></div>
      )}
    </div>
  );
}
