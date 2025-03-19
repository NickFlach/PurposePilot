import { Button } from "@/components/ui/button";
import { Link } from "wouter";

interface DailyInsightProps {
  dailyInsight: {
    quote: string;
    author: string;
    reflection: string;
  } | null | undefined;
}

export default function DailyInsight({ dailyInsight }: DailyInsightProps) {
  // Default values if data is not available
  const quote = dailyInsight?.quote || "The meaning of life is not simply to exist, to survive, but to move ahead, to go up, to achieve, to conquer.";
  const author = dailyInsight?.author || "Arnold Schwarzenegger";
  const reflection = dailyInsight?.reflection || "Your AI Muse suggests reflecting on a time when you felt most accomplished. What motivated you then?";

  return (
    <div className="bg-white rounded-xl shadow-sm p-6 dark:bg-gray-800">
      <h3 className="font-serif text-xl font-semibold mb-4">Today's Insight</h3>
      
      <div className="bg-primary-50 rounded-lg p-4 mb-5 dark:bg-gray-700">
        <p className="italic font-serif text-gray-700 dark:text-gray-300">"{quote}"</p>
        <p className="text-sm text-right mt-2 text-gray-600 dark:text-gray-400">— {author}</p>
      </div>
      
      <p className="text-gray-600 dark:text-gray-400 mb-4">{reflection}</p>
      
      <Link href="/journal">
        <Button 
          variant="outline" 
          className="w-full py-2 bg-primary-100 hover:bg-primary-200 text-primary-800 rounded-lg font-medium transition-colors dark:bg-gray-700 dark:text-primary-300 dark:hover:bg-gray-600"
        >
          Open Reflection Journal
        </Button>
      </Link>
    </div>
  );
}
