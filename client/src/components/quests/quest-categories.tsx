import { useMemo } from "react";
import { 
  CircleHelp, 
  LucideIcon, 
  Brain, 
  UserRound, 
  Lightbulb, 
  Palette 
} from "lucide-react";

interface QuestCategoriesProps {
  quests: Array<{
    quest: {
      questType: string;
      [key: string]: any;
    };
    completed: boolean;
  }>;
}

interface QuestCategoryData {
  type: string;
  icon: LucideIcon;
  color: string;
  total: number;
  completed: number;
}

export default function QuestCategories({ quests }: QuestCategoriesProps) {
  // Calculate stats for each quest type
  const categories = useMemo(() => {
    const typeMap: Record<string, QuestCategoryData> = {
      reflection: {
        type: "Reflection",
        icon: Brain,
        color: "bg-blue-500",
        total: 0,
        completed: 0
      },
      social: {
        type: "Social",
        icon: UserRound,
        color: "bg-purple-500",
        total: 0,
        completed: 0
      },
      action: {
        type: "Action",
        icon: Lightbulb,
        color: "bg-green-500",
        total: 0,
        completed: 0
      },
      creative: {
        type: "Creative",
        icon: Palette,
        color: "bg-amber-500",
        total: 0,
        completed: 0
      }
    };
    
    // Count quests by type
    quests.forEach(userQuest => {
      const type = userQuest.quest.questType.toLowerCase();
      if (typeMap[type]) {
        typeMap[type].total += 1;
        if (userQuest.completed) {
          typeMap[type].completed += 1;
        }
      }
    });
    
    // Convert to array and filter out empty categories
    return Object.values(typeMap).filter(cat => cat.total > 0);
  }, [quests]);
  
  if (categories.length === 0) {
    return null;
  }
  
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {categories.map((category) => (
        <div 
          key={category.type} 
          className="bg-white dark:bg-gray-800 rounded-lg p-4 border border-gray-200 dark:border-gray-700"
        >
          <div className="flex items-center space-x-3">
            <div className={`p-2 rounded-full ${category.color} bg-opacity-20 dark:bg-opacity-30`}>
              <category.icon className={`h-5 w-5 text-${category.color.replace('bg-', '')}`} />
            </div>
            <div>
              <h3 className="font-medium">{category.type}</h3>
              <div className="text-sm text-gray-500 dark:text-gray-400">
                {category.completed} of {category.total} completed
              </div>
            </div>
          </div>
          
          {/* Progress bar */}
          <div className="mt-3 h-2 w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
            <div 
              className={`h-full ${category.color}`} 
              style={{ 
                width: `${category.total > 0 ? (category.completed / category.total) * 100 : 0}%` 
              }}
            ></div>
          </div>
        </div>
      ))}
    </div>
  );
}