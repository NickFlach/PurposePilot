import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { getJournalPrompts } from "@/lib/openai";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import JournalEditor from "@/components/journal/journal-editor";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { 
  Tabs, 
  TabsContent, 
  TabsList, 
  TabsTrigger 
} from "@/components/ui/tabs";
import { Loader2, Plus, Lightbulb } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";

export default function JournalPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedEntry, setSelectedEntry] = useState<number | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  
  // Fetch journal entries
  const { data: entriesData, isLoading: isLoadingEntries } = useQuery({
    queryKey: ['/api/journal'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/journal');
      return res.json();
    }
  });
  
  // Fetch journal prompts
  const { data: promptsData, isLoading: isLoadingPrompts } = useQuery({
    queryKey: ['/api/journal/prompts'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/journal/prompts');
      return res.json();
    }
  });
  
  // Create journal entry mutation
  const createEntryMutation = useMutation({
    mutationFn: async (entryData: { title: string; content: string; prompt?: string }) => {
      const res = await apiRequest('POST', '/api/journal', entryData);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/journal'] });
      setIsCreating(false);
      toast({
        title: "Journal entry saved",
        description: "Your thoughts have been captured successfully",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to save entry",
        description: "Please try again",
        variant: "destructive",
      });
    }
  });
  
  // Update journal entry mutation
  const updateEntryMutation = useMutation({
    mutationFn: async ({ id, title, content }: { id: number; title: string; content: string }) => {
      const res = await apiRequest('PUT', `/api/journal/${id}`, { title, content });
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/journal'] });
      toast({
        title: "Journal entry updated",
        description: "Your changes have been saved",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to update entry",
        description: "Please try again",
        variant: "destructive",
      });
    }
  });

  const handleCreateFromPrompt = (prompt: string) => {
    setIsCreating(true);
    setSelectedEntry(null);
  };
  
  const handleSelectEntry = (entryId: number) => {
    setSelectedEntry(entryId);
    setIsCreating(false);
  };
  
  const handleNewEntry = () => {
    setIsCreating(true);
    setSelectedEntry(null);
  };
  
  const handleSaveEntry = (title: string, content: string, prompt?: string) => {
    if (selectedEntry) {
      updateEntryMutation.mutate({ id: selectedEntry, title, content });
    } else {
      createEntryMutation.mutate({ title, content, prompt });
    }
  };

  // Get selected entry
  const selectedEntryData = selectedEntry 
    ? entriesData?.entries?.find((entry: any) => entry.id === selectedEntry) 
    : null;

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h2 className="text-3xl font-serif font-semibold mb-2">
                Journal
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Reflect on your journey and capture your thoughts
              </p>
            </div>
            
            <Button 
              onClick={handleNewEntry}
              className="mt-4 sm:mt-0"
            >
              <Plus className="mr-2 h-4 w-4" />
              New Entry
            </Button>
          </div>
          
          {isLoadingEntries ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Journal entries list */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Entries</CardTitle>
                    <CardDescription>
                      {entriesData?.entries?.length || 0} total entries
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="max-h-[60vh] overflow-y-auto pr-2">
                    {entriesData?.entries?.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-gray-500 dark:text-gray-400 mb-4">
                          You haven't created any journal entries yet
                        </p>
                        <Button onClick={handleNewEntry}>
                          Create Your First Entry
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {entriesData?.entries?.map((entry: any) => (
                          <div 
                            key={entry.id}
                            className={`
                              p-4 rounded-lg cursor-pointer transition-colors
                              ${selectedEntry === entry.id 
                                ? 'bg-primary-100 dark:bg-primary-900/30' 
                                : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700'
                              }
                            `}
                            onClick={() => handleSelectEntry(entry.id)}
                          >
                            <h3 className="font-medium mb-1 line-clamp-1">{entry.title}</h3>
                            <p className="text-sm text-gray-500 dark:text-gray-400 mb-2 line-clamp-2">
                              {entry.content.replace(/<[^>]*>/g, '')}
                            </p>
                            <p className="text-xs text-gray-400 dark:text-gray-500">
                              {format(new Date(entry.createdAt), 'MMM d, yyyy • h:mm a')}
                            </p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                {/* Prompts section */}
                <Card className="mt-6">
                  <CardHeader>
                    <CardTitle className="flex items-center">
                      <Lightbulb className="h-5 w-5 mr-2 text-amber-500" />
                      Prompts
                    </CardTitle>
                    <CardDescription>
                      Need inspiration for your journal entry?
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    {isLoadingPrompts ? (
                      <div className="flex justify-center py-4">
                        <Loader2 className="h-5 w-5 animate-spin text-primary" />
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {promptsData?.prompts?.map((prompt: string, index: number) => (
                          <div 
                            key={index}
                            className="p-3 rounded-lg bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/50 cursor-pointer hover:bg-primary-100 dark:hover:bg-primary-900/30 transition-colors"
                            onClick={() => handleCreateFromPrompt(prompt)}
                          >
                            <p className="text-sm">{prompt}</p>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              {/* Journal editor */}
              <div className="lg:col-span-2">
                <JournalEditor 
                  entry={selectedEntryData}
                  isCreating={isCreating}
                  onSave={handleSaveEntry}
                  isPending={createEntryMutation.isPending || updateEntryMutation.isPending}
                />
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
