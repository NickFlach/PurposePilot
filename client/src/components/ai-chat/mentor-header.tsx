import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { 
  Brain, 
  Sparkles, 
  Heart, 
  Target, 
  Menu, 
  MoreHorizontal, 
  Trash2, 
  RefreshCw, 
  Settings,
  HelpCircle
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export type MentorMode = 'balanced' | 'guidance' | 'reflection' | 'action';

interface MentorHeaderProps {
  title: string;
  description?: string;
  onClearHistory: () => void;
  onChangeMentorMode: (mode: MentorMode) => void;
  currentMode: MentorMode;
}

export default function MentorHeader({
  title,
  description,
  onClearHistory,
  onChangeMentorMode,
  currentMode,
}: MentorHeaderProps) {
  const [showModeSelector, setShowModeSelector] = useState(false);
  
  const mentorModes = [
    {
      id: 'balanced' as MentorMode,
      label: 'Balanced Guidance',
      description: 'A mix of reflective questions and practical advice',
      icon: <Brain className="h-5 w-5" />,
    },
    {
      id: 'reflection' as MentorMode,
      label: 'Deep Reflection',
      description: 'Focuses on introspection and self-awareness',
      icon: <Sparkles className="h-5 w-5" />,
    },
    {
      id: 'guidance' as MentorMode,
      label: 'Compassionate Guidance',
      description: 'Supportive mentorship with encouragement',
      icon: <Heart className="h-5 w-5" />,
    },
    {
      id: 'action' as MentorMode,
      label: 'Action-Oriented',
      description: 'Practical steps and actionable advice',
      icon: <Target className="h-5 w-5" />,
    },
  ];
  
  const currentModeInfo = mentorModes.find(mode => mode.id === currentMode) || mentorModes[0];

  return (
    <div className="relative pt-6 pb-4 px-4 md:px-6 border-b border-gray-200 dark:border-gray-700 bg-gradient-to-r from-primary-50 to-secondary-50 dark:from-primary-950/30 dark:to-secondary-950/30">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-xl sm:text-2xl font-serif font-medium text-gray-900 dark:text-gray-50 flex items-center">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex-shrink-0 flex items-center justify-center text-white mr-3">
              A
            </div>
            {title}
          </h2>
          {description && (
            <p className="text-sm text-gray-600 dark:text-gray-400 mt-1 ml-[52px]">
              {description}
            </p>
          )}
        </div>
        
        <div className="flex items-center space-x-2">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button 
                  variant="outline" 
                  size="sm"
                  className="h-8 gap-1.5"
                  onClick={() => setShowModeSelector(!showModeSelector)}
                >
                  {currentModeInfo.icon}
                  <span className="hidden sm:inline">{currentModeInfo.label}</span>
                </Button>
              </TooltipTrigger>
              <TooltipContent side="bottom">
                <p>{currentModeInfo.description}</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-8 w-8">
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Chat Options</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={onClearHistory} className="text-red-600 dark:text-red-400">
                <Trash2 className="mr-2 h-4 w-4" />
                Clear History
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setShowModeSelector(!showModeSelector)}>
                <Settings className="mr-2 h-4 w-4" />
                Change Mentor Mode
              </DropdownMenuItem>
              <DropdownMenuItem>
                <HelpCircle className="mr-2 h-4 w-4" />
                About AI Mentor
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
      
      {/* Mode Selector */}
      {showModeSelector && (
        <motion.div 
          className="absolute left-0 right-0 top-full z-10 bg-white dark:bg-gray-800 shadow-lg rounded-b-lg overflow-hidden"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.2 }}
        >
          <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3">
            {mentorModes.map((mode) => (
              <div 
                key={mode.id}
                className={`
                  flex items-start p-3 rounded-lg cursor-pointer transition-colors duration-200
                  ${currentMode === mode.id
                    ? 'bg-primary-100 dark:bg-primary-900/30 border border-primary-200 dark:border-primary-700'
                    : 'hover:bg-gray-100 dark:hover:bg-gray-700 border border-transparent'
                  }
                `}
                onClick={() => {
                  onChangeMentorMode(mode.id);
                  setShowModeSelector(false);
                }}
              >
                <div className={`
                  mr-3 p-2 rounded-full
                  ${currentMode === mode.id
                    ? 'bg-primary-200 dark:bg-primary-800 text-primary-700 dark:text-primary-300'
                    : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
                  }
                `}>
                  {mode.icon}
                </div>
                <div>
                  <h3 className="font-medium">{mode.label}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{mode.description}</p>
                </div>
              </div>
            ))}
          </div>
          <div className="bg-gray-50 dark:bg-gray-900 p-3 text-right">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={() => setShowModeSelector(false)}
            >
              Close
            </Button>
          </div>
        </motion.div>
      )}
    </div>
  );
}