import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2, BookOpen, Save } from "lucide-react";

interface JournalEditorProps {
  entry?: {
    id: number;
    title: string;
    content: string;
    prompt?: string;
  } | null;
  isCreating: boolean;
  onSave: (title: string, content: string, prompt?: string) => void;
  isPending: boolean;
}

export default function JournalEditor({
  entry,
  isCreating,
  onSave,
  isPending,
}: JournalEditorProps) {
  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");

  // Update form when entry changes
  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setContent(entry.content);
      setPrompt(entry.prompt || "");
    } else if (isCreating) {
      setTitle("");
      setContent("");
      setPrompt("");
    }
  }, [entry, isCreating]);

  // Handle save
  const handleSave = () => {
    if (title.trim() === "" || content.trim() === "") {
      return;
    }
    onSave(title, content, prompt || undefined);
  };

  return (
    <Card className="h-full flex flex-col">
      <CardHeader>
        <CardTitle className="flex items-center">
          <BookOpen className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
          {entry ? "Edit Journal Entry" : "New Journal Entry"}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex-1">
        {/* Empty state when no entry is selected or being created */}
        {!entry && !isCreating ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <BookOpen className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-xl font-medium mb-2">No Entry Selected</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">
              Select an existing entry to edit or create a new one to start journaling your thoughts and reflections.
            </p>
            <Button onClick={() => setPrompt("")}>Create New Entry</Button>
          </div>
        ) : (
          <>
            {/* Journal form */}
            <div className="space-y-4">
              {/* Title field */}
              <div>
                <label htmlFor="title" className="block text-sm font-medium mb-1">
                  Title
                </label>
                <Input
                  id="title"
                  placeholder="Give your entry a title..."
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </div>

              {/* Prompt display (if any) */}
              {prompt && (
                <div className="p-3 bg-primary-50 dark:bg-primary-900/20 border border-primary-100 dark:border-primary-900/30 rounded-lg">
                  <p className="text-sm text-primary-800 dark:text-primary-300">
                    <span className="font-medium">Prompt:</span> {prompt}
                  </p>
                </div>
              )}

              {/* Content field */}
              <div>
                <label htmlFor="content" className="block text-sm font-medium mb-1">
                  Content
                </label>
                <Textarea
                  id="content"
                  placeholder="Write your thoughts here..."
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  className="min-h-[300px] resize-none"
                />
              </div>

              {/* Save button */}
              <div className="flex justify-end pt-4">
                <Button
                  onClick={handleSave}
                  disabled={isPending || title.trim() === "" || content.trim() === ""}
                >
                  {isPending ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="mr-2 h-4 w-4" />
                      Save Entry
                    </>
                  )}
                </Button>
              </div>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
