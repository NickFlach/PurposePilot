import { useState } from "react";
import { motion } from "framer-motion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Award, Lock, Gift, Check, Trophy } from "lucide-react";

interface MilestoneCardProps {
  title: string;
  description: string;
  unlocked: boolean;
  unlockedAt?: string | null;
  icon?: "award" | "gift" | "trophy" | "check";
  stageId?: string;
  index?: number;
}

export default function MilestoneCard({
  title,
  description,
  unlocked,
  unlockedAt,
  icon = "award",
  stageId,
  index = 0
}: MilestoneCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  
  // Map stage IDs to colors
  const stageColors: Record<string, string> = {
    "calling": "from-blue-500 to-blue-700",
    "illumination": "from-amber-500 to-amber-700",
    "pathway": "from-green-500 to-green-700",
    "momentum": "from-purple-500 to-purple-700",
    "integration": "from-rose-500 to-rose-700",
  };

  const gradientClass = stageId ? stageColors[stageId] : "from-primary-500 to-primary-700";
  
  const iconMap = {
    "award": Award,
    "gift": Gift,
    "trophy": Trophy,
    "check": Check
  };
  
  const IconComponent = iconMap[icon];

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.1, duration: 0.5 }}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className="w-full"
    >
      <Card className={`
        overflow-hidden transition-all duration-300
        ${unlocked ? 'border-primary-200 dark:border-primary-900' : 'opacity-70 hover:opacity-100'}
        ${isHovered ? 'shadow-md transform -translate-y-1' : ''}
      `}>
        <div className={`h-1.5 w-full bg-gradient-to-r ${unlocked ? gradientClass : 'from-gray-300 to-gray-400 dark:from-gray-700 dark:to-gray-600'}`} />
        <CardHeader className="pb-2">
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="text-base font-medium">{title}</CardTitle>
              {unlockedAt && unlocked && (
                <CardDescription className="text-xs mt-1">
                  Unlocked: {new Date(unlockedAt).toLocaleDateString()}
                </CardDescription>
              )}
            </div>
            <div className={`
              p-2 rounded-full 
              ${unlocked 
                ? `bg-gradient-to-br ${gradientClass} text-white` 
                : 'bg-gray-100 dark:bg-gray-800'}
            `}>
              {unlocked ? (
                <IconComponent className="h-5 w-5" />
              ) : (
                <Lock className="h-5 w-5 text-gray-400 dark:text-gray-500" />
              )}
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-gray-600 dark:text-gray-400">{description}</p>
        </CardContent>
      </Card>
    </motion.div>
  );
}