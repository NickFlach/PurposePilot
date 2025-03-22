import { useAuth } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Sidebar from "@/components/layout/sidebar";
import AgentChat from "@/components/agent/agent-chat";
import { Loader2, Brain, Target, BookOpen, Lightbulb, Globe, CalendarDays } from "lucide-react";
import { 
  fetchGoals, 
  fetchResources, 
  fetchReflectionPrompts, 
  fetchExercises, 
  fetchInsights,
  completeGoal,
  completeResource,
  completeExercise,
  fetchExternalResources,
  fetchEvents,
  completeExternalResource,
  updateEventStatus
} from "@/lib/agent";
import { useQuery } from "@tanstack/react-query";
import { queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AgentPage() {
  const { user } = useAuth();

  const { 
    data: goals, 
    isLoading: isLoadingGoals 
  } = useQuery({
    queryKey: ['/api/agent/goals'],
    queryFn: fetchGoals
  });

  const { 
    data: resources, 
    isLoading: isLoadingResources 
  } = useQuery({
    queryKey: ['/api/agent/resources'],
    queryFn: fetchResources
  });

  const { 
    data: reflections, 
    isLoading: isLoadingReflections 
  } = useQuery({
    queryKey: ['/api/agent/reflections'],
    queryFn: fetchReflectionPrompts
  });

  const { 
    data: exercises, 
    isLoading: isLoadingExercises 
  } = useQuery({
    queryKey: ['/api/agent/exercises'],
    queryFn: fetchExercises
  });

  const { 
    data: insights, 
    isLoading: isLoadingInsights 
  } = useQuery({
    queryKey: ['/api/agent/insights'],
    queryFn: fetchInsights
  });
  
  const { 
    data: externalResources, 
    isLoading: isLoadingExternalResources 
  } = useQuery({
    queryKey: ['/api/agent/external-resources'],
    queryFn: fetchExternalResources
  });
  
  const { 
    data: events, 
    isLoading: isLoadingEvents 
  } = useQuery({
    queryKey: ['/api/agent/events'],
    queryFn: fetchEvents
  });
  
  const { toast } = useToast();

  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <div className="flex flex-col flex-1 overflow-hidden">
        <main className="flex-1 overflow-y-auto p-6">
          <div className="space-y-6">
            <div className="flex justify-between items-center">
              <div>
                <h1 className="text-3xl font-bold tracking-tight">Aletheia Agent</h1>
                <p className="text-muted-foreground">AI-powered guidance for your personal growth journey</p>
              </div>
            </div>

            <Tabs defaultValue="chat" className="w-full">
              <TabsList className="mb-4">
                <TabsTrigger value="chat">Chat</TabsTrigger>
                <TabsTrigger value="goals">Goals</TabsTrigger>
                <TabsTrigger value="resources">Resources</TabsTrigger>
                <TabsTrigger value="reflections">Reflections</TabsTrigger>
                <TabsTrigger value="exercises">Exercises</TabsTrigger>
                <TabsTrigger value="insights">Insights</TabsTrigger>
                <TabsTrigger value="externalResources">External Resources</TabsTrigger>
                <TabsTrigger value="events">Events</TabsTrigger>
              </TabsList>
              
              <TabsContent value="chat" className="space-y-4">
                <AgentChat />
              </TabsContent>
              
              <TabsContent value="goals" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Target className="h-5 w-5" />
                      Growth Goals
                    </CardTitle>
                    <CardDescription>
                      Personal development goals suggested by your AI assistant
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingGoals ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : goals && goals.length > 0 ? (
                      <ul className="space-y-4">
                        {goals.map((goal, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium">{goal.goal}</p>
                                <p className="text-sm text-muted-foreground">Category: {goal.category}</p>
                                {goal.deadline && <p className="text-sm">Deadline: {goal.deadline}</p>}
                              </div>
                              <Button 
                                variant={goal.completed ? "outline" : "default"} 
                                size="sm"
                                disabled={goal.completed}
                                onClick={() => {
                                  if (!goal.completed) {
                                    completeGoal(goal.category, goal.goal)
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/agent/goals'] });
                                        toast({
                                          title: "Goal completed",
                                          description: "Congratulations on completing your goal!",
                                        });
                                      })
                                      .catch(error => {
                                        toast({
                                          title: "Error",
                                          description: "Failed to mark goal as complete.",
                                          variant: "destructive",
                                        });
                                      });
                                  }
                                }}
                              >
                                {goal.completed ? "Completed" : "Mark Complete"}
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No goals yet. Chat with the agent to set growth goals.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="resources" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <BookOpen className="h-5 w-5" />
                      Recommended Resources
                    </CardTitle>
                    <CardDescription>
                      Curated materials to support your growth journey
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingResources ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : resources && resources.length > 0 ? (
                      <ul className="space-y-4">
                        {resources.map((resource, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <div className="flex justify-between items-start">
                              <div>
                                <p className="font-medium">{resource.focus}</p>
                                <p className="text-sm text-muted-foreground">Category: {resource.category}</p>
                                <p className="text-sm text-muted-foreground">Difficulty: {resource.difficulty}</p>
                                <p className="text-sm text-muted-foreground">Time commitment: {resource.timeCommitment}</p>
                              </div>
                              <Button 
                                variant={resource.completed ? "outline" : "default"} 
                                size="sm"
                                disabled={resource.completed}
                                onClick={() => {
                                  if (!resource.completed) {
                                    completeResource(resource.category, resource.focus)
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/agent/resources'] });
                                        toast({
                                          title: "Resource completed",
                                          description: "Great job completing this resource!",
                                        });
                                      })
                                      .catch(error => {
                                        toast({
                                          title: "Error",
                                          description: "Failed to mark resource as complete.",
                                          variant: "destructive",
                                        });
                                      });
                                  }
                                }}
                              >
                                {resource.completed ? "Completed" : "Mark Complete"}
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No resources yet. Chat with the agent to get personalized recommendations.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="reflections" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Brain className="h-5 w-5" />
                      Reflection Prompts
                    </CardTitle>
                    <CardDescription>
                      Thought-provoking questions to deepen your personal development
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingReflections ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : reflections && reflections.length > 0 ? (
                      <ul className="space-y-6">
                        {reflections.map((reflection, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <h3 className="font-medium text-lg mb-2">{reflection.theme}</h3>
                            <p className="text-sm text-muted-foreground mb-3">{reflection.context || "Take some time to reflect on these questions:"}</p>
                            <ul className="list-disc pl-5 space-y-2">
                              {reflection.questions.map((question, qIndex) => (
                                <li key={qIndex} className="text-sm">{question}</li>
                              ))}
                            </ul>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No reflection prompts yet. Chat with the agent to generate personalized prompts.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="exercises" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5" />
                      Growth Exercises
                    </CardTitle>
                    <CardDescription>
                      Practical activities to develop your skills and mindset
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingExercises ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : exercises && exercises.length > 0 ? (
                      <ul className="space-y-4">
                        {exercises.map((exercise, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <div className="flex justify-between items-start">
                              <div className="space-y-2">
                                <p className="font-medium">{exercise.type}</p>
                                <p className="text-sm">{exercise.instructions}</p>
                                <p className="text-sm text-muted-foreground">Duration: {exercise.duration}</p>
                                <p className="text-sm text-muted-foreground">Expected outcome: {exercise.expectedOutcome}</p>
                              </div>
                              <Button 
                                variant={exercise.completed ? "outline" : "default"} 
                                size="sm"
                                disabled={exercise.completed}
                                onClick={() => {
                                  if (!exercise.completed) {
                                    completeExercise(exercise.type, exercise.instructions)
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/agent/exercises'] });
                                        toast({
                                          title: "Exercise completed",
                                          description: "Great progress on your personal growth journey!",
                                        });
                                      })
                                      .catch(error => {
                                        toast({
                                          title: "Error",
                                          description: "Failed to mark exercise as complete.",
                                          variant: "destructive",
                                        });
                                      });
                                  }
                                }}
                              >
                                {exercise.completed ? "Completed" : "Mark Complete"}
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No exercises yet. Chat with the agent to get personalized growth exercises.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="insights" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Lightbulb className="h-5 w-5" />
                      Personal Insights
                    </CardTitle>
                    <CardDescription>
                      Meaningful realizations from your conversations
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingInsights ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : insights && insights.length > 0 ? (
                      <ul className="space-y-3">
                        {insights.map((insight, index) => (
                          <li key={index} className="border rounded-md p-3">
                            <p className="text-sm">{insight}</p>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No insights yet. As you chat with the agent, it will extract meaningful insights from your conversations.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="externalResources" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Globe className="h-5 w-5" />
                      External Learning Resources
                    </CardTitle>
                    <CardDescription>
                      Curated learning opportunities from around the web
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingExternalResources ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : externalResources && externalResources.length > 0 ? (
                      <ul className="space-y-4">
                        {externalResources.map((resource, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <div className="flex justify-between items-start">
                              <div className="space-y-2 flex-1 mr-4">
                                <h3 className="font-medium text-lg">{resource.title}</h3>
                                <p className="text-sm">{resource.description}</p>
                                <div className="flex flex-wrap gap-2 text-xs">
                                  <span className="px-2 py-1 bg-primary/10 rounded-full">{resource.type}</span>
                                  <span className="px-2 py-1 bg-primary/10 rounded-full">{resource.provider}</span>
                                  <span className="px-2 py-1 bg-primary/10 rounded-full">{resource.format}</span>
                                  <span className="px-2 py-1 bg-primary/10 rounded-full">{resource.difficulty}</span>
                                  <span className="px-2 py-1 bg-primary/10 rounded-full">{resource.expectedTimeMinutes} min</span>
                                </div>
                                {resource.url && (
                                  <a 
                                    href={resource.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center text-sm text-primary hover:underline mt-2"
                                  >
                                    Visit Resource <BookOpen className="ml-1 h-4 w-4" />
                                  </a>
                                )}
                              </div>
                              <Button 
                                variant={resource.completed ? "outline" : "default"} 
                                size="sm"
                                disabled={resource.completed}
                                onClick={() => {
                                  if (!resource.completed) {
                                    completeExternalResource(resource.id || 0)
                                      .then(() => {
                                        queryClient.invalidateQueries({ queryKey: ['/api/agent/external-resources'] });
                                        toast({
                                          title: "Resource completed",
                                          description: "Great job completing this external resource!",
                                        });
                                      })
                                      .catch(error => {
                                        toast({
                                          title: "Error",
                                          description: "Failed to mark resource as complete.",
                                          variant: "destructive",
                                        });
                                      });
                                  }
                                }}
                              >
                                {resource.completed ? "Completed" : "Mark Complete"}
                              </Button>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No external resources yet. Chat with the agent to discover learning resources tailored to your interests and goals.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
              
              <TabsContent value="events" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <CalendarDays className="h-5 w-5" />
                      Events & Meetups
                    </CardTitle>
                    <CardDescription>
                      Opportunities to learn, network, and grow in-person or online
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingEvents ? (
                      <div className="flex items-center justify-center p-8">
                        <Loader2 className="h-8 w-8 animate-spin text-primary" />
                      </div>
                    ) : events && events.length > 0 ? (
                      <ul className="space-y-4">
                        {events.map((event, index) => (
                          <li key={index} className="border rounded-md p-4">
                            <div className="flex justify-between items-start">
                              <div className="space-y-2 flex-1 mr-4">
                                <h3 className="font-medium text-lg">{event.title}</h3>
                                <p className="text-sm">{event.description}</p>
                                <div className="grid grid-cols-2 gap-2 text-sm">
                                  <p className="text-muted-foreground">Type: <span className="text-foreground">{event.type}</span></p>
                                  <p className="text-muted-foreground">Organizer: <span className="text-foreground">{event.organizer}</span></p>
                                  <p className="text-muted-foreground">Date: <span className="text-foreground">{new Date(event.startDate).toLocaleDateString()}</span></p>
                                  <p className="text-muted-foreground">Location: <span className="text-foreground">{event.location}</span></p>
                                  <p className="text-muted-foreground">Cost: <span className="text-foreground">{event.cost}</span></p>
                                  <p className="text-muted-foreground">Status: <span className="text-foreground">{event.registrationStatus}</span></p>
                                </div>
                                {event.url && (
                                  <a 
                                    href={event.url} 
                                    target="_blank" 
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center text-sm text-primary hover:underline mt-2"
                                  >
                                    Event Details <CalendarDays className="ml-1 h-4 w-4" />
                                  </a>
                                )}
                              </div>
                              <div className="flex flex-col gap-2">
                                <Button 
                                  variant={event.registrationStatus !== "recommended" ? "outline" : "default"}
                                  size="sm"
                                  disabled={event.registrationStatus !== "recommended"}
                                  onClick={() => {
                                    if (event.registrationStatus === "recommended") {
                                      updateEventStatus(event.id || 0, "registered")
                                        .then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['/api/agent/events'] });
                                          toast({
                                            title: "Registration updated",
                                            description: "You've registered for this event!",
                                          });
                                        })
                                        .catch(error => {
                                          toast({
                                            title: "Error",
                                            description: "Failed to update registration status.",
                                            variant: "destructive",
                                          });
                                        });
                                    }
                                  }}
                                >
                                  {event.registrationStatus === "recommended" ? "Register" : "Registered"}
                                </Button>
                                
                                {event.registrationStatus === "registered" && (
                                  <Button 
                                    variant="outline" 
                                    size="sm"
                                    onClick={() => {
                                      updateEventStatus(event.id || 0, "attending")
                                        .then(() => {
                                          queryClient.invalidateQueries({ queryKey: ['/api/agent/events'] });
                                          toast({
                                            title: "Attendance confirmed",
                                            description: "You've confirmed your attendance for this event!",
                                          });
                                        })
                                        .catch(error => {
                                          toast({
                                            title: "Error",
                                            description: "Failed to update attendance status.",
                                            variant: "destructive",
                                          });
                                        });
                                    }}
                                  >
                                    {event.registrationStatus === "attending" ? "Attending" : "Confirm Attendance"}
                                  </Button>
                                )}
                              </div>
                            </div>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">
                        <p>No event recommendations yet. Chat with the agent to discover relevant meetups, workshops, and conferences.</p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </TabsContent>
            </Tabs>
          </div>
        </main>
      </div>
    </div>
  );
}