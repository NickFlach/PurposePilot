import { useState } from "react";
import { Link } from "wouter";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Loader2, ArrowRight } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";

export default function AiMentorPreview() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  
  // Fetch conversation history
  const { data: conversationData, isLoading } = useQuery({
    queryKey: ['/api/mentor/conversation'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/mentor/conversation');
      return res.json();
    }
  });
  
  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      const res = await apiRequest('POST', '/api/mentor/chat', { message });
      return res.json();
    },
    onMutate: async (message) => {
      // Add user message to UI immediately
      const previousMessages = queryClient.getQueryData<{ messages: any[] }>(['/api/mentor/conversation']);
      
      if (previousMessages?.messages) {
        const updatedMessages = [
          ...previousMessages.messages,
          { role: 'user', content: message }
        ];
        
        queryClient.setQueryData(['/api/mentor/conversation'], { messages: updatedMessages });
      }
      
      // Start typing effect
      setIsTyping(true);
      
      return { previousMessages };
    },
    onSuccess: (response, message) => {
      // Add AI response to conversation
      const currentData = queryClient.getQueryData<{ messages: any[] }>(['/api/mentor/conversation']);
      
      if (currentData?.messages) {
        const updatedMessages = [
          ...currentData.messages,
          { role: 'assistant', content: response.message }
        ];
        
        queryClient.setQueryData(['/api/mentor/conversation'], { messages: updatedMessages });
      }
      
      setIsTyping(false);
      setNewMessage("");
    },
    onError: (error, message, context) => {
      // Revert to previous messages on error
      if (context?.previousMessages) {
        queryClient.setQueryData(['/api/mentor/conversation'], context.previousMessages);
      }
      setIsTyping(false);
    }
  });

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (newMessage.trim() === '') return;
    sendMessageMutation.mutate(newMessage);
  };
  
  // Get the last 2-3 messages to display in preview
  const getPreviewMessages = () => {
    if (!conversationData?.messages || conversationData.messages.length === 0) {
      return [{ 
        role: 'assistant', 
        content: "Hello! I'm your AI Mentor and Muse. I'm here to help guide you on your journey of self-discovery and purpose. How can I assist you today?"
      }];
    }
    
    // Get the last 3 messages or all if less than 3
    const messages = conversationData.messages;
    const startIndex = Math.max(0, messages.length - 3);
    return messages.slice(startIndex);
  };
  
  const previewMessages = getPreviewMessages();

  return (
    <div className="mb-8">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-serif font-semibold">Your AI Mentor & Muse</h2>
        <Link href="/mentor">
          <a className="text-primary-600 hover:text-primary-700 text-sm font-medium dark:text-primary-400 dark:hover:text-primary-300">
            Open full chat <ArrowRight className="inline ml-1 h-4 w-4" />
          </a>
        </Link>
      </div>
      
      <div className="bg-white rounded-xl shadow-sm p-6 dark:bg-gray-800">
        {isLoading ? (
          <div className="flex justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : (
          <>
            {previewMessages.map((message, index) => (
              <div key={index} className="flex space-x-4 mb-4 items-start">
                {message.role === 'assistant' ? (
                  <>
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex-shrink-0 flex items-center justify-center text-white">
                      A
                    </div>
                    <div className="flex-1">
                      <p className="bg-primary-50 rounded-lg py-3 px-4 inline-block dark:bg-gray-700">
                        {message.content}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <Avatar className="w-10 h-10">
                      <AvatarImage src={user?.profileImageUrl || undefined} />
                      <AvatarFallback className="bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                        {user?.displayName?.charAt(0) || user?.username?.charAt(0) || "U"}
                      </AvatarFallback>
                    </Avatar>
                    <div className="flex-1">
                      <p className="bg-gray-100 rounded-lg py-3 px-4 inline-block dark:bg-gray-700">
                        {message.content}
                      </p>
                    </div>
                  </>
                )}
              </div>
            ))}
            
            {isTyping && (
              <div className="flex space-x-4 items-start">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex-shrink-0 flex items-center justify-center text-white">
                  A
                </div>
                <div className="flex-1">
                  <div className="bg-primary-50 rounded-lg py-3 px-4 inline-block dark:bg-gray-700">
                    <div className="flex space-x-1">
                      <div className="h-2 w-2 bg-primary-400 rounded-full animate-bounce"></div>
                      <div className="h-2 w-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                      <div className="h-2 w-2 bg-primary-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                    </div>
                  </div>
                </div>
              </div>
            )}
            
            <form onSubmit={handleSendMessage} className="mt-6 flex space-x-3">
              <Input 
                type="text" 
                placeholder="Continue your conversation..." 
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                className="w-full"
              />
              <Button 
                type="submit"
                disabled={sendMessageMutation.isPending || newMessage.trim() === ''}
              >
                {sendMessageMutation.isPending ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <ArrowRight className="h-4 w-4" />
                )}
              </Button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
