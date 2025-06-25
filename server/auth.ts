import passport from "passport";
import { Strategy as LocalStrategy } from "passport-local";
import { Express } from "express";
import session from "express-session";
import { scrypt, randomBytes, timingSafeEqual } from "crypto";
import { promisify } from "util";
import { storage } from "./storage";
import { User as SelectUser, User } from "@shared/schema";

declare global {
  namespace Express {
    interface User extends SelectUser {}
  }
}

const scryptAsync = promisify(scrypt);

async function hashPassword(password: string) {
  const salt = randomBytes(16).toString("hex");
  const buf = (await scryptAsync(password, salt, 64)) as Buffer;
  return `${buf.toString("hex")}.${salt}`;
}

async function comparePasswords(supplied: string, stored: string) {
  const [hashed, salt] = stored.split(".");
  const hashedBuf = Buffer.from(hashed, "hex");
  const suppliedBuf = (await scryptAsync(supplied, salt, 64)) as Buffer;
  return timingSafeEqual(hashedBuf, suppliedBuf);
}

export function setupAuth(app: Express) {
  const sessionSettings: session.SessionOptions = {
    secret: process.env.SESSION_SECRET || "aletheia-dev-secret-key",
    resave: false,
    saveUninitialized: false,
    cookie: {
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? 'strict' : 'lax',
      maxAge: 24 * 60 * 60 * 1000, // 24 hours
    },
    store: storage.sessionStore, // Using session store
  };

  app.set("trust proxy", 1);
  app.use(session(sessionSettings));
  app.use(passport.initialize());
  app.use(passport.session());

  passport.use(
    new LocalStrategy(async (username, password, done) => {
      try {
        const user = await storage.getUserByUsername(username);
        if (!user || !(await comparePasswords(password, user.password))) {
          return done(null, false, { message: "Invalid username or password" });
        } else {
          return done(null, user);
        }
      } catch (error) {
        return done(error);
      }
    }),
  );

  passport.serializeUser((user, done) => done(null, user.id));
  passport.deserializeUser(async (id: number, done) => {
    try {
      const user = await storage.getUser(id);
      done(null, user);
    } catch (error) {
      done(error);
    }
  });

  app.post("/api/register", async (req, res, next) => {
    try {
      console.log("Registration request received");
      console.log("Session before registration:", req.session.id);
      
      // Check if username already exists
      const existingUsername = await storage.getUserByUsername(req.body.username);
      if (existingUsername) {
        console.log("Registration failed: Username already taken");
        return res.status(400).json({ message: "Username already taken" });
      }
      
      // Check if email already exists
      const existingEmail = await storage.getUserByEmail(req.body.email);
      if (existingEmail) {
        console.log("Registration failed: Email already registered");
        return res.status(400).json({ message: "Email already registered" });
      }

      console.log("Creating new user in storage");
      const user = await storage.createUser({
        ...req.body,
        password: await hashPassword(req.body.password),
      });
      console.log(`User created successfully (ID: ${user.id})`);

      // Remove password from response
      const { password, ...safeUser } = user;

      console.log("Logging in the new user");
      req.login(user, (err) => {
        if (err) {
          console.error("Login error after registration:", err);
          return next(err);
        }
        console.log("User logged in successfully after registration");
        console.log("Session after login:", req.session.id);
        console.log("Session user:", req.user?.id);
        
        // Ensure cookie is set properly
        if (req.session.cookie) {
          console.log("Cookie settings:", {
            maxAge: req.session.cookie.maxAge,
            secure: req.session.cookie.secure,
            httpOnly: req.session.cookie.httpOnly
          });
        }
        
        // Save session explicitly to ensure it's stored
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
          } else {
            console.log("Session saved successfully");
          }
          res.status(201).json(safeUser);
        });
      });
    } catch (error) {
      console.error("Registration error occurred:", error);
      next(error);
    }
  });

  app.post("/api/login", (req, res, next) => {
    console.log("Login request received");
    console.log("Session details:", req.session.id);
    
    passport.authenticate("local", (err: any, user: SelectUser | undefined, info: { message?: string }) => {
      if (err) {
        console.error("Login authentication error occurred:", err);
        return next(err);
      }
      
      if (!user) {
        console.log("Login failed: Authentication failed:", info?.message);
        return res.status(401).json({ message: info?.message || "Authentication failed" });
      }
      
      console.log("User authenticated successfully, processing login");
      req.login(user, (loginErr) => {
        if (loginErr) {
          console.error("Session creation error during login:", loginErr);
          return next(loginErr);
        }
        
        // Remove password from response
        const { password, ...safeUser } = user;
        console.log(`User logged in successfully (ID: ${user.id})`);
        console.log("Session after login:", req.session.id);
        console.log("Session user:", req.user?.id);
        
        // Set cookie explicitly for extra assurance
        if (req.session.cookie) {
          console.log("Cookie settings:", {
            maxAge: req.session.cookie.maxAge,
            secure: req.session.cookie.secure,
            httpOnly: req.session.cookie.httpOnly
          });
        }
        
        // Save session explicitly to ensure it's stored
        req.session.save((saveErr) => {
          if (saveErr) {
            console.error("Session save error:", saveErr);
            return next(saveErr);
          } else {
            console.log("Session saved successfully");
            res.status(200).json(safeUser);
          }
        });
      });
    })(req, res, next);
  });

  app.post("/api/logout", (req, res, next) => {
    req.logout((err) => {
      if (err) return next(err);
      res.sendStatus(200);
    });
  });

  app.get("/api/user", (req, res) => {
    console.log("GET /api/user - isAuthenticated:", req.isAuthenticated());
    console.log("Session ID:", req.session.id);
    console.log("Session content:", req.session);
    
    if (!req.isAuthenticated()) {
      console.log("Not authenticated, checking session store");
      if (req.session && !req.user) {
        console.log("Session exists but user is not in session");
      }
      return res.sendStatus(401);
    }
    
    console.log("User is authenticated, user data:", { 
      id: req.user?.id, 
      username: req.user?.username,
      subscriptionTier: req.user?.subscriptionTier 
    });
    
    // Remove password from response
    const { password, ...safeUser } = req.user;
    res.json(safeUser);
  });
}
