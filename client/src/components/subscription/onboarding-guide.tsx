import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  ArrowRight, 
  ArrowLeft, 
  X, 
  Compass, 
  Bot, 
  HeartHandshake, 
  CheckCircle, 
  Brain, 
  LightbulbIcon, 
  RefreshCw,
  Dices
} from 'lucide-react';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';

interface OnboardingGuideProps {
  onPlanSelect: (tier: string) => void;
  onClose: () => void;
}

type Question = {
  id: string;
  text: string;
  options: {
    id: string;
    text: string;
    icon?: React.ReactNode;
    planWeight: {
      basic: number;
      mentor: number;
      premium: number;
    };
  }[];
};

export function OnboardingGuide({ onPlanSelect, onClose }: OnboardingGuideProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<string | null>(null);
  
  const questions: Question[] = [
    {
      id: 'goal',
      text: 'What\'s your primary goal with Aletheia?',
      options: [
        { 
          id: 'self_reflection', 
          text: 'Self-reflection and personal insights', 
          icon: <Brain className="h-5 w-5" />,
          planWeight: { basic: 6, mentor: 9, premium: 5 } 
        },
        { 
          id: 'guidance', 
          text: 'Guidance and mentorship', 
          icon: <Compass className="h-5 w-5" />,
          planWeight: { basic: 3, mentor: 9, premium: 7 } 
        },
        { 
          id: 'personal_growth', 
          text: 'Structured personal growth', 
          icon: <RefreshCw className="h-5 w-5" />,
          planWeight: { basic: 5, mentor: 7, premium: 9 } 
        },
        { 
          id: 'explore', 
          text: 'Just exploring my options', 
          icon: <Dices className="h-5 w-5" />,
          planWeight: { basic: 8, mentor: 5, premium: 3 } 
        }
      ]
    },
    {
      id: 'time',
      text: 'How much time can you commit to personal development?',
      options: [
        { 
          id: 'minimal', 
          text: 'A few minutes when I can', 
          planWeight: { basic: 8, mentor: 5, premium: 3 } 
        },
        { 
          id: 'some', 
          text: '15-30 minutes daily', 
          planWeight: { basic: 6, mentor: 8, premium: 6 } 
        },
        { 
          id: 'dedicated', 
          text: 'Dedicated time several days a week', 
          planWeight: { basic: 3, mentor: 7, premium: 9 } 
        },
        { 
          id: 'serious', 
          text: 'I\'m serious about making this a priority', 
          planWeight: { basic: 2, mentor: 6, premium: 10 } 
        }
      ]
    },
    {
      id: 'ai_comfort',
      text: 'How do you feel about AI-assisted personal development?',
      options: [
        { 
          id: 'skeptical', 
          text: 'Skeptical, prefer human-designed content', 
          planWeight: { basic: 9, mentor: 4, premium: 2 } 
        },
        { 
          id: 'curious', 
          text: 'Curious but cautious', 
          planWeight: { basic: 7, mentor: 8, premium: 5 } 
        },
        { 
          id: 'comfortable', 
          text: 'Comfortable with AI guidance', 
          planWeight: { basic: 3, mentor: 9, premium: 7 } 
        },
        { 
          id: 'enthusiastic', 
          text: 'Enthusiastic about AI-powered growth', 
          planWeight: { basic: 1, mentor: 6, premium: 10 } 
        }
      ]
    },
    {
      id: 'support',
      text: 'What kind of support would be most valuable to you?',
      options: [
        { 
          id: 'tools', 
          text: 'Simple tools for self-guided development', 
          planWeight: { basic: 10, mentor: 5, premium: 3 } 
        },
        { 
          id: 'reflection', 
          text: 'A reflective partner for deeper insights', 
          planWeight: { basic: 3, mentor: 10, premium: 6 } 
        },
        { 
          id: 'action', 
          text: 'Action plans and specific recommendations', 
          planWeight: { basic: 2, mentor: 6, premium: 10 } 
        },
        { 
          id: 'comprehensive', 
          text: 'Comprehensive support across all areas', 
          planWeight: { basic: 1, mentor: 5, premium: 10 } 
        }
      ]
    }
  ];
  
  const handleAnswer = (optionId: string) => {
    const newAnswers = { ...answers, [questions[currentStep].id]: optionId };
    setAnswers(newAnswers);
    
    if (currentStep < questions.length - 1) {
      setCurrentStep(currentStep + 1);
    } else {
      // Calculate results
      calculateRecommendation(newAnswers);
    }
  };
  
  const calculateRecommendation = (userAnswers: Record<string, string>) => {
    let scores = { basic: 0, mentor: 0, premium: 0 };
    
    // Calculate score for each plan based on answers
    Object.entries(userAnswers).forEach(([questionId, answerId]) => {
      const question = questions.find(q => q.id === questionId);
      if (question) {
        const option = question.options.find(o => o.id === answerId);
        if (option) {
          scores.basic += option.planWeight.basic;
          scores.mentor += option.planWeight.mentor;
          scores.premium += option.planWeight.premium;
        }
      }
    });
    
    // Normalize scores (0-100)
    const maxPossible = questions.length * 10; // Max possible score per plan
    scores.basic = Math.round((scores.basic / maxPossible) * 100);
    scores.mentor = Math.round((scores.mentor / maxPossible) * 100);
    scores.premium = Math.round((scores.premium / maxPossible) * 100);
    
    // Find highest score
    let recommendation: string;
    if (scores.premium > scores.mentor && scores.premium > scores.basic) {
      recommendation = 'premium';
    } else if (scores.mentor > scores.basic) {
      recommendation = 'mentor';
    } else {
      recommendation = 'basic';
    }
    
    setResult(recommendation);
  };
  
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };
  
  const handleReset = () => {
    setCurrentStep(0);
    setAnswers({});
    setResult(null);
  };
  
  const handleSelectPlan = () => {
    if (result) {
      onPlanSelect(result);
    }
  };

  const planIcons = {
    basic: <Compass className="h-6 w-6" />,
    mentor: <Bot className="h-6 w-6" />,
    premium: <HeartHandshake className="h-6 w-6" />
  };
  
  const planTitles = {
    basic: 'Basic Plan',
    mentor: 'AI Mentor Plan',
    premium: 'Premium Plan'
  };
  
  const planDescriptions = {
    basic: 'Essential tools for self-guided growth',
    mentor: 'AI-powered guidance and reflection',
    premium: 'Comprehensive development with agent assistance'
  };
  
  const planRecommendations = {
    basic: 'Based on your preferences, the Basic Plan offers a good starting point for self-guided exploration with core tools and community access.',
    mentor: 'The AI Mentor Plan aligns with your needs, providing personalized guidance and enhanced tools for a deeper growth experience.',
    premium: 'For your level of commitment and goals, the Premium Plan offers the most comprehensive support with personalized agent assistance.'
  };

  return (
    <div className="bg-card border rounded-lg shadow-sm p-6 relative">
      <Button 
        variant="ghost" 
        size="icon" 
        className="absolute right-2 top-2" 
        onClick={onClose}
      >
        <X className="h-4 w-4" />
      </Button>
      
      {result ? (
        // Results view
        <div className="space-y-6">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Your Recommended Plan</h2>
            <p className="text-muted-foreground">
              Based on your answers, we think this plan would be the best fit for your needs.
            </p>
          </div>
          
          <div className="flex flex-col items-center mb-6">
            <div className="bg-primary/10 p-4 rounded-full mb-4">
              {result && planIcons[result as keyof typeof planIcons]}
            </div>
            <h3 className="text-xl font-bold flex items-center gap-2">
              {result && planTitles[result as keyof typeof planTitles]}
              <CheckCircle className="h-5 w-5 text-green-500" />
            </h3>
            <p className="text-muted-foreground mt-1">
              {result && planDescriptions[result as keyof typeof planDescriptions]}
            </p>
          </div>
          
          <div className="bg-muted p-4 rounded-lg mb-6">
            <h4 className="font-medium mb-2">Why This Plan?</h4>
            <p className="text-sm">
              {result && planRecommendations[result as keyof typeof planRecommendations]}
            </p>
          </div>
          
          <div className="flex flex-col gap-4 mb-4">
            <h4 className="font-medium">Plan Match Analysis</h4>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">Basic Plan</span>
                  <span className="text-sm">{answers.basic}%</span>
                </div>
                <Progress value={answers.basic} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">AI Mentor Plan</span>
                  <span className="text-sm">{answers.mentor}%</span>
                </div>
                <Progress value={answers.mentor} className="h-2" />
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-sm">Premium Plan</span>
                  <span className="text-sm">{answers.premium}%</span>
                </div>
                <Progress value={answers.premium} className="h-2" />
              </div>
            </div>
          </div>
          
          <div className="flex justify-between gap-4 mt-8">
            <Button variant="outline" onClick={handleReset}>
              Start Over
            </Button>
            <Button onClick={handleSelectPlan}>
              View {result && planTitles[result as keyof typeof planTitles]} <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </div>
        </div>
      ) : (
        // Questions view
        <div>
          <div className="mb-8">
            <div className="flex justify-between mb-2 text-sm text-muted-foreground">
              <span>Question {currentStep + 1} of {questions.length}</span>
              <span>{Math.round(((currentStep + 1) / questions.length) * 100)}% Complete</span>
            </div>
            <Progress value={((currentStep + 1) / questions.length) * 100} className="h-2" />
          </div>
          
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold mb-2">Find Your Ideal Plan</h2>
            <p className="text-muted-foreground">
              Answer a few questions to get a personalized plan recommendation.
            </p>
          </div>
          
          <div className="mb-8">
            <h3 className="text-xl font-medium mb-6">{questions[currentStep].text}</h3>
            <div className="grid gap-4">
              {questions[currentStep].options.map(option => (
                <Card 
                  key={option.id}
                  className={`
                    border-2 cursor-pointer transition-all hover:border-primary 
                    ${answers[questions[currentStep].id] === option.id ? 'border-primary bg-primary/5' : 'border-border'}
                  `}
                  onClick={() => handleAnswer(option.id)}
                >
                  <CardContent className="p-4 flex items-center gap-3">
                    {option.icon && <div className="text-primary">{option.icon}</div>}
                    <div className="flex-grow">{option.text}</div>
                    {answers[questions[currentStep].id] === option.id && (
                      <CheckCircle className="h-5 w-5 text-primary flex-shrink-0" />
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
          
          <div className="flex justify-between mt-8">
            <Button 
              variant="outline" 
              onClick={handlePrevious}
              disabled={currentStep === 0}
            >
              <ArrowLeft className="mr-2 h-4 w-4" /> Previous
            </Button>
            <Button 
              variant="outline" 
              onClick={onClose}
            >
              Skip Guide
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}