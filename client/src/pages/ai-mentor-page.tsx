import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import ChatInterface from "@/components/ai-chat/chat-interface";
import MentorHeader from "@/components/ai-chat/mentor-header";
import FileUpload from "@/components/ai-chat/file-upload";
import { 
  getConversationHistory, 
  getAIMentorResponse, 
  clearConversationHistory,
  ConversationMessage,
  MentorMode,
  ChatOptions
} from "@/lib/openai";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { useToast } from "@/hooks/use-toast";

export default function AiMentorPage() {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const { toast } = useToast();
  const [newMessage, setNewMessage] = useState("");
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [mentorMode, setMentorMode] = useState<MentorMode>("balanced");
  const [isUploading, setIsUploading] = useState(false);

  // Fetch conversation history
  const { data: conversationData, isLoading, isError, error } = useQuery({
    queryKey: ['/api/mentor/conversation'],
    queryFn: getConversationHistory,
    enabled: !!user, // Only run query if user is authenticated
    retry: false,
    refetchOnWindowFocus: false,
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

  // Clear conversation history mutation
  const clearHistoryMutation = useMutation({
    mutationFn: clearConversationHistory,
    onSuccess: () => {
      // Add initial AI greeting
      const initialMessage = {
        role: 'assistant',
        content: "Hello! I'm Aletheia, your AI mentor and guide. I'm here to help you on your journey of self-discovery and purpose. What would you like to explore today?"
      };
      queryClient.setQueryData(['/api/mentor/conversation'], [initialMessage]);
      
      toast({
        title: "Conversation cleared",
        description: "Your conversation history has been cleared.",
      });
    },
    onError: () => {
      toast({
        title: "Error clearing conversation",
        description: "Could not clear your conversation history. Please try again later.",
        variant: "destructive",
      });
    }
  });

  // Handle file selection
  const handleFileSelect = (file: File) => {
    setSelectedFile(file);
  };
  
  // Handle file removal
  const handleClearFile = () => {
    setSelectedFile(null);
  };

  // Send message mutation
  const sendMessageMutation = useMutation({
    mutationFn: async (message: string) => {
      setIsUploading(true);
      const options: ChatOptions = {
        mentorMode,
        imageFile: selectedFile
      };
      return await getAIMentorResponse(message, options);
    },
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
      setIsUploading(false);
      
      // Clear file after sending
      if (selectedFile) {
        setSelectedFile(null);
      }
    },
    onError: (error, message, context) => {
      // Revert to previous messages on error
      if (context?.previousMessages) {
        queryClient.setQueryData(['/api/mentor/conversation'], context.previousMessages);
      }
      setIsTyping(false);
      setIsUploading(false);
      
      toast({
        title: "Message failed to send",
        description: "Could not get a response from the AI mentor. Please try again.",
        variant: "destructive",
      });
    }
  });

  const handleSendMessage = () => {
    if (newMessage.trim() === '' && !selectedFile) return;
    sendMessageMutation.mutate(newMessage || "What do you see in this image?");
    setNewMessage('');
  };

  // Handle mentor mode change
  const handleChangeMentorMode = (mode: MentorMode) => {
    setMentorMode(mode);
    toast({
      title: "Mentor mode changed",
      description: `Your AI mentor is now in ${mode} mode.`,
    });
  };

  // Handle clearing conversation history
  const handleClearHistory = () => {
    clearHistoryMutation.mutate();
  };

  // Create empty conversation with system intro if none exists
  useEffect(() => {
    if (!isLoading) {
      // Ensure conversationData is always an array
      let currentData = conversationData;
      
      // If conversationData is null, undefined, or not an array, initialize it as an empty array
      if (!currentData || !Array.isArray(currentData) || currentData.length === 0) {
        // Add initial AI greeting
        const initialMessage = {
          role: 'assistant',
          content: "Hello! I'm Aletheia, your AI mentor and guide. I'm here to help you on your journey of self-discovery and purpose. What would you like to explore today?"
        };
        queryClient.setQueryData(['/api/mentor/conversation'], [initialMessage]);
      }
    }
  }, [isLoading, conversationData, queryClient]);

  // Enhanced chat components 
  const renderEnhancedChatInterface = () => {
    if (isLoading) {
      return (
        <div className="flex justify-center my-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      );
    }
    
    return (
      <div className="rounded-xl overflow-hidden shadow-sm bg-white dark:bg-gray-800">
        <MentorHeader 
          title="Aletheia AI Mentor"
          description="Your guide to self-discovery and personal growth"
          onClearHistory={handleClearHistory}
          onChangeMentorMode={handleChangeMentorMode}
          currentMode={mentorMode}
        />
        
        <ChatInterface 
          messages={conversationData || []}
          newMessage={newMessage}
          setNewMessage={setNewMessage}
          handleSendMessage={handleSendMessage}
          isTyping={isTyping}
        />
        
        <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-700 flex items-center">
          <FileUpload 
            onFileSelect={handleFileSelect}
            selectedFile={selectedFile}
            onClearFile={handleClearFile}
            isUploading={isUploading}
            allowedTypes={['image/jpeg', 'image/png', 'image/gif', 'image/webp']}
          />
          <span className="text-xs text-gray-500 ml-3">
            {selectedFile ? "Image attached" : "Attach an image for visual analysis"}
          </span>
        </div>
      </div>
    );
  };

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
          
          {renderEnhancedChatInterface()}
        </div>
      </main>
    </div>
  );
}
