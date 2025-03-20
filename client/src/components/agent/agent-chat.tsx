import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, Send } from "lucide-react";
import { sendAgentMessage, AgentAction } from "@/lib/agent";
import { useToast } from "@/hooks/use-toast";

export default function AgentChat() {
  const { toast } = useToast();
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversation, setConversation] = useState<Array<{ role: "user" | "assistant"; content: string; actions?: AgentAction[] }>>([]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;

    // Add user message to conversation
    const userMessage = input.trim();
    setConversation(prev => [...prev, { role: "user", content: userMessage }]);
    setInput("");
    setIsLoading(true);

    try {
      // Send message to agent
      const response = await sendAgentMessage(userMessage);
      
      // Add assistant response to conversation
      setConversation(prev => [...prev, { 
        role: "assistant", 
        content: response.response,
        actions: response.actions
      }]);
      
      // Show insights if any were generated
      if (response.insights && response.insights.length > 0) {
        toast({
          title: "New insights from your conversation",
          description: (
            <ul className="mt-2 list-disc pl-4">
              {response.insights.map((insight, i) => (
                <li key={i}>{insight}</li>
              ))}
            </ul>
          ),
        });
      }
    } catch (error) {
      console.error("Error sending message:", error);
      toast({
        title: "Error",
        description: "Failed to send message. Please try again later.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="w-full max-w-3xl mx-auto border shadow-md">
      <CardHeader>
        <CardTitle>Aletheia Agent</CardTitle>
        <CardDescription>Your personal growth AI assistant</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 max-h-[60vh] overflow-y-auto p-4 border rounded-md mb-4">
        {conversation.length === 0 ? (
          <div className="text-center text-muted-foreground p-8">
            Start a conversation with your personal growth assistant
          </div>
        ) : (
          conversation.map((message, i) => (
            <div key={i} className={`flex flex-col ${message.role === 'user' ? 'items-end' : 'items-start'}`}>
              <div
                className={`px-4 py-2 rounded-lg max-w-[80%] ${
                  message.role === 'user'
                    ? 'bg-primary text-primary-foreground ml-auto'
                    : 'bg-muted'
                }`}
              >
                <div className="whitespace-pre-wrap">{message.content}</div>
              </div>
              
              {/* Display actions if any */}
              {message.actions && message.actions.length > 0 && (
                <div className="mt-2 text-sm text-muted-foreground">
                  <p className="font-semibold mb-1">Actions taken:</p>
                  <ul className="list-disc pl-4">
                    {message.actions.map((action, idx) => (
                      <li key={idx} className="mb-1">
                        <span className="font-medium">{action.name}</span>: {action.result.message}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex items-center justify-center p-4">
            <Loader2 className="h-5 w-5 animate-spin text-primary" />
            <span className="ml-2 text-sm text-muted-foreground">Thinking...</span>
          </div>
        )}
      </CardContent>
      <CardFooter>
        <form onSubmit={handleSubmit} className="flex w-full gap-2">
          <Input
            placeholder="Type your message..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
            {isLoading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
          </Button>
        </form>
      </CardFooter>
    </Card>
  );
}