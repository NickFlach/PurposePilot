import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import ChatInterface from "@/components/ai-chat/chat-interface";
import { getConversationHistory, getAIMentorResponse, ConversationMessage } from "@/lib/openai";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function AiMentorPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);

  // Fetch conversation history
  const { data: conversationData, isLoading, isError, error } = useQuery({
    queryKey: ['/api/mentor/conversation'],
    queryFn: getConversationHistory,
    enabled: !!user, // Only run query if user is authenticated
  });

  // Show error toast if conversation fetch fails
  useEffect(() => {
    if (isError && error) {
      toast({
        title: "Error loading conversation",
        description: "Could not retrieve your conversation history. Please try again later.",
        variant: "destructive",
      });
    }
  }, [isError, error, toast]);

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: getAIMentorResponse,
    onMutate: async (message) => {
      // Add user message to UI immediately
      const previousMessages = queryClient.getQueryData<ConversationMessage[]>(['/api/mentor/conversation']) || [];
      
      const updatedMessages = [
        ...previousMessages,
        { role: 'user', content: message }
      ];
      
      queryClient.setQueryData(['/api/mentor/conversation'], updatedMessages);
      
      // Start typing effect
      setIsTyping(true);
      
      return { previousMessages };
    },
    onSuccess: (response, message) => {
      // Add AI response to conversation
      const currentMessages = queryClient.getQueryData<ConversationMessage[]>(['/api/mentor/conversation']) || [];
      
      const updatedMessages = [
        ...currentMessages,
        { role: 'assistant', content: response }
      ];
      
      queryClient.setQueryData(['/api/mentor/conversation'], updatedMessages);
      setIsTyping(false);
    },
    onError: (error, message, context) => {
      // Revert to previous messages on error
      if (context?.previousMessages) {
        queryClient.setQueryData(['/api/mentor/conversation'], context.previousMessages);
      }
      setIsTyping(false);
      
      toast({
        title: "Message failed to send",
        description: "Could not get a response from the AI mentor. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSendMessage = () => {
    if (newMessage.trim() === '') return;
    sendMessageMutation.mutate(newMessage);
    setNewMessage('');
  };

  // Create empty conversation with system intro if none exists
  useEffect(() => {
    if (!isLoading && (!conversationData || conversationData.length === 0)) {
      // Add initial AI greeting
      const initialMessage = {
        role: 'assistant',
        content: "Hello! I'm Aletheia, your AI mentor and guide. I'm here to help you on your journey of self-discovery and purpose. What would you like to explore today?"
      };
      queryClient.setQueryData(['/api/mentor/conversation'], [initialMessage]);
    }
  }, [isLoading, conversationData, queryClient]);

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="mb-8">
            <h2 className="text-3xl font-serif font-semibold mb-2">
              Your AI Mentor & Muse
            </h2>
            <p className="text-gray-600 dark:text-gray-400">
              Ask questions, seek guidance, or just share what's on your mind
            </p>
          </div>
          
          {isLoading ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <ChatInterface 
              messages={conversationData || []}
              newMessage={newMessage}
              setNewMessage={setNewMessage}
              handleSendMessage={handleSendMessage}
              isTyping={isTyping}
            />
          )}
        </div>
      </main>
    </div>
  );
}
