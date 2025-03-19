import { Link } from "wouter";
import { 
  CheckSquare, 
  MessageSquare, 
  Compass, 
  Users, 
  ChevronRight 
} from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

export default function ActionCards() {
  // Fetch quests
  const { data: questsData } = useQuery({
    queryKey: ['/api/quests'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/quests');
      return res.json();
    }
  });
  
  // Fetch conversation
  const { data: conversationData } = useQuery({
    queryKey: ['/api/mentor/conversation'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/mentor/conversation');
      return res.json();
    }
  });
  
  // Fetch pathfinder results
  const { data: pathfinderData } = useQuery({
    queryKey: ['/api/pathfinder/results'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/pathfinder/results');
      return res.json();
    }
  });
  
  // Fetch community posts
  const { data: communityData } = useQuery({
    queryKey: ['/api/community/posts'],
    queryFn: async () => {
      const res = await apiRequest('GET', '/api/community/posts');
      return res.json();
    }
  });
  
  // Calculate stats
  const pendingQuestsCount = questsData?.quests?.filter((q: any) => !q.completed)?.length || 0;
  const completedQuestsCount = questsData?.quests?.filter((q: any) => q.completed)?.length || 0;
  const hasMessages = conversationData?.messages?.length > 0;
  const lastMessageTime = hasMessages ? new Date(Date.now() - Math.random() * 7200000) : null; // Mock time for demo
  const hasPathfinderResults = pathfinderData?.results;
  const communityPostsCount = communityData?.posts?.length || 0;

  // Action cards data
  const actionCards = [
    {
      title: "Daily Quests",
      description: pendingQuestsCount > 0 
        ? `${completedQuestsCount} completed, ${pendingQuestsCount} remaining` 
        : "No active quests, generate new ones!",
      color: "bg-primary-500",
      link: "/quests",
      linkText: "View today's quests",
      icon: <CheckSquare className="h-4 w-4" />,
      status: pendingQuestsCount > 0 ? {
        label: "Active",
        color: "bg-primary-100 text-primary-800 dark:bg-primary-900/30 dark:text-primary-300"
      } : {
        label: "Complete",
        color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
      }
    },
    {
      title: "AI Mentor Chat",
      description: hasMessages 
        ? `Last session: ${lastMessageTime ? '2 hours ago' : 'Never'}` 
        : "Start your first conversation",
      color: "bg-secondary-500",
      link: "/mentor",
      linkText: "Continue conversation",
      icon: <MessageSquare className="h-4 w-4" />,
      status: hasMessages ? {
        label: "1 new",
        color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
      } : {
        label: "New",
        color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
      }
    },
    {
      title: "Pathfinder Quiz",
      description: hasPathfinderResults 
        ? "View your strengths and potential paths" 
        : "Discover your purpose and strengths",
      color: "bg-indigo-500",
      link: "/pathfinder",
      linkText: hasPathfinderResults ? "View results" : "Start assessment",
      icon: <Compass className="h-4 w-4" />,
      status: hasPathfinderResults ? {
        label: "Completed",
        color: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
      } : {
        label: "New",
        color: "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300"
      }
    },
    {
      title: "Community",
      description: communityPostsCount > 0 
        ? `${communityPostsCount} discussions available` 
        : "Join the community discussions",
      color: "bg-violet-500",
      link: "/community",
      linkText: "Join discussion",
      icon: <Users className="h-4 w-4" />,
      status: {
        label: "Active",
        color: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300"
      }
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
      {actionCards.map((card, index) => (
        <div key={index} className="bg-white rounded-xl shadow-sm overflow-hidden dark:bg-gray-800">
          <div className={`h-2 ${card.color}`}></div>
          <div className="p-5">
            <div className="flex justify-between items-start">
              <div>
                <h3 className="font-semibold mb-1">{card.title}</h3>
                <p className="text-sm text-gray-600 dark:text-gray-400">{card.description}</p>
              </div>
              <span className={`px-2 py-1 ${card.status.color} text-xs rounded-md`}>
                {card.status.label}
              </span>
            </div>
            <Link href={card.link}>
              <a className="mt-4 inline-block text-primary-600 font-medium text-sm hover:text-primary-700 dark:text-primary-400 dark:hover:text-primary-300">
                {card.linkText} <ChevronRight className="inline h-3 w-3 ml-1" />
              </a>
            </Link>
          </div>
        </div>
      ))}
    </div>
  );
}
