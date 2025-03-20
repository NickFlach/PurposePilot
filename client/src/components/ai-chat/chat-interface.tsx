import { useState, useEffect, useRef } from "react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Send, Loader2 } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import { ConversationMessage } from "@/lib/openai";

interface ChatInterfaceProps {
  messages: ConversationMessage[];
  newMessage: string;
  setNewMessage: (message: string) => void;
  handleSendMessage: () => void;
  isTyping: boolean;
}

export default function ChatInterface({
  messages,
  newMessage,
  setNewMessage,
  handleSendMessage,
  isTyping,
}: ChatInterfaceProps) {
  const { user } = useAuth();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto-scroll to bottom of messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

  // Submit form on Enter key
  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && newMessage.trim() !== "") {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // Render messages with styling based on role
  const renderMessages = () => {
    // Make sure messages is an array before calling map
    if (!messages || !Array.isArray(messages)) {
      return null;
    }
    
    return messages.map((message, index) => (
      <div
        key={index}
        className={`flex mb-4 items-start ${
          message.role === "user" ? "justify-end" : "justify-start"
        }`}
      >
        {message.role === "assistant" && (
          <div className="mr-3">
            <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex-shrink-0 flex items-center justify-center text-white">
              A
            </div>
          </div>
        )}

        <div
          className={`max-w-[80%] md:max-w-[70%] rounded-lg py-3 px-4 ${
            message.role === "user"
              ? "bg-primary-100 text-primary-900 dark:bg-primary-900 dark:text-primary-100"
              : "bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-100"
          }`}
        >
          <p className="whitespace-pre-wrap">{message.content}</p>
        </div>

        {message.role === "user" && (
          <div className="ml-3">
            <Avatar>
              <AvatarImage src={user?.profileImageUrl || undefined} />
              <AvatarFallback className="bg-gray-200 text-gray-700 dark:bg-gray-700 dark:text-gray-300">
                {user?.displayName?.charAt(0) || user?.username?.charAt(0) || "U"}
              </AvatarFallback>
            </Avatar>
          </div>
        )}
      </div>
    ));
  };

  return (
    <div className="flex flex-col h-[70vh] bg-white rounded-xl shadow-sm dark:bg-gray-800 overflow-hidden">
      {/* Chat messages area */}
      <div className="flex-1 p-6 overflow-y-auto">
        {renderMessages()}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex mb-4 items-start">
            <div className="mr-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex-shrink-0 flex items-center justify-center text-white">
                A
              </div>
            </div>
            <div className="bg-gray-100 rounded-lg py-3 px-4 dark:bg-gray-800">
              <div className="flex space-x-2">
                <div className="h-2 w-2 bg-primary-400 rounded-full animate-bounce"></div>
                <div
                  className="h-2 w-2 bg-primary-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.2s" }}
                ></div>
                <div
                  className="h-2 w-2 bg-primary-400 rounded-full animate-bounce"
                  style={{ animationDelay: "0.4s" }}
                ></div>
              </div>
            </div>
          </div>
        )}

        {/* Empty div for auto-scrolling */}
        <div ref={messagesEndRef}></div>
      </div>

      {/* Message input area */}
      <div className="p-4 border-t border-gray-200 dark:border-gray-700">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSendMessage();
          }}
          className="flex space-x-2"
        >
          <Input
            type="text"
            placeholder="Type your message..."
            className="flex-1"
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            disabled={isTyping}
          />
          <Button
            type="submit"
            disabled={isTyping || newMessage.trim() === ""}
          >
            {isTyping ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </form>
      </div>
    </div>
  );
}
