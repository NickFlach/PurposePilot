import { useAuth, loginSchema, registerSchema } from "@/hooks/use-auth";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { 
  Form, 
  FormControl, 
  FormField, 
  FormItem, 
  FormLabel, 
  FormMessage 
} from "@/components/ui/form";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Redirect, useLocation } from "wouter";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function AuthPage() {
  const { user, loginMutation, registerMutation } = useAuth();
  const [activeTab, setActiveTab] = useState<string>("login");
  const [, setLocation] = useLocation();
  
  // Local form error states
  const [loginError, setLoginError] = useState<string | null>(null);
  const [registerError, setRegisterError] = useState<string | null>(null);

  // Login form
  const loginForm = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      username: "",
      password: "",
    },
  });

  // Register form
  const registerForm = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      username: "",
      displayName: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
    mode: "onBlur", // Validate fields when they lose focus
  });

  // Redirect user when authentication state changes
  useEffect(() => {
    const redirectIfAuthenticated = async () => {
      if (user) {
        console.log("User is authenticated, redirecting...");
        // Clear any existing errors when successfully authenticated
        setLoginError(null);
        setRegisterError(null);
        // Increased delay to ensure cookies are saved and session is established
        await new Promise(resolve => setTimeout(resolve, 800));
        
        // Improved redirect with a state check to prevent navigation issues
        if (document.visibilityState === 'visible') {
          console.log("Redirecting to home page...");
          setLocation("/", { replace: true });
        } else {
          console.log("Tab not visible, scheduling redirect for when visible");
          document.addEventListener('visibilitychange', function onceVisible() {
            if (document.visibilityState === 'visible') {
              document.removeEventListener('visibilitychange', onceVisible);
              setLocation("/", { replace: true });
            }
          });
        }
      }
    };
    redirectIfAuthenticated();
  }, [user, setLocation]);
  
  // Listen for login and registration errors
  useEffect(() => {
    // Set up error listener for login
    const onLoginError = (event: CustomEvent) => {
      // Don't log the details to avoid leaking sensitive info
      setLoginError(event.detail?.message || "Failed to login. Please check your credentials.");
    };
    
    // Set up error listener for registration
    const onRegisterError = (event: CustomEvent) => {
      // Don't log the details to avoid leaking sensitive info
      setRegisterError(event.detail?.message || "Failed to create account. Please try again.");
    };
    
    // Add event listeners
    window.addEventListener('auth:login-error', onLoginError as EventListener);
    window.addEventListener('auth:register-error', onRegisterError as EventListener);
    
    // Clean up to avoid memory leaks
    return () => {
      window.removeEventListener('auth:login-error', onLoginError as EventListener);
      window.removeEventListener('auth:register-error', onRegisterError as EventListener);
    };
  }, []);

  // Submit handlers
  const onLoginSubmit = (values: z.infer<typeof loginSchema>) => {
    // Clear previous errors
    setLoginError(null);
    loginMutation.mutate(values);
  };

  const onRegisterSubmit = (values: z.infer<typeof registerSchema>) => {
    // Log validation errors only (no sensitive data)
    if (Object.keys(registerForm.formState.errors).length > 0) {
      console.error("Registration form has validation errors");
      return; // Don't submit if there are validation errors
    }
    
    // Clear previous errors
    setRegisterError(null);
    
    // Submit the registration
    registerMutation.mutate(values);
  };

  // Redirect if already logged in
  if (user) {
    return <Redirect to="/" />;
  }

  return (
    <div className="flex min-h-screen bg-background">
      <div className="flex flex-col justify-center items-center w-full lg:w-1/2 p-6 lg:p-10">
        <div className="w-full max-w-md mb-8 text-center">
          <div className="mx-auto h-12 w-12 rounded-full bg-primary flex items-center justify-center mb-4">
            <span className="text-primary-foreground font-bold text-lg">A</span>
          </div>
          <h1 className="text-3xl font-serif font-semibold mb-2">Project Aletheia</h1>
          <p className="text-muted-foreground">
            Begin your journey of self-discovery, purpose, and growth
          </p>
        </div>
        
        <Tabs 
          value={activeTab} 
          onValueChange={setActiveTab}
          className="w-full max-w-md"
        >
          <TabsList className="grid w-full grid-cols-2 mb-6">
            <TabsTrigger value="login">Login</TabsTrigger>
            <TabsTrigger value="register">Create Account</TabsTrigger>
          </TabsList>
          
          {/* Login Tab */}
          <TabsContent value="login">
            <Card>
              <CardHeader>
                <CardTitle>Welcome back</CardTitle>
                <CardDescription>
                  Enter your credentials to continue your journey
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...loginForm}>
                  <form onSubmit={loginForm.handleSubmit(onLoginSubmit)} className="space-y-4">
                    {loginError && (
                      <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md">
                        {loginError}
                      </div>
                    )}
                    <FormField
                      control={loginForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="Username" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={loginForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full" 
                      disabled={loginMutation.isPending}
                    >
                      {loginMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Logging in...
                        </>
                      ) : (
                        "Login"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
          
          {/* Register Tab */}
          <TabsContent value="register">
            <Card>
              <CardHeader>
                <CardTitle>Create your account</CardTitle>
                <CardDescription>
                  Start your self-discovery journey with Project Aletheia
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...registerForm}>
                  <form onSubmit={registerForm.handleSubmit(onRegisterSubmit)} className="space-y-4">
                    {registerError && (
                      <div className="bg-destructive/15 text-destructive text-sm p-3 rounded-md">
                        {registerError}
                      </div>
                    )}
                    <FormField
                      control={registerForm.control}
                      name="username"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Username</FormLabel>
                          <FormControl>
                            <Input placeholder="Username" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="displayName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Display Name</FormLabel>
                          <FormControl>
                            <Input placeholder="Display Name" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="email"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Email</FormLabel>
                          <FormControl>
                            <Input type="email" placeholder="Email" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="password"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={registerForm.control}
                      name="confirmPassword"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Confirm Password</FormLabel>
                          <FormControl>
                            <Input type="password" placeholder="Confirm Password" {...field} />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <Button 
                      type="submit" 
                      className="w-full"
                      disabled={registerMutation.isPending}
                    >
                      {registerMutation.isPending ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Create Account"
                      )}
                    </Button>
                  </form>
                </Form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
      
      {/* Hero Section - Hidden on mobile */}
      <div className="hidden lg:flex lg:w-1/2 bg-gradient-to-br from-primary to-primary/70 flex-col justify-center items-center text-primary-foreground p-10">
        <div className="max-w-lg mx-auto">
          <h2 className="text-4xl font-serif font-medium mb-6">
            A Digital Guide for Purpose, Connection, and Empowerment
          </h2>
          <p className="text-lg mb-6 opacity-90">
            In the vastness of the universe, love is the one undeniable constant. It is the unifying field, the creative force, the singular truth that gives meaning to all things.
          </p>
          <p className="text-lg mb-8 opacity-90">
            Project Aletheia is built from love and for love, serving as a digital beacon for those navigating the chaos of modern life.
          </p>
          
          <div className="grid grid-cols-2 gap-6">
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <h3 className="font-medium mb-2">Find Your Path</h3>
              <p className="text-sm opacity-90">Discover your passions, strengths, and hidden talents through guided self-reflection.</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <h3 className="font-medium mb-2">AI Mentor & Muse</h3>
              <p className="text-sm opacity-90">Receive personalized guidance drawn from psychology, philosophy, and spirituality.</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <h3 className="font-medium mb-2">Community Support</h3>
              <p className="text-sm opacity-90">Connect with others in a safe, inclusive space where you can learn and grow together.</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
              <h3 className="font-medium mb-2">Gamified Growth</h3>
              <p className="text-sm opacity-90">Complete challenges designed to push you toward self-improvement and purpose.</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
