import { useState } from "react";
import { Menu, X } from "lucide-react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useAuth } from "@/hooks/use-auth";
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
  CreditCard,
} from "lucide-react";

export default function MobileNav() {
  const [open, setOpen] = useState(false);
  const [location] = useLocation();
  const { user, logoutMutation } = useAuth();
  const [darkMode, setDarkMode] = useState(() => {
    if (typeof window !== "undefined") {
      return document.documentElement.classList.contains("dark");
    }
    return false;
  });

  const toggleDarkMode = () => {
    const newValue = !darkMode;
    setDarkMode(newValue);
    if (newValue) {
      document.documentElement.classList.add("dark");
    } else {
      document.documentElement.classList.remove("dark");
    }
  };

  const handleLogout = () => {
    logoutMutation.mutate();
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
    <div className="lg:hidden fixed top-0 left-0 right-0 z-50 bg-white border-b border-gray-200 dark:bg-gray-900 dark:border-gray-800">
      <div className="flex items-center justify-between p-4">
        <div className="flex items-center space-x-3">
          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex items-center justify-center">
            <span className="text-white font-bold text-sm">A</span>
          </div>
          <h1 className="text-xl font-serif font-semibold">Aletheia</h1>
        </div>

        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="h-6 w-6" />
              <span className="sr-only">Toggle menu</span>
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[300px] sm:w-[300px]">
            <SheetHeader>
              <SheetTitle>
                <div className="flex items-center space-x-3">
                  <div className="h-8 w-8 rounded-full bg-gradient-to-br from-primary-600 to-secondary-500 flex items-center justify-center">
                    <span className="text-white font-bold text-sm">A</span>
                  </div>
                  <h1 className="text-xl font-serif font-semibold">Aletheia</h1>
                </div>
              </SheetTitle>
            </SheetHeader>

            <div className="mt-8">
              <div className="border-b border-gray-200 dark:border-gray-800 pb-4 mb-4">
                <div className="flex items-center space-x-3 mb-2">
                  <div className="h-10 w-10 rounded-full bg-primary-100 dark:bg-primary-900 text-primary-800 dark:text-primary-300 flex items-center justify-center font-medium">
                    {user?.displayName?.charAt(0) || user?.username?.charAt(0) || "U"}
                  </div>
                  <div>
                    <p className="font-medium">{user?.displayName}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">
                      {user?.journeyStage === 'calling' 
                        ? 'Discovery Journey - Level 1' 
                        : user?.journeyStage === 'illumination' 
                          ? 'Discovery Journey - Level 2'
                          : 'Discovery Journey - Level ' + user?.level
                      }
                    </p>
                  </div>
                </div>
              </div>

              <nav className="space-y-1 mb-6">
                {navItems.map((item) => (
                  <Link key={item.path} href={item.path}>
                    <a
                      className={`flex items-center space-x-3 p-3 rounded-lg ${
                        location === item.path
                          ? "bg-primary-50 text-primary-700 dark:bg-gray-800 dark:text-primary-400"
                          : "text-gray-700 hover:bg-gray-100 dark:text-gray-300 dark:hover:bg-gray-800"
                      }`}
                      onClick={() => setOpen(false)}
                    >
                      {item.icon}
                      <span className="font-medium">{item.label}</span>
                    </a>
                  </Link>
                ))}
              </nav>

              <div className="border-t border-gray-200 dark:border-gray-800 pt-4 space-y-2">
                <Button
                  variant="outline"
                  className="w-full justify-start"
                  onClick={toggleDarkMode}
                >
                  {darkMode ? (
                    <Sun className="mr-2 h-4 w-4" />
                  ) : (
                    <Moon className="mr-2 h-4 w-4" />
                  )}
                  {darkMode ? "Light Mode" : "Dark Mode"}
                </Button>

                <Link href="/profile">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                  >
                    <Settings className="mr-2 h-4 w-4" />
                    Settings
                  </Button>
                </Link>

                <Button
                  variant="ghost"
                  className="w-full justify-start text-gray-700 dark:text-gray-300 hover:text-red-600 dark:hover:text-red-400"
                  onClick={handleLogout}
                >
                  <LogOut className="mr-2 h-4 w-4" />
                  Logout
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>
      </div>
    </div>
  );
}
