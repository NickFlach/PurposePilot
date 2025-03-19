import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { analyzePathfinderResults } from "@/lib/openai";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import QuizInterface from "@/components/pathfinder/quiz-interface";
import ProgressCircle from "@/components/journey/progress-circle";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Loader2, Lightbulb, Map, Target, ChevronRight } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";

// Define the quiz steps
const quizSteps = [
  {
    id: "personality",
    title: "Personality & Values",
    description: "Let's explore what makes you unique",
    questions: [
      {
        id: "energySource",
        text: "Where do you typically get your energy from?",
        type: "single",
        options: [
          { id: "e", text: "Being around other people (Extroversion)" },
          { id: "i", text: "Spending time alone to recharge (Introversion)" },
          { id: "b", text: "A balanced mix of social time and solitude" }
        ]
      },
      {
        id: "decisionMaking",
        text: "When making important decisions, do you typically...",
        type: "single",
        options: [
          { id: "t", text: "Analyze facts and consider logical consequences" },
          { id: "f", text: "Consider how the decision affects people and values" },
          { id: "b", text: "Use both logic and values depending on the situation" }
        ]
      },
      {
        id: "planning",
        text: "How do you prefer to approach projects and tasks?",
        type: "single",
        options: [
          { id: "j", text: "With a clear plan and structure" },
          { id: "p", text: "With flexibility to adapt as I go" },
          { id: "b", text: "It depends on the project - sometimes structured, sometimes flexible" }
        ]
      },
      {
        id: "coreValues",
        text: "Which of these values are most important to you? (Select up to 3)",
        type: "multiple",
        options: [
          { id: "freedom", text: "Freedom & Independence" },
          { id: "security", text: "Security & Stability" },
          { id: "achievement", text: "Achievement & Success" },
          { id: "creativity", text: "Creativity & Self-expression" },
          { id: "helping", text: "Helping Others & Community" },
          { id: "knowledge", text: "Knowledge & Learning" },
          { id: "balance", text: "Balance & Well-being" },
          { id: "recognition", text: "Recognition & Status" }
        ]
      }
    ]
  },
  {
    id: "strengths",
    title: "Skills & Strengths",
    description: "Identify your natural talents and abilities",
    questions: [
      {
        id: "naturalTalents",
        text: "What kinds of activities do people often compliment you on?",
        type: "multiple",
        options: [
          { id: "creative", text: "Creative endeavors (art, writing, design)" },
          { id: "analytical", text: "Solving problems or analytical thinking" },
          { id: "interpersonal", text: "Understanding or helping other people" },
          { id: "leadership", text: "Taking charge or organizing others" },
          { id: "technical", text: "Building, fixing, or technical skills" },
          { id: "verbal", text: "Speaking, writing, or explaining things" },
          { id: "physical", text: "Physical activities or coordination" },
          { id: "detail", text: "Attention to detail or thoroughness" }
        ]
      },
      {
        id: "challenges",
        text: "What kinds of challenges do you enjoy tackling?",
        type: "multiple",
        options: [
          { id: "people", text: "Understanding and working with people" },
          { id: "ideas", text: "Developing new ideas or concepts" },
          { id: "data", text: "Analyzing data and information" },
          { id: "systems", text: "Building or improving systems" },
          { id: "creative", text: "Creative expression and innovation" },
          { id: "practical", text: "Practical, hands-on problems" }
        ]
      },
      {
        id: "confidence",
        text: "Rate your confidence in these different areas:",
        type: "rating",
        options: [
          { id: "communication", text: "Communication skills" },
          { id: "teamwork", text: "Working with others" },
          { id: "leadership", text: "Leadership" },
          { id: "creativity", text: "Creative thinking" },
          { id: "technical", text: "Technical/analytical abilities" },
          { id: "adaptability", text: "Adaptability to change" }
        ]
      }
    ]
  },
  {
    id: "interests",
    title: "Interests & Passions",
    description: "Discover what truly motivates you",
    questions: [
      {
        id: "subjects",
        text: "Which subject areas naturally capture your interest? (Select up to 4)",
        type: "multiple",
        options: [
          { id: "science", text: "Science & Research" },
          { id: "arts", text: "Arts & Culture" },
          { id: "technology", text: "Technology & Computing" },
          { id: "business", text: "Business & Entrepreneurship" },
          { id: "humanities", text: "Humanities & Social Sciences" },
          { id: "education", text: "Education & Teaching" },
          { id: "nature", text: "Nature & Environment" },
          { id: "health", text: "Health & Wellness" },
          { id: "design", text: "Design & Architecture" },
          { id: "media", text: "Media & Communication" }
        ]
      },
      {
        id: "freetime",
        text: "If you had a free day to learn anything, what would you choose?",
        type: "single",
        options: [
          { id: "technical", text: "A technical skill (coding, engineering, etc.)" },
          { id: "creative", text: "A creative skill (art, music, writing, etc.)" },
          { id: "people", text: "A people-oriented skill (coaching, counseling, etc.)" },
          { id: "physical", text: "A physical skill (sports, dance, etc.)" },
          { id: "business", text: "A business skill (marketing, finance, etc.)" },
          { id: "academic", text: "Academic knowledge in a specific field" }
        ]
      },
      {
        id: "causePassion",
        text: "What causes or issues do you feel most passionate about?",
        type: "multiple",
        options: [
          { id: "education", text: "Education & learning opportunities" },
          { id: "environment", text: "Environmental protection & sustainability" },
          { id: "health", text: "Health & wellbeing" },
          { id: "equality", text: "Social justice & equality" },
          { id: "technology", text: "Technological advancement & innovation" },
          { id: "arts", text: "Arts & cultural preservation" },
          { id: "community", text: "Community building & development" },
          { id: "economic", text: "Economic opportunity & prosperity" }
        ]
      }
    ]
  },
  {
    id: "vision",
    title: "Future Vision",
    description: "Envision the impact you want to make",
    questions: [
      {
        id: "workEnvironment",
        text: "What type of work environment would you thrive in?",
        type: "single",
        options: [
          { id: "structured", text: "Structured with clear expectations" },
          { id: "flexible", text: "Flexible and adaptable" },
          { id: "collaborative", text: "Highly collaborative and team-based" },
          { id: "independent", text: "Independent with autonomy" },
          { id: "creative", text: "Creative and innovative" },
          { id: "mixed", text: "A mix of collaboration and independent work" }
        ]
      },
      {
        id: "impact",
        text: "What kind of impact would you like to make in the world?",
        type: "single",
        options: [
          { id: "individual", text: "Helping individuals one-on-one" },
          { id: "community", text: "Strengthening communities" },
          { id: "innovation", text: "Creating innovations that improve life" },
          { id: "knowledge", text: "Advancing knowledge and understanding" },
          { id: "expression", text: "Adding beauty and meaning through creative expression" },
          { id: "systems", text: "Building better systems and infrastructure" }
        ]
      },
      {
        id: "lifestyle",
        text: "What aspects of lifestyle are most important to you in your future?",
        type: "multiple",
        options: [
          { id: "balance", text: "Work-life balance" },
          { id: "location", text: "Geographic location/flexibility" },
          { id: "financial", text: "Financial stability" },
          { id: "growth", text: "Continuous learning and growth" },
          { id: "stability", text: "Job stability and security" },
          { id: "advancement", text: "Advancement and increasing responsibility" },
          { id: "meaning", text: "Meaningful, purpose-driven work" },
          { id: "autonomy", text: "Independence and autonomy" }
        ]
      }
    ]
  }
];

