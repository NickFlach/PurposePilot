import { useAuth } from "@/hooks/use-auth";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { 
  Compass, 
  Map, 
  MessageSquare, 
  CheckSquare, 
  Users, 
  BookOpen, 
  User,
  Moon,
  Sun,
  Settings,
  LogOut,
  Bot,
  CreditCard
} from "lucide-react";
import { useState, useEffect } from "react";

export default function Sidebar() {
  const { user, logoutMutation } = useAuth();
  const [location] = useLocation();
  const [darkMode, setDarkMode] = useState(() => {
    // Check if user prefers dark mode
    if (typeof window !== 'undefined') {
      return document.documentElement.classList.contains('dark');
    }
    return false;
  });

  useEffect(() => {
    if (darkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [darkMode]);

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  const navItems = [
    { path: "/", label: "Dashboard", icon: <Compass className="w-5 h-5" /> },
    { path: "/journey", label: "Your Journey", icon: <Map className="w-5 h-5" /> },
    { path: "/mentor", label: "AI Mentor", icon: <MessageSquare className="w-5 h-5" /> },
    { path: "/agent", label: "Aletheia Agent", icon: <Bot className="w-5 h-5" /> },
    { path: "/quests", label: "Daily Quests", icon: <CheckSquare className="w-5 h-5" /> },
    { path: "/community", label: "Community", icon: <Users className="w-5 h-5" /> },
    { path: "/journal", label: "Journal", icon: <BookOpen className="w-5 h-5" /> },
    { path: "/profile", label: "Profile", icon: <User className="w-5 h-5" /> },
    { path: "/subscription", label: "Subscription", icon: <CreditCard className="w-5 h-5" /> },
  ];

  return (
    <aside className="hidden lg:flex flex-col w-64 border-r border-gray-200 dark:border-gray-800 h-screen">
      <div className="p-5 flex items-center space-x-3">
        <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex items-center justify-center">
          <span className="text-white font-bold text-sm">A</span>
        </div>
        <h1 className="text-xl font-serif font-semibold">Aletheia</h1>
      </div>
      
      <div className="p-5 pt-2">
        <div className="flex items-center space-x-3 mb-6">
          <Avatar>
            <AvatarImage src={user?.profileImageUrl || undefined} alt={user?.displayName || "User"} />
            <AvatarFallback className="bg-primary-100 text-primary-800 dark:bg-primary-900 dark:text-primary-300">
              {user?.displayName?.charAt(0) || user?.username?.charAt(0) || "U"}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-medium text-sm">{user?.displayName}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {user?.journeyStage === 'calling' 
                ? 'Discovery Journey - Level 1' 
                : user?.journeyStage === 'illumination' 
                  ? 'Discovery Journey - Level 2'
                  : user?.journeyStage === 'pathway'
                    ? 'Discovery Journey - Level 3'
                    : user?.journeyStage === 'momentum'
                      ? 'Discovery Journey - Level 4'
                      : 'Discovery Journey - Level 5'
              }
            </p>
          </div>
        </div>
        
        <nav className="space-y-1">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path}>
              <a
                className={`flex items-center space-x-3 p-3 rounded-lg transition-colors ${
                  location === item.path
                    ? "bg-primary-50 text-primary-700 dark:bg-gray-800 dark:text-primary-400"
                    : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                }`}
              >
                {item.icon}
                <span className="font-medium">{item.label}</span>
              </a>
            </Link>
          ))}
        </nav>
      </div>
      
      <div className="mt-auto p-5">
        <Button
          variant="outline"
          className="w-full mb-2 flex items-center justify-center space-x-2"
          onClick={toggleDarkMode}
        >
          {darkMode ? <Sun className="h-4 w-4 mr-2" /> : <Moon className="h-4 w-4 mr-2" />}
          {darkMode ? "Light Mode" : "Dark Mode"}
        </Button>
        
        <Button variant="outline" className="w-full mb-2 flex items-center justify-center">
          <Settings className="h-4 w-4 mr-2" />
          <span>Settings</span>
        </Button>
        
        <Button 
          variant="ghost" 
          className="w-full text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
          onClick={handleLogout}
        >
          <LogOut className="h-4 w-4 mr-2" />
          <span>Logout</span>
        </Button>
      </div>
    </aside>
  );
}
