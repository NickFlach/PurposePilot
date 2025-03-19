import { Card, CardContent } from "@/components/ui/card";
import ProgressCircle from "@/components/journey/progress-circle";
import DailyInsight from "@/components/dashboard/daily-insight";

interface JourneyOverviewProps {
  progressData: any;
  dailyInsight: any;
}

export default function JourneyOverview({ progressData, dailyInsight }: JourneyOverviewProps) {
  // Map journey stage to display name
  const getJourneyStageTitle = (stage: string) => {
    switch (stage) {
      case 'calling':
        return 'The Calling';
      case 'illumination':
        return 'Illumination';
      case 'pathway':
        return 'The Pathway';
      case 'momentum':
        return 'Momentum';
      case 'integration':
        return 'Integration';
      default:
        return 'The Calling';
    }
  };

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div className="md:col-span-2 bg-white rounded-xl shadow-sm p-6 dark:bg-gray-800">
        <h3 className="font-serif text-xl font-semibold mb-4">
          Your Current Path: {getJourneyStageTitle(progressData?.journeyStage || 'calling')}
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-4">
          {progressData?.journeyStage === 'calling' ? (
            "You're beginning your journey of self-discovery. Take the Pathfinder Quiz to uncover your strengths."
          ) : progressData?.journeyStage === 'illumination' ? (
            "You've begun to discover your natural strengths and emerging purpose. Continue exploring to unlock deeper insights."
          ) : progressData?.journeyStage === 'pathway' ? (
            "You're actively exploring different paths and taking action. Keep experimenting to find what resonates with you."
          ) : progressData?.journeyStage === 'momentum' ? (
            "You're building momentum in your chosen direction. Focus on mastery and growth in your key areas."
          ) : (
            "You're living with purpose and integrating your values. Consider mentoring others on their journey."
          )}
        </p>
        
        <div className="flex flex-col md:flex-row md:items-center space-y-6 md:space-y-0 md:space-x-8 mt-6">
          <div>
            <ProgressCircle 
              percentage={progressData?.strengthsData?.overallProgress || 65} 
              size={120} 
              strokeWidth={12}
            />
          </div>
          
          <div className="flex-1">
            <div className="flex flex-col space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">Self-Awareness</span>
                  <span className="text-sm font-medium">
                    {progressData?.strengthsData?.selfAwareness || 72}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                  <div 
                    className="h-2 rounded-full bg-primary-400" 
                    style={{ width: `${progressData?.strengthsData?.selfAwareness || 72}%` }}
                  ></div>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">Direction Clarity</span>
                  <span className="text-sm font-medium">
                    {progressData?.strengthsData?.directionClarity || 49}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                  <div 
                    className="h-2 rounded-full bg-secondary-400" 
                    style={{ width: `${progressData?.strengthsData?.directionClarity || 49}%` }}
                  ></div>
                </div>
              </div>
              
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm font-medium">Emotional Intelligence</span>
                  <span className="text-sm font-medium">
                    {progressData?.strengthsData?.emotionalIntelligence || 85}%
                  </span>
                </div>
                <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                  <div 
                    className="h-2 rounded-full bg-indigo-400" 
                    style={{ width: `${progressData?.strengthsData?.emotionalIntelligence || 85}%` }}
                  ></div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      
      {/* Daily Insight */}
      <DailyInsight dailyInsight={dailyInsight} />
    </div>
  );
}
