import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import Sidebar from "@/components/layout/sidebar";
import MobileNav from "@/components/layout/mobile-nav";
import { Button } from "@/components/ui/button";
import { 
  Card, 
  CardContent, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Loader2, Plus, MessageSquare, Heart, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";

// Post schema
const postSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters"),
  content: z.string().min(10, "Content must be at least 10 characters"),
});

// Comment schema
const commentSchema = z.object({
  content: z.string().min(3, "Comment must be at least 3 characters"),
});

export default function CommunityPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [selectedPost, setSelectedPost] = useState<number | null>(null);
  const [postDialogOpen, setPostDialogOpen] = useState(false);
  
  // Post form
  const postForm = useForm<z.infer<typeof postSchema>>({
    resolver: zodResolver(postSchema),
    defaultValues: {
      title: "",
      content: "",
    },
  });
  
  // Comment form
  const commentForm = useForm<z.infer<typeof commentSchema>>({
    resolver: zodResolver(commentSchema),
    defaultValues: {
      content: "",
    },
  });

  // Fetch community posts
  const { data: postsData, isLoading: isLoadingPosts } = useQuery({
    queryKey: ['/api/community/posts'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/community/posts');
      return res.json();
    }
  });
  
  // Fetch post details and comments
  const { data: postData, isLoading: isLoadingPostDetails } = useQuery({
    queryKey: ['/api/community/posts', selectedPost],
    queryFn: async () => {
      if (!selectedPost) return null;
      const res = await apiRequest('GET', `/api/community/posts/${selectedPost}`);
      return res.json();
    },
    enabled: !!selectedPost
  });
  
  // Create post mutation
  const createPostMutation = useMutation({
    mutationFn: async (data: z.infer<typeof postSchema>) => {
      const res = await apiRequest('POST', '/api/community/posts', data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      setPostDialogOpen(false);
      postForm.reset();
      toast({
        title: "Post created",
        description: "Your post has been published to the community",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to create post",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  });
  
  // Add comment mutation
  const addCommentMutation = useMutation({
    mutationFn: async ({ postId, content }: { postId: number, content: string }) => {
      const res = await apiRequest('POST', `/api/community/posts/${postId}/comments`, { content });
      return res.json();
    },
    onSuccess: () => {
      if (selectedPost) {
        queryClient.invalidateQueries({ queryKey: ['/api/community/posts', selectedPost] });
      }
      commentForm.reset();
      toast({
        title: "Comment added",
        description: "Your comment has been added to the discussion",
      });
    },
    onError: (error) => {
      toast({
        title: "Failed to add comment",
        description: "Please try again later",
        variant: "destructive",
      });
    }
  });
  
  // Like post mutation
  const likePostMutation = useMutation({
    mutationFn: async (postId: number) => {
      const res = await apiRequest('POST', `/api/community/posts/${postId}/like`);
      return res.json();
    },
    onSuccess: (data, postId) => {
      // Update post in the list
      queryClient.invalidateQueries({ queryKey: ['/api/community/posts'] });
      
      // Update selected post if it's the one being liked
      if (selectedPost === postId) {
        queryClient.invalidateQueries({ queryKey: ['/api/community/posts', selectedPost] });
      }
    }
  });

  const handleViewPost = (postId: number) => {
    setSelectedPost(postId);
  };
  
  const handleCreatePost = (data: z.infer<typeof postSchema>) => {
    createPostMutation.mutate(data);
  };
  
  const handleAddComment = (data: z.infer<typeof commentSchema>) => {
    if (!selectedPost) return;
    addCommentMutation.mutate({ postId: selectedPost, content: data.content });
  };
  
  const handleLikePost = (postId: number) => {
    likePostMutation.mutate(postId);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-gray-50 dark:bg-gray-900">
      <Sidebar />
      
      <main className="flex-1 overflow-auto lg:pt-0 pt-16">
        <MobileNav />
        
        <div className="p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-8">
            <div>
              <h2 className="text-3xl font-serif font-semibold mb-2">
                Community
              </h2>
              <p className="text-gray-600 dark:text-gray-400">
                Connect with others on the journey of self-discovery
              </p>
            </div>
            
            <Dialog open={postDialogOpen} onOpenChange={setPostDialogOpen}>
              <DialogTrigger asChild>
                <Button className="mt-4 sm:mt-0">
                  <Plus className="mr-2 h-4 w-4" />
                  New Post
                </Button>
              </DialogTrigger>
              <DialogContent className="sm:max-w-[550px]">
                <DialogHeader>
                  <DialogTitle>Create a new post</DialogTitle>
                  <DialogDescription>
                    Share your thoughts, questions, or insights with the community
                  </DialogDescription>
                </DialogHeader>
                
                <Form {...postForm}>
                  <form onSubmit={postForm.handleSubmit(handleCreatePost)} className="space-y-4">
                    <FormField
                      control={postForm.control}
                      name="title"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Title</FormLabel>
                          <FormControl>
                            <Input placeholder="Give your post a title" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <FormField
                      control={postForm.control}
                      name="content"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Content</FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Share your thoughts..." 
                              className="min-h-[200px]" 
                              {...field} 
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    
                    <DialogFooter>
                      <Button 
                        type="submit" 
                        disabled={createPostMutation.isPending}
                        className="w-full sm:w-auto"
                      >
                        {createPostMutation.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Posting...
                          </>
                        ) : (
                          "Post to Community"
                        )}
                      </Button>
                    </DialogFooter>
                  </form>
                </Form>
              </DialogContent>
            </Dialog>
          </div>
          
          {isLoadingPosts ? (
            <div className="flex justify-center my-12">
              <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              {/* Posts list */}
              <div className="lg:col-span-1">
                <Card>
                  <CardHeader>
                    <CardTitle>Recent Discussions</CardTitle>
                  </CardHeader>
                  <CardContent className="max-h-[70vh] overflow-y-auto pr-2">
                    {postsData?.posts?.length === 0 ? (
                      <div className="text-center py-8">
                        <p className="text-gray-500 dark:text-gray-400 mb-4">
                          No discussions yet. Be the first to start one!
                        </p>
                        <Button onClick={() => setPostDialogOpen(true)}>
                          Create a Post
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {postsData?.posts?.map((post: any) => (
                          <div 
                            key={post.id}
                            className={`
                              p-4 rounded-lg cursor-pointer transition-colors
                              ${selectedPost === post.id 
                                ? 'bg-primary-100 dark:bg-primary-900/30' 
                                : 'bg-gray-100 hover:bg-gray-200 dark:bg-gray-800 dark:hover:bg-gray-700'
                              }
                            `}
                            onClick={() => handleViewPost(post.id)}
                          >
                            <div className="flex items-center space-x-3 mb-2">
                              <Avatar>
                                <AvatarImage src={post.user.profileImageUrl || undefined} />
                                <AvatarFallback className="bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300">
                                  {post.user.displayName.charAt(0)}
                                </AvatarFallback>
                              </Avatar>
                              <div>
                                <p className="text-sm font-medium">{post.user.displayName}</p>
                                <p className="text-xs text-gray-500 dark:text-gray-400">
                                  {format(new Date(post.createdAt), 'MMM d, yyyy')}
                                </p>
                              </div>
                            </div>
                            
                            <h3 className="font-medium mb-1">{post.title}</h3>
                            <p className="text-sm text-gray-600 dark:text-gray-400 line-clamp-2 mb-2">
                              {post.content}
                            </p>
                            
                            <div className="flex items-center text-gray-500 dark:text-gray-400 text-sm">
                              <Heart className="h-4 w-4 mr-1" />
                              <span className="mr-4">{post.likes}</span>
                              <MessageSquare className="h-4 w-4 mr-1" />
                              <span>
                                {postData && selectedPost === post.id 
                                  ? postData.comments?.length || 0 
                                  : "0"}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </CardContent>
                </Card>
              </div>
              
              {/* Post details and comments */}
              <div className="lg:col-span-2">
                {!selectedPost ? (
                  <Card className="h-full flex flex-col justify-center items-center p-8">
                    <MessageSquare className="h-16 w-16 text-gray-300 dark:text-gray-600 mb-4" />
                    <h3 className="text-xl font-medium mb-2">No discussion selected</h3>
                    <p className="text-gray-500 dark:text-gray-400 text-center mb-6">
                      Select a post from the left to view the discussion or start a new one
                    </p>
                    <Button onClick={() => setPostDialogOpen(true)}>
                      Create a Post
                    </Button>
                  </Card>
                ) : isLoadingPostDetails ? (
                  <div className="flex justify-center items-center h-full">
                    <Loader2 className="h-8 w-8 animate-spin text-primary" />
                  </div>
                ) : (
                  <Card>
                    <CardHeader>
                      <div className="flex items-center space-x-3 mb-3">
                        <Avatar>
                          <AvatarImage src={postData?.post?.user.profileImageUrl || undefined} />
                          <AvatarFallback className="bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300">
                            {postData?.post?.user.displayName.charAt(0)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">{postData?.post?.user.displayName}</p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {postData?.post?.createdAt && format(new Date(postData.post.createdAt), 'MMM d, yyyy • h:mm a')}
                          </p>
                        </div>
                      </div>
                      
                      <CardTitle>{postData?.post?.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-gray-700 dark:text-gray-300 whitespace-pre-line mb-6">
                        {postData?.post?.content}
                      </p>
                      
                      <div className="flex items-center space-x-4 mb-8">
                        <Button 
                          variant="outline" 
                          size="sm"
                          className="flex items-center space-x-2"
                          onClick={() => handleLikePost(postData?.post?.id)}
                          disabled={likePostMutation.isPending}
                        >
                          <Heart className="h-4 w-4" fill={postData?.post?.likes > 0 ? "currentColor" : "none"} />
                          <span>{postData?.post?.likes} {postData?.post?.likes === 1 ? 'Like' : 'Likes'}</span>
                        </Button>
                        
                        <div className="text-sm text-gray-500 dark:text-gray-400">
                          <MessageSquare className="h-4 w-4 inline mr-2" />
                          {postData?.comments?.length || 0} {postData?.comments?.length === 1 ? 'Comment' : 'Comments'}
                        </div>
                      </div>
                      
                      <div className="border-t border-gray-200 dark:border-gray-700 pt-6">
                        <h3 className="font-medium mb-4">Comments</h3>
                        
                        {postData?.comments?.length === 0 ? (
                          <p className="text-gray-500 dark:text-gray-400 text-center py-4">
                            No comments yet. Be the first to comment!
                          </p>
                        ) : (
                          <div className="space-y-6 mb-6 max-h-[40vh] overflow-y-auto pr-2">
                            {postData?.comments?.map((comment: any) => (
                              <div key={comment.id} className="flex space-x-3">
                                <Avatar className="h-8 w-8">
                                  <AvatarImage src={comment.user.profileImageUrl || undefined} />
                                  <AvatarFallback className="bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300 text-xs">
                                    {comment.user.displayName.charAt(0)}
                                  </AvatarFallback>
                                </Avatar>
                                <div className="flex-1">
                                  <div className="bg-gray-100 dark:bg-gray-800 p-3 rounded-lg">
                                    <div className="flex justify-between items-center mb-1">
                                      <span className="font-medium text-sm">{comment.user.displayName}</span>
                                      <span className="text-xs text-gray-500 dark:text-gray-400">
                                        {format(new Date(comment.createdAt), 'MMM d, h:mm a')}
                                      </span>
                                    </div>
                                    <p className="text-gray-700 dark:text-gray-300 text-sm">
                                      {comment.content}
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                        
                        <Form {...commentForm}>
                          <form onSubmit={commentForm.handleSubmit(handleAddComment)} className="mt-4">
                            <FormField
                              control={commentForm.control}
                              name="content"
                              render={({ field }) => (
                                <FormItem>
                                  <div className="flex space-x-2">
                                    <FormControl>
                                      <Textarea 
                                        placeholder="Add a comment..." 
                                        className="resize-none flex-1"
                                        {...field} 
                                      />
                                    </FormControl>
                                    <Button 
                                      type="submit" 
                                      size="icon"
                                      disabled={addCommentMutation.isPending}
                                    >
                                      {addCommentMutation.isPending ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Send className="h-4 w-4" />
                                      )}
                                    </Button>
                                  </div>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </form>
                        </Form>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
