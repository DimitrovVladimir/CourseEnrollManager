import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import passport from "passport";
import { requireAuth, requireAdmin, hashPassword } from "./auth";
import { db } from "./db";
import { users, schedules, children, teachers, courses, parents } from "@shared/schema";
import { insertUserSchema, insertScheduleSchema } from "@shared/schema";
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

  // Parents routes
  app.get("/api/parents", async (req, res) => {
    try {
      const allParents = await db
        .select({
          id: parents.id,
          name: parents.name,
          phone: parents.phone,
          email: parents.email,
          personalDataConsent: parents.personalDataConsent,
          photographyConsent: parents.photographyConsent,
          createdAt: parents.createdAt,
        })
        .from(parents);

      res.json(allParents);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на родители" });
    }
  });

  // Children routes
  app.get("/api/children", async (req, res) => {
    try {
      const allChildren = await db
        .select({
          id: children.id,
          fullName: children.fullName,
          birthDate: children.birthDate,
          parentId: children.parentId,
          createdAt: children.createdAt,
        })
        .from(children);

      res.json(allChildren);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на деца" });
    }
  });

  // Teachers routes
  app.get("/api/teachers", async (req, res) => {
    try {
      const allTeachers = await db
        .select({
          id: teachers.id,
          name: teachers.name,
          createdAt: teachers.createdAt,
        })
        .from(teachers);

      res.json(allTeachers);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на преподаватели" });
    }
  });

  // Courses routes
  app.get("/api/courses", async (req, res) => {
    try {
      const allCourses = await db
        .select({
          id: courses.id,
          name: courses.name,
          monthlyFee: courses.monthlyFee,
          createdAt: courses.createdAt,
        })
        .from(courses);

      res.json(allCourses);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на курсове" });
    }
  });

  // Schedule routes
  app.get("/api/schedules", async (req, res) => {
    try {
      const allSchedules = await db
        .select({
          id: schedules.id,
          childId: schedules.childId,
          childName: children.fullName,
          teacherId: schedules.teacherId,
          teacherName: teachers.name,
          courseId: schedules.courseId,
          courseName: courses.name,
          dayOfWeek: schedules.dayOfWeek,
          startTime: schedules.startTime,
          endTime: schedules.endTime,
          createdAt: schedules.createdAt,
        })
        .from(schedules)
        .leftJoin(children, eq(schedules.childId, children.id))
        .leftJoin(teachers, eq(schedules.teacherId, teachers.id))
        .leftJoin(courses, eq(schedules.courseId, courses.id));

      // Format times to HH:MM (remove seconds)
      const formattedSchedules = allSchedules.map(schedule => ({
        ...schedule,
        startTime: schedule.startTime?.substring(0, 5) || schedule.startTime,
        endTime: schedule.endTime?.substring(0, 5) || schedule.endTime,
      }));

      res.json(formattedSchedules);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на график" });
    }
  });

  app.post("/api/schedules", async (req, res) => {
    try {
      const validatedData = insertScheduleSchema.parse(req.body);
      
      const [newSchedule] = await db
        .insert(schedules)
        .values(validatedData)
        .returning();

      res.json(newSchedule);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на запис в график" });
    }
  });

  app.delete("/api/schedules/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(schedules)
        .where(eq(schedules.id, id));

      res.json({ message: "Записът е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на запис" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
