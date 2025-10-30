import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import passport from "passport";
import { requireAuth, requireAdmin, hashPassword } from "./auth";
import { db } from "./db";
import { users } from "@shared/schema";
import { insertUserSchema } from "@shared/schema";
import { eq } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  // Authentication routes
  app.post("/api/auth/login", (req, res, next) => {
    passport.authenticate("local", (err: any, user: any, info: any) => {
      if (err) {
        return res.status(500).json({ message: "Грешка при вход" });
      }
      if (!user) {
        return res.status(401).json({ message: info?.message || "Грешно потребителско име или парола" });
      }
      req.logIn(user, (err) => {
        if (err) {
          return res.status(500).json({ message: "Грешка при вход" });
        }
        return res.json({
          id: user.id,
          username: user.username,
          role: user.role,
        });
      });
    })(req, res, next);
  });

  app.post("/api/auth/logout", (req, res) => {
    req.logout((err) => {
      if (err) {
        return res.status(500).json({ message: "Грешка при изход" });
      }
      res.json({ message: "Успешно излязохте" });
    });
  });

  app.get("/api/auth/me", (req, res) => {
    if (req.isAuthenticated()) {
      const user = req.user as any;
      return res.json({
        id: user.id,
        username: user.username,
        role: user.role,
      });
    }
    res.status(401).json({ message: "Не сте влезли в системата" });
  });

  // User management routes (Admin only)
  app.post("/api/users", requireAdmin, async (req, res) => {
    try {
      const { username, password, role } = req.body;
      
      if (!username || !password || !role) {
        return res.status(400).json({ message: "Всички полета са задължителни" });
      }

      if (password.length < 6) {
        return res.status(400).json({ message: "Паролата трябва да е поне 6 символа" });
      }

      if (role !== "admin" && role !== "teacher") {
        return res.status(400).json({ message: "Невалидна роля" });
      }

      // Check if username already exists
      const [existingUser] = await db
        .select()
        .from(users)
        .where(eq(users.username, username))
        .limit(1);

      if (existingUser) {
        return res.status(409).json({ message: "Това потребителско име вече съществува" });
      }
      
      // Hash password before storing
      const passwordHash = hashPassword(password);
      
      const [newUser] = await db
        .insert(users)
        .values({
          username,
          passwordHash,
          role,
        })
        .returning();

      res.json({
        id: newUser.id,
        username: newUser.username,
        role: newUser.role,
      });
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на потребител" });
    }
  });

  app.get("/api/users", requireAdmin, async (req, res) => {
    try {
      const allUsers = await db.select({
        id: users.id,
        username: users.username,
        role: users.role,
        createdAt: users.createdAt,
      }).from(users);
      
      res.json(allUsers);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на потребители" });
    }
  });

  // All other routes require authentication
  app.use("/api/*", requireAuth);

  const httpServer = createServer(app);

  return httpServer;
}
