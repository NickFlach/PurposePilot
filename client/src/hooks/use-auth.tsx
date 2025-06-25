import React, { createContext, ReactNode, useContext } from "react";
import {
  useQuery,
  useMutation,
} from "@tanstack/react-query";
import { insertUserSchema, User } from "@shared/schema";
import { getQueryFn, queryClient } from "../lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { z } from "zod";

// Define schemas
const loginSchema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

const registerSchema = insertUserSchema.extend({
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirmPassword: z.string()
}).refine(data => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
});

// Types
type LoginData = z.infer<typeof loginSchema>;
type RegisterData = z.infer<typeof registerSchema>;
type UserData = Omit<User, "password">;

// Auth context type
type AuthContextType = {
  user: UserData | null;
  isLoading: boolean;
  error: Error | null;
  loginMutation: {
    mutate: (data: LoginData) => void;
    isPending: boolean;
  };
  registerMutation: {
    mutate: (data: RegisterData) => void;
    isPending: boolean;
  };
  logoutMutation: {
    mutate: () => void;
    isPending: boolean;
  };
};

// Default values for the context
const defaultAuthState: AuthContextType = {
  user: null,
  isLoading: false,
  error: null,
  loginMutation: {
    mutate: () => {},
    isPending: false
  },
  registerMutation: {
    mutate: () => {},
    isPending: false
  },
  logoutMutation: {
    mutate: () => {},
    isPending: false
  }
};

// Create the auth context with default values
const AuthContext = createContext<AuthContextType>(defaultAuthState);

