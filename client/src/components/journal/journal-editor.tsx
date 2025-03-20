import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { 
  Loader2, 
  BookOpen, 
  Save, 
  Calendar, 
  Lightbulb,
  Type as TypeIcon, 
  Image, 
  ListOrdered, 
  Quote, 
  Link as LinkIcon,
  Undo2, 
  Redo2
} from "lucide-react";
import { format } from "date-fns";
import ReactQuill from 'react-quill';
import 'react-quill/dist/quill.snow.css';
import { 
  Tooltip, 
  TooltipContent, 
  TooltipProvider, 
  TooltipTrigger 
} from "@/components/ui/tooltip";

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

// Custom Quill toolbar modules
const toolbarOptions = [
  [{ 'header': [1, 2, 3, false] }],
  ['bold', 'italic', 'underline', 'strike'],
  [{ 'color': [] }, { 'background': [] }],
  [{ 'list': 'ordered' }, { 'list': 'bullet' }],
  ['blockquote', 'code-block', 'link', 'image'],
  [{ 'align': [] }],
  ['clean']
];

const quillModules = {
  toolbar: toolbarOptions,
};

const quillFormats = [
  'header',
  'bold', 'italic', 'underline', 'strike',
  'color', 'background',
  'list', 'bullet',
  'blockquote', 'code-block',
  'link', 'image',
  'align'
];

export default function JournalEditor({
  entry,
  isCreating,
  onSave,
  isPending,
}: JournalEditorProps) {
  const [title, setTitle] = useState<string>("");
  const [content, setContent] = useState<string>("");
  const [prompt, setPrompt] = useState<string>("");
  const [charCount, setCharCount] = useState<number>(0);
  const quillRef = useRef<ReactQuill>(null);

  // Update form when entry changes
  useEffect(() => {
    if (entry) {
      setTitle(entry.title);
      setContent(entry.content);
      setPrompt(entry.prompt || "");
      
      // Calculate character count (excluding HTML tags)
      const tempDiv = document.createElement("div");
      tempDiv.innerHTML = entry.content;
      setCharCount(tempDiv.textContent?.length || 0);
    } else if (isCreating) {
      setTitle("");
      setContent("");
      setPrompt("");
      setCharCount(0);
    }
  }, [entry, isCreating]);

  // Update character count when content changes
  useEffect(() => {
    const tempDiv = document.createElement("div");
    tempDiv.innerHTML = content;
    setCharCount(tempDiv.textContent?.length || 0);
  }, [content]);

  // Handle save
  const handleSave = () => {
    if (title.trim() === "" || content.trim() === "<p><br></p>") {
      return;
    }
    onSave(title, content, prompt || undefined);
  };

  // Quick editor actions
  const focusEditor = () => {
    if (quillRef.current) {
      quillRef.current.focus();
    }
  };

  // Render editor toolbar
  const CustomToolbar = () => (
    <div className="flex items-center gap-2 p-1 mb-1 border-b">
      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    quill.format('header', 2);
                    focusEditor();
                  }
                }
              }}
            >
              <TypeIcon className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Heading</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    quill.format('bold', true);
                    focusEditor();
                  }
                }
              }}
            >
              <span className="font-bold text-sm">B</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Bold</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    quill.format('italic', true);
                    focusEditor();
                  }
                }
              }}
            >
              <span className="italic text-sm">I</span>
            </Button>
          </TooltipTrigger>
          <TooltipContent>Italic</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <span className="mx-1 text-gray-300">|</span>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    quill.format('list', 'ordered');
                    focusEditor();
                  }
                }
              }}
            >
              <ListOrdered className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Numbered List</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    quill.format('blockquote', true);
                    focusEditor();
                  }
                }
              }}
            >
              <Quote className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Quote</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    const linkUrl = window.prompt('Enter link URL');
                    if (linkUrl) {
                      quill.format('link', linkUrl);
                    }
                    focusEditor();
                  }
                }
              }}
            >
              <LinkIcon className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Insert Link</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  const range = quill.getSelection();
                  if (range) {
                    const imgUrl = window.prompt('Enter image URL');
                    if (imgUrl) {
                      quill.insertEmbed(range.index, 'image', imgUrl);
                    }
                    focusEditor();
                  }
                }
              }}
            >
              <Image className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Insert Image</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <span className="mx-1 text-gray-300">|</span>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  quill.history?.undo();
                  focusEditor();
                }
              }}
            >
              <Undo2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Undo</TooltipContent>
        </Tooltip>
      </TooltipProvider>

      <TooltipProvider>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0"
              onClick={() => {
                if (quillRef.current) {
                  const quill = quillRef.current.getEditor();
                  quill.history?.redo();
                  focusEditor();
                }
              }}
            >
              <Redo2 className="h-4 w-4" />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Redo</TooltipContent>
        </Tooltip>
      </TooltipProvider>
    </div>
  );

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center">
          <BookOpen className="h-5 w-5 mr-2 text-primary-600 dark:text-primary-400" />
          {entry ? "Edit Journal Entry" : "New Journal Entry"}
          
          {entry && (
            <span className="text-sm font-normal text-gray-500 dark:text-gray-400 ml-auto flex items-center">
              <Calendar className="h-3.5 w-3.5 mr-1" />
              {format(new Date(entry.createdAt || new Date()), 'MMM d, yyyy')}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      
      <CardContent className="flex-1 pt-0">
        {/* Empty state when no entry is selected or being created */}
        {!entry && !isCreating ? (
          <div className="flex flex-col items-center justify-center h-full text-center">
            <BookOpen className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
            <h3 className="text-xl font-medium mb-2">No Entry Selected</h3>
            <p className="text-gray-500 dark:text-gray-400 max-w-md mb-6">
              Select an existing entry to edit or create a new one to start journaling your thoughts and reflections.
            </p>
            <Button onClick={() => setIsCreating(true)}>Create New Entry</Button>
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
                  <div className="flex items-start space-x-2">
                    <Lightbulb className="h-4 w-4 text-primary-500 dark:text-primary-400 mt-0.5" />
                    <p className="text-sm text-primary-800 dark:text-primary-300">
                      <span className="font-medium">Prompt:</span> {prompt}
                    </p>
                  </div>
                </div>
              )}

              {/* Rich text editor */}
              <div>
                <label htmlFor="content" className="block text-sm font-medium mb-1">
                  Content
                </label>
                
                <div className="border border-gray-200 dark:border-gray-700 rounded-md">
                  {/* Custom toolbar controls */}
                  <CustomToolbar />
                  
                  {/* Rich Text Editor */}
                  <ReactQuill
                    ref={quillRef}
                    theme="snow"
                    value={content}
                    onChange={setContent}
                    modules={quillModules}
                    formats={quillFormats}
                    placeholder="Write your thoughts here..."
                    className="min-h-[300px]"
                  />
                </div>
                
                {/* Character counter */}
                <div className="mt-1 text-xs text-gray-500 dark:text-gray-400 text-right">
                  {charCount} characters
                </div>
              </div>
            </div>
          </>
        )}
      </CardContent>

      {/* Card footer with save button */}
      {(entry || isCreating) && (
        <CardFooter className="border-t pt-4 mt-auto">
          <Button
            onClick={handleSave}
            disabled={isPending || title.trim() === "" || content.trim() === "" || content === "<p><br></p>"}
            className="ml-auto"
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
        </CardFooter>
      )}
    </Card>
  );
}
