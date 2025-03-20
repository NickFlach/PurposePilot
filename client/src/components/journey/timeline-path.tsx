import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Star, ChevronRight } from "lucide-react";
import { Link } from "wouter";

export interface JourneyStage {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  color: string;
}

interface TimelinePathProps {
  stages: JourneyStage[];
  currentStageIndex: number;
  showTakePathfinderButton?: boolean;
}

export default function TimelinePath({ 
  stages, 
  currentStageIndex,
  showTakePathfinderButton = false
}: TimelinePathProps) {
  const [isVisible, setIsVisible] = useState(false);
  
  // Trigger animation after component mount
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(true);
    }, 300);
    
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative mb-12">
      {/* Journey path track */}
      <div className="absolute top-9 left-6 right-6 h-1.5 bg-gray-200 dark:bg-gray-700 rounded-full"></div>
      
      {/* Animated progress */}
      <motion.div 
        className="absolute top-9 left-6 h-1.5 bg-gradient-to-r from-primary-500 to-secondary-500 rounded-full"
        initial={{ width: 0 }}
        animate={{ 
          width: isVisible ? `${(currentStageIndex / (stages.length - 1)) * 100}%` : 0 
        }}
        transition={{ duration: 1.5, ease: "easeOut" }}
      ></motion.div>
      
      {/* Journey stages */}
      <div className="flex justify-between relative">
        {stages.map((stage, index) => {
          const isActive = index <= currentStageIndex;
          const isCurrent = index === currentStageIndex;
          
          return (
            <div key={stage.id} className="flex flex-col items-center">
              <motion.div 
                className={`
                  w-9 h-9 rounded-full flex items-center justify-center z-10
                  transition-all duration-300 shadow-md
                  ${isActive 
                    ? 'bg-gradient-to-br from-primary-500 to-secondary-500 text-white'
                    : 'bg-gray-200 text-gray-500 dark:bg-gray-700 dark:text-gray-400'
                  }
                  ${isCurrent ? 'ring-4 ring-primary-100 dark:ring-primary-900' : ''}
                `}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ 
                  scale: 1, 
                  opacity: 1,
                }}
                transition={{ 
                  delay: index * 0.2,
                  duration: 0.5
                }}
              >
                {isActive ? (
                  <Star className="h-5 w-5" />
                ) : (
                  <span className="text-sm font-medium">{index + 1}</span>
                )}
              </motion.div>
              <motion.div 
                className={`
                  mt-3 text-center max-w-[120px] transition-colors 
                  ${isCurrent ? 'font-medium text-primary-600 dark:text-primary-400' : 'text-gray-600 dark:text-gray-400'}
                `}
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ delay: 0.3 + index * 0.1, duration: 0.5 }}
              >
                <p className="text-sm font-medium">{stage.title}</p>
                <p className="text-xs mt-1 hidden md:block">{stage.description}</p>
              </motion.div>
            </div>
          );
        })}
      </div>
      
      {/* Current stage details */}
      <motion.div 
        className="mt-10 p-5 border border-gray-200 dark:border-gray-700 rounded-lg bg-white dark:bg-gray-800"
        initial={{ y: 20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ delay: 0.8, duration: 0.5 }}
      >
        <div className="flex items-start md:items-center flex-col md:flex-row mb-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${stages[currentStageIndex].color}`}>
            {stages[currentStageIndex].icon}
          </div>
          <div className="md:ml-4 mt-3 md:mt-0">
            <h3 className="text-xl font-medium">{stages[currentStageIndex].title}</h3>
            <p className="text-gray-600 dark:text-gray-400">{stages[currentStageIndex].description}</p>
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
        
        {currentStageIndex === 0 && showTakePathfinderButton && (
          <Link href="/pathfinder">
            <motion.div
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              <button className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-gradient-to-r from-primary-500 to-secondary-500 hover:from-primary-600 hover:to-secondary-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary-500">
                Take the Pathfinder Quiz
                <ChevronRight className="ml-2 h-4 w-4" />
              </button>
            </motion.div>
          </Link>
        )}
      </motion.div>
    </div>
  );
}