// Auth provider component
function AuthProvider({ children }: { children: ReactNode }) {
  const { toast } = useToast();

  // User data query
  const userQuery = useQuery<UserData | null>({
    queryKey: ["/api/user"],
    queryFn: async ({ queryKey }) => {
      try {
        console.log("[Auth] Fetching user data...");
        const res = await fetch(queryKey[0] as string, {
          credentials: "include",
          headers: {
            'Accept': 'application/json',
            'Cache-Control': 'no-cache, no-store, must-revalidate',
            'Pragma': 'no-cache',
            'Expires': '0'
          }
        });
        
        if (res.status === 401) {
          console.log("[Auth] User not authenticated, returning null");
          return null;
        }
        
        if (!res.ok) {
          console.error("[Auth] Error fetching user data:", res.status, res.statusText);
          throw new Error(`Error fetching user data: ${res.status} ${res.statusText}`);
        }
        
        const userData = await res.json();
        if (!userData || !userData.id) {
          console.log("[Auth] No valid user data returned despite 200 response");
          return null;
        }
        
        console.log("[Auth] User data retrieved successfully:", "User ID: " + userData.id);
        return userData;
      } catch (error) {
        console.error("[Auth] Error in auth query function:", error);
        return null;
      }
    },
    retry: 1,
    refetchOnWindowFocus: false,
    staleTime: 5 * 60 * 1000, // 5 minutes
    refetchInterval: 10 * 60 * 1000, // Refresh session every 10 minutes to prevent expiry
  });
  
  const user = userQuery.data;

  // Login mutation
  const {
    mutate: loginMutate,
    isPending: isLoginPending
  } = useMutation({
    mutationFn: async (credentials: LoginData): Promise<UserData> => {
      try {
        const res = await fetch("/api/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(credentials),
          credentials: "include",
        });

        if (!res.ok) {
          const errorText = await res.text();
          let errorMessage = "Login failed";

          try {
            const errorData = JSON.parse(errorText);
            if (errorData.message) {
              errorMessage = errorData.message;
            }
          } catch (e) {
            // If JSON parsing fails, use the raw error text
            if (errorText) errorMessage = errorText;
          }

          throw new Error(errorMessage);
        }

        return await res.json();
      } catch (error: any) {
        console.error("Authentication error occurred");
        throw error;
      }
    },
    onSuccess: (userData: UserData) => {
      console.log("[Auth] Login successful, setting user data");
      
      // Make sure we have valid data before proceeding
      if (!userData || !userData.id) {
        console.error("[Auth] Login response missing user ID");
        throw new Error("Login successful but user data is incomplete");
      }
      
      // Set the data in TanStack Query's cache
      queryClient.setQueryData(["/api/user"], userData);
      
      // Force refetch to ensure user data is fresh, but after a short delay
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      }, 300);
      
      toast({
        title: "Welcome back!",
        description: `You've successfully logged in as ${userData.displayName}`,
      });
    },
    onError: (error: Error) => {
      console.error("Login failed");
      
      // Fire a custom event that the auth page can listen for
      window.dispatchEvent(new CustomEvent('auth:login-error', { 
        detail: { message: error.message || "Invalid username or password" }
      }));
      
      toast({
        title: "Login failed",
        description: error.message || "Invalid username or password",
        variant: "destructive",
      });
    },
  });

  // Register mutation
  const {
    mutate: registerMutate,
    isPending: isRegisterPending
  } = useMutation({
    mutationFn: async (userData: RegisterData): Promise<UserData> => {
      try {
        // Remove confirmPassword before sending to API
        const { confirmPassword, ...registerData }: { confirmPassword: string, [key: string]: any } = userData;

        // Don't log registration data with sensitive information
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(registerData),
          credentials: "include",
        });

        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = "Registration failed";

          try {
            const errorData = JSON.parse(errorText);
            if (errorData.message) {
              errorMessage = errorData.message;
            }
          } catch (e) {
            // If JSON parsing fails, use the raw error text
            if (errorText) errorMessage = errorText;
          }

          throw new Error(errorMessage);
        }

        const responseData = await response.json();
        return responseData;
      } catch (error: any) {
        console.error("Registration failed");
        throw error;
      }
    },
    onSuccess: (userData: UserData) => {
      console.log("[Auth] Registration successful, setting user data");
      
      // Make sure we have valid data before proceeding
      if (!userData || !userData.id) {
        console.error("[Auth] Registration response missing user ID");
        throw new Error("Registration successful but user data is incomplete");
      }
      
      // Set the data in TanStack Query's cache
      queryClient.setQueryData(["/api/user"], userData);
      
      // Force refetch to ensure user data is fresh, but after a short delay
      setTimeout(() => {
        queryClient.invalidateQueries({ queryKey: ["/api/user"] });
      }, 300);
      
      toast({
        title: "Account created",
        description: "Your account has been successfully created!",
      });
    },
    onError: (error: Error) => {
      console.error('Registration failed');
      
      // Fire a custom event that the auth page can listen for
      window.dispatchEvent(new CustomEvent('auth:register-error', { 
        detail: { message: error.message || "Could not create account" }
      }));
      
      toast({
        title: "Registration failed",
        description: error.message || "Could not create account",
        variant: "destructive",
      });
    },
  });

  // Logout mutation
  const {
    mutate: logoutMutate,
    isPending: isLogoutPending
  } = useMutation({
    mutationFn: async (): Promise<void> => {
      try {
        const res = await fetch("/api/logout", {
          method: "POST",
          credentials: "include",
        });

        if (!res.ok) {
          const errorText = await res.text();
          throw new Error(errorText || "Logout failed");
        }
      } catch (error: any) {
        console.error("Logout failed");
        throw error;
      }
    },
    onSuccess: () => {
      queryClient.setQueryData(["/api/user"], null);
      toast({
        title: "Logged out",
        description: "You've been successfully logged out",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Logout failed",
        description: error.message || "Could not log out",
        variant: "destructive",
      });
    },
  });

  // Create value object with simplified mutation interface
  const authValue: AuthContextType = {
    user: user ?? null,
    isLoading: userQuery.isLoading,
    error: userQuery.error as Error | null,
    loginMutation: {
      mutate: loginMutate,
      isPending: isLoginPending
    },
    registerMutation: {
      mutate: registerMutate,
      isPending: isRegisterPending
    },
    logoutMutation: {
      mutate: logoutMutate,
      isPending: isLogoutPending
    }
  };

  return (
    <AuthContext.Provider value={authValue}>
      {children}
    </AuthContext.Provider>
  );
}

// Hook to use auth context
function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}

export { loginSchema, registerSchema, AuthProvider, useAuth };