export default function PathfinderPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [currentStep, setCurrentStep] = useState(0);
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resultsData, setResultsData] = useState<any>(null);
  
  // Check if user already has pathfinder results
  const { data: existingResults, isLoading } = useQuery({
    queryKey: ['/api/pathfinder/results'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/pathfinder/results');
      return res.json();
    }
  });
  
  // Analyze results mutation
  const analyzeMutation = useMutation({
    mutationFn: async (quizAnswers: Record<string, any>) => {
      const res = await apiRequest('POST', '/api/pathfinder/analyze', { answers: quizAnswers });
      return res.json();
    },
    onSuccess: (data) => {
      setResultsData(data);
      setIsSubmitting(false);
      queryClient.invalidateQueries({ queryKey: ['/api/user/progress'] });
      toast({
        title: "Analysis complete",
        description: "Your personalized pathfinder results are ready!",
      });
    },
    onError: (error) => {
      setIsSubmitting(false);
      toast({
        title: "Analysis failed",
        description: "Something went wrong analyzing your answers. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleAnswerChange = (questionId: string, answer: any) => {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: answer,
    }));
  };
  
  const handleNext = () => {
    // Check if all questions in current step are answered
    const currentQuestions = quizSteps[currentStep].questions;
    const allAnswered = currentQuestions.every(q => answers[q.id] !== undefined);
    
    if (!allAnswered) {
      toast({
        title: "Please answer all questions",
        description: "Complete all questions before proceeding",
        variant: "destructive",
      });
      return;
    }
    
    if (currentStep < quizSteps.length - 1) {
      setCurrentStep(currentStep + 1);
      window.scrollTo(0, 0);
    } else {
      // Final step - submit answers
      setIsSubmitting(true);
      analyzeMutation.mutate(answers);
    }
  };
  
  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
      window.scrollTo(0, 0);
    }
  };

  // Render results if they exist
  if (!isLoading && (existingResults?.results || resultsData)) {
    const results = resultsData || existingResults?.results;
    const insight = resultsData?.insight || "Your results show a unique blend of strengths and interests that could lead you down several fulfilling paths.";
    
    return (
      <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
        <Sidebar />
        
        <main className="flex-1 overflow-auto lg:pt-0 pt-16">
          <MobileNav />
          
          <div className="p-6 lg:p-8">
            <div className="mb-8">
              <h2 className="text-3xl font-serif font-semibold mb-2">
                Your Pathfinder Results
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Discover insights about your strengths, interests, and potential paths
              </p>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-6">
              <div className="lg:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
                      Your Personalized Insight
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="bg-primary-50 dark:bg-primary-900/20 p-6 rounded-lg border border-primary-100 dark:border-primary-900/50 mb-6">
                      <p className="italic text-gray-700 dark:text-gray-300 font-serif">
                        "{insight}"
                      </p>
                    </div>
                    
                    <h3 className="text-lg font-medium mb-4">Development Areas</h3>
                    <div className="space-y-6 mb-8">
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Self-Awareness</span>
                          <span className="text-sm font-medium">
                            {results.strengthsData.selfAwareness}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                          <div 
                            className="h-2 rounded-full bg-primary-500" 
                            style={{ width: `${results.strengthsData.selfAwareness}%` }}
                          ></div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Direction Clarity</span>
                          <span className="text-sm font-medium">
                            {results.strengthsData.directionClarity}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                          <div 
                            className="h-2 rounded-full bg-secondary-500" 
                            style={{ width: `${results.strengthsData.directionClarity}%` }}
                          ></div>
                        </div>
                      </div>
                      
                      <div>
                        <div className="flex justify-between mb-1">
                          <span className="text-sm font-medium">Emotional Intelligence</span>
                          <span className="text-sm font-medium">
                            {results.strengthsData.emotionalIntelligence}%
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-gray-200 dark:bg-gray-700">
                          <div 
                            className="h-2 rounded-full bg-indigo-500" 
                            style={{ width: `${results.strengthsData.emotionalIntelligence}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                    
                    <h3 className="text-lg font-medium mb-4">Suggested Paths</h3>
                    <div className="flex flex-wrap gap-2 mb-8">
                      {results.suggestedPaths.map((path: string, index: number) => (
                        <div 
                          key={index}
                          className="py-2 px-4 rounded-full bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
                        >
                          {path}
                        </div>
                      ))}
                    </div>
                    
                    <h3 className="text-lg font-medium mb-4">Next Steps</h3>
                    <div className="space-y-4">
                      <div className="flex items-start">
                        <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                          <Map className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <h4 className="font-medium">Explore Your Journey</h4>
                          <p className="text-gray-600 dark:text-gray-400 mt-1">View your progress and growth path</p>
                          <Link href="/journey">
                            <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                              Journey Overview <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                      
                      <div className="flex items-start">
                        <div className="bg-primary-100 dark:bg-primary-900/30 p-2 rounded-full mr-4">
                          <Target className="h-5 w-5 text-primary-600 dark:text-primary-400" />
                        </div>
                        <div>
                          <h4 className="font-medium">Complete Daily Quests</h4>
                          <p className="text-gray-600 dark:text-gray-400 mt-1">Take action on your path with guided challenges</p>
                          <Link href="/quests">
                            <Button variant="link" className="p-0 h-auto mt-1 font-medium">
                              View Quests <ChevronRight className="ml-1 h-4 w-4" />
                            </Button>
                          </Link>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Overall Progress</CardTitle>
                  </CardHeader>
                  <CardContent className="flex flex-col items-center">
                    <ProgressCircle 
                      percentage={results.strengthsData.overallProgress} 
                      size={200} 
                      strokeWidth={15}
                    />
                    
                    <div className="mt-8 text-center">
                      <p className="text-lg font-medium mb-2">You're on the right track!</p>
                      <p className="text-gray-600 dark:text-gray-400 mb-6">
                        Your results show good progress in your self-discovery journey. Continue exploring and learning!
                      </p>
                      
                      <Link href="/mentor">
                        <Button className="w-full">
                          Discuss Results with AI Mentor
                        </Button>
                      </Link>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        </main>
      </div>
    );
  }

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-serif font-semibold mb-2">
              Pathfinder Quiz
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Discover your strengths, passions, and potential paths
            </p>
          </div>
          
          {isLoading ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <Card>
              <CardHeader className="relative">
                <div className="mb-2">
                  <div className="w-full bg-gray-200 rounded-full h-2 mb-2 dark:bg-gray-700">
                    <div 
                      className="bg-gradient-to-r from-primary-500 to-secondary-500 h-2 rounded-full"
                      style={{ width: `${((currentStep + 1) / quizSteps.length) * 100}%` }}
                    ></div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>Step {currentStep + 1} of {quizSteps.length}</span>
                    <span>{Math.round(((currentStep + 1) / quizSteps.length) * 100)}% Complete</span>
                  </div>
                </div>
                
                <CardTitle>{quizSteps[currentStep].title}</CardTitle>
                <p className="text-gray-600 dark:text-gray-400 mt-1">
                  {quizSteps[currentStep].description}
                </p>
              </CardHeader>
              
              <CardContent>
                <QuizInterface 
                  questions={quizSteps[currentStep].questions}
                  answers={answers}
                  onAnswerChange={handleAnswerChange}
                />
                
                <div className="flex justify-between mt-8">
                  <Button 
                    variant="outline"
                    onClick={handlePrevious}
                    disabled={currentStep === 0}
                  >
                    Previous
                  </Button>
                  
                  <Button 
                    onClick={handleNext}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Analyzing...
                      </>
                    ) : currentStep === quizSteps.length - 1 ? (
                      "Submit & Analyze"
                    ) : (
                      "Next"
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </main>
    </div>
  );
}
