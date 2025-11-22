import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import passport from "passport";
import { requireAuth, requireAdmin, hashPassword, verifyPassword } from "./auth";
import { db } from "./db";
import { users, schedules, children, teachers, courses, parents, payments, expenses, enrollments, monthlyReports, tasks, deletionRequests, taskCompletionRequests, feedbackMessages, closedMonthlyStatistics, EXPENSE_CATEGORY_METADATA } from "@shared/schema";
import { insertUserSchema, insertScheduleSchema, insertPaymentSchema, insertExpenseSchema, insertChildSchema, insertEnrollmentSchema, insertTeacherSchema, insertParentSchema, insertMonthlyReportSchema, insertTaskSchema, insertDeletionRequestSchema, insertTaskCompletionRequestSchema, insertFeedbackMessageSchema, insertClosedMonthlyStatisticSchema } from "@shared/schema";
import { eq, and, sql } from "drizzle-orm";

export async function registerRoutes(app: Express): Promise<Server> {
  // Check if database needs initialization (no users exist)
  app.get("/api/auth/needs-init", async (req, res) => {
    try {
      const existingUsers = await db.select().from(users).limit(1);
      res.json({ needsInit: existingUsers.length === 0 });
    } catch (error) {
      res.status(500).json({ message: "Грешка при проверка" });
    }
  });

  // Setup production database with full data import (only works if no users exist)
  app.post("/api/setup-production", async (req, res) => {
    try {
      // Security check: only allow if database is empty (no users)
      const existingUsers = await db.select().from(users).limit(1);
      if (existingUsers.length > 0) {
        return res.status(400).json({ 
          message: "Базата данни вече съдържа потребители. Импортът е отказан за сигурност." 
        });
      }

      console.log('🚀 Starting production database import from clean_data_export.sql...');

      // Read and execute the SQL file
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const sqlFilePath = path.join(process.cwd(), 'clean_data_export.sql');
      const sqlContent = await fs.readFile(sqlFilePath, 'utf-8');
      
      // Split into individual INSERT statements
      const statements = sqlContent
        .split('\n')
        .filter(line => line.trim().length > 0 && !line.trim().startsWith('--'))
        .map(line => line.trim().replace(/;$/, ''));
      
      let successCount = 0;
      let errorCount = 0;
      
      // Execute each statement
      for (const statement of statements) {
        try {
          await db.execute(sql.raw(statement));
          successCount++;
        } catch (error: any) {
          console.error(`❌ Error executing statement:`, statement.substring(0, 100), error.message);
          errorCount++;
        }
      }

      console.log(`✅ Production import complete: ${successCount} успешни, ${errorCount} грешки`);
      
      res.json({ 
        message: "Данните са импортирани успешно!",
        success: successCount,
        errors: errorCount
      });
    } catch (error: any) {
      console.error('❌ Production setup error:', error);
      res.status(500).json({ message: error.message || "Грешка при импорт на данни" });
    }
  });

  // Initialize database with default admin user (only works if no users exist)
  app.post("/api/auth/init", async (req, res) => {
    try {
      const existingUsers = await db.select().from(users).limit(1);
      if (existingUsers.length > 0) {
        return res.status(400).json({ message: "Базата данни вече е инициализирана" });
      }

      const adminPasswordHash = hashPassword('@b@kus123');
      await db.insert(users).values({
        username: 'admin',
        passwordHash: adminPasswordHash,
        role: 'admin',
      });

      console.log('✅ Default admin user created via /api/auth/init');
      res.json({ message: "Admin потребителят е създаден успешно" });
    } catch (error: any) {
      console.error('Error creating admin user:', error);
      res.status(500).json({ message: error.message || "Грешка при създаване на admin" });
    }
  });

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
        teacherId: user.teacherId || undefined,
      });
    }
    res.status(401).json({ message: "Не сте влезли в системата" });
  });

  app.patch("/api/auth/password", requireAuth, async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      const user = req.user as any;

      if (!currentPassword || !newPassword) {
        return res.status(400).json({ message: "Всички полета са задължителни" });
      }

      if (newPassword.length < 6) {
        return res.status(400).json({ message: "Новата парола трябва да е поне 6 символа" });
      }

      // Get user from database
      const [dbUser] = await db
        .select()
        .from(users)
        .where(eq(users.id, user.id))
        .limit(1);

      if (!dbUser) {
        return res.status(404).json({ message: "Потребителят не е намерен" });
      }

      // Verify current password
      const isValidPassword = verifyPassword(currentPassword, dbUser.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({ message: "Текущата парола е грешна" });
      }

      // Hash new password
      const newPasswordHash = hashPassword(newPassword);

      // Update password
      await db
        .update(users)
        .set({ passwordHash: newPasswordHash })
        .where(eq(users.id, user.id));

      res.json({ message: "Паролата е сменена успешно" });
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Грешка при смяна на паролата" });
    }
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

  // One-click setup: Create admin + Import all data (ONLY works if DB has NO users - security!)
  // IMPORTANT: This must be BEFORE app.use("/api/*", requireAuth) to work without authentication!
  app.post("/api/setup-production", async (req, res) => {
    try {
      console.log('🚀 Starting production setup...');
      
      // SECURITY: Check if users exist - if YES, refuse to run!
      const existingUsers = await db.select().from(users).limit(1);
      const hasUsers = existingUsers.length > 0;
      
      console.log(`Users in DB: ${hasUsers ? 'YES' : 'NO'}`);
      
      // SECURITY: Only allow setup if database is completely empty (no users)
      if (hasUsers) {
        console.log('⛔ Setup rejected - users already exist');
        return res.status(403).json({ 
          message: "Setup вече е направен. Базата данни вече има потребители." 
        });
      }
      
      // Create admin user
      console.log('Creating admin user...');
      const adminPasswordHash = hashPassword('@b@kus123');
      await db.insert(users).values({
        username: 'admin',
        passwordHash: adminPasswordHash,
        role: 'admin',
      });
      console.log('✅ Admin user created');
      
      // Import data from SQL file
      console.log('Importing data from SQL file...');
      const fs = await import('fs/promises');
      const path = await import('path');
      
      const sqlFilePath = path.join(process.cwd(), 'clean_data_export.sql');
      const sqlContent = await fs.readFile(sqlFilePath, 'utf8');
      
      const statements = sqlContent
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      console.log(`Executing ${statements.length} SQL statements...`);
      
      let imported = 0;
      let skipped = 0;
      
      for (const statement of statements) {
        try {
          await db.execute(sql.raw(statement + ';'));
          imported++;
        } catch (err: any) {
          // Ignore duplicate key errors (data already exists)
          if (err.message?.includes('duplicate') || err.message?.includes('already exists')) {
            skipped++;
          } else {
            console.error('SQL Error:', err.message);
            throw err;
          }
        }
      }
      
      console.log(`✅ Import complete: ${imported} imported, ${skipped} skipped`);
      
      res.json({ 
        message: "Production setup успешен! Влезте с admin/@b@kus123",
        imported,
        skipped
      });
    } catch (error: any) {
      console.error('Setup error:', error);
      res.status(500).json({ message: error.message || "Грешка при setup" });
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

  app.post("/api/parents", async (req, res) => {
    try {
      const parentData = insertParentSchema.parse(req.body);
      
      const [newParent] = await db
        .insert(parents)
        .values(parentData)
        .returning();

      res.status(201).json(newParent);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при добавяне на родител" });
    }
  });

  app.patch("/api/parents/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const parentData = insertParentSchema.partial().parse(req.body);
      
      const [updatedParent] = await db
        .update(parents)
        .set(parentData as any)
        .where(eq(parents.id, id))
        .returning();

      if (!updatedParent) {
        return res.status(404).json({ message: "Родителят не е намерен" });
      }

      res.json(updatedParent);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на родител" });
    }
  });

  app.delete("/api/parents/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(parents)
        .where(eq(parents.id, id));

      res.json({ message: "Родителят е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на родител" });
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
          isTwin: children.isTwin,
          contractNumber: children.contractNumber,
          archived: children.archived,
          createdAt: children.createdAt,
        })
        .from(children)
        .where(eq(children.archived, false));

      res.json(allChildren);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на деца" });
    }
  });

  // Get archived children
  app.get("/api/children/archived", async (req, res) => {
    try {
      const archivedChildren = await db
        .select({
          id: children.id,
          fullName: children.fullName,
          birthDate: children.birthDate,
          parentId: children.parentId,
          isTwin: children.isTwin,
          contractNumber: children.contractNumber,
          archived: children.archived,
          createdAt: children.createdAt,
        })
        .from(children)
        .where(eq(children.archived, true));

      res.json(archivedChildren);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на архивирани деца" });
    }
  });

  app.post("/api/children", async (req, res) => {
    try {
      const validatedData = insertChildSchema.parse(req.body);
      
      const [newChild] = await db
        .insert(children)
        .values(validatedData as any)
        .returning();

      res.json(newChild);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на дете" });
    }
  });

  app.patch("/api/children/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertChildSchema.partial().parse(req.body);
      
      const [updatedChild] = await db
        .update(children)
        .set(validatedData as any)
        .where(eq(children.id, id))
        .returning();

      if (!updatedChild) {
        return res.status(404).json({ message: "Детето не е намерено" });
      }

      res.json(updatedChild);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на дете" });
    }
  });

  app.delete("/api/children/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      // Soft delete - mark as archived instead of deleting
      const [archivedChild] = await db
        .update(children)
        .set({ archived: true })
        .where(eq(children.id, id))
        .returning();

      if (!archivedChild) {
        return res.status(404).json({ message: "Детето не е намерено" });
      }

      res.json(archivedChild);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при архивиране на дете" });
    }
  });

  // Info route - children with parent information
  app.get("/api/info", async (req, res) => {
    try {
      const info = await db
        .select({
          childId: children.id,
          childName: children.fullName,
          contractNumber: children.contractNumber,
          parentId: parents.id,
          parentName: parents.name,
          gsm: parents.phone,
          email: parents.email,
        })
        .from(children)
        .leftJoin(parents, eq(children.parentId, parents.id))
        .where(eq(children.archived, false))
        .orderBy(children.fullName);

      res.json(info);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на информация" });
    }
  });

  // My Children route - for teachers to see their students
  app.get("/api/my-children", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      
      // Only teachers can access this endpoint
      if (user.role !== "teacher") {
        return res.status(403).json({ message: "Достъпът е разрешен само за учители" });
      }
      
      if (!user.teacherId) {
        return res.status(403).json({ message: "Нямате преподавателски профил" });
      }

      // Get unique children taught by this teacher through enrollments
      const myChildren = await db
        .selectDistinctOn([children.id], {
          childId: children.id,
          childName: children.fullName,
          birthDate: children.birthDate,
          contractNumber: children.contractNumber,
          parentId: parents.id,
          parentName: parents.name,
          gsm: parents.phone,
          email: parents.email,
        })
        .from(enrollments)
        .innerJoin(children, eq(enrollments.childId, children.id))
        .leftJoin(parents, eq(children.parentId, parents.id))
        .where(
          and(
            eq(enrollments.teacherId, user.teacherId),
            eq(children.archived, false)
          )
        )
        .orderBy(children.id, children.fullName);

      res.json(myChildren);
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

  app.post("/api/teachers", async (req, res) => {
    try {
      const teacherData = insertTeacherSchema.parse(req.body);
      
      const [newTeacher] = await db
        .insert(teachers)
        .values(teacherData)
        .returning();

      res.status(201).json(newTeacher);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при добавяне на преподавател" });
    }
  });

  app.patch("/api/teachers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const teacherData = insertTeacherSchema.partial().parse(req.body);
      
      const [updatedTeacher] = await db
        .update(teachers)
        .set(teacherData)
        .where(eq(teachers.id, id))
        .returning();

      if (!updatedTeacher) {
        return res.status(404).json({ message: "Преподавателят не е намерен" });
      }

      res.json(updatedTeacher);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на преподавател" });
    }
  });

  app.delete("/api/teachers/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(teachers)
        .where(eq(teachers.id, id));

      res.json({ message: "Преподавателят е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на преподавател" });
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
          certificatePrefix: courses.certificatePrefix,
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
      const user = req.user as any; // May be undefined for anonymous requests
      
      // Build query conditions based on user role (if authenticated)
      const conditions = [];
      if (user?.role === "teacher" && user.teacherId) {
        // Teachers can only see their own schedules
        conditions.push(eq(schedules.teacherId, user.teacherId));
      }
      // Anonymous users and admins see all schedules (no filter)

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
        .leftJoin(courses, eq(schedules.courseId, courses.id))
        .where(conditions.length > 0 ? and(...conditions) : undefined);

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

  app.post("/api/schedules", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      let { childId, teacherId, courseId, dayOfWeek, startTime, endTime, courseStartDate, status } = req.body;
      
      // SECURITY: Teachers can only create schedules for themselves
      if (user.role === "teacher") {
        if (!user.teacherId) {
          return res.status(403).json({ message: "Нямате преподавателски профил" });
        }
        teacherId = user.teacherId; // Override with teacher's own ID
      }
      
      // Check if enrollment already exists for this child-course-teacher combination
      const existingEnrollment = await db
        .select()
        .from(enrollments)
        .where(
          and(
            eq(enrollments.childId, childId),
            eq(enrollments.courseId, courseId),
            eq(enrollments.teacherId, teacherId)
          )
        )
        .limit(1);

      // Create or update enrollment
      if (existingEnrollment.length === 0) {
        await db
          .insert(enrollments)
          .values({
            childId,
            teacherId,
            courseId,
            status: status || "active",
            startedAt: courseStartDate || null,
          });
      } else {
        // Update existing enrollment with new startedAt and status if provided
        const updateData: any = {};
        if (courseStartDate) {
          updateData.startedAt = courseStartDate;
        }
        if (status) {
          updateData.status = status;
        }
        
        if (Object.keys(updateData).length > 0) {
          await db
            .update(enrollments)
            .set(updateData)
            .where(eq(enrollments.id, existingEnrollment[0].id));
        }
      }

      // Create schedule entry
      const scheduleData = insertScheduleSchema.parse({
        childId,
        teacherId,
        courseId,
        dayOfWeek: parseInt(dayOfWeek),
        startTime,
        endTime,
      });
      
      const [newSchedule] = await db
        .insert(schedules)
        .values(scheduleData)
        .returning();

      res.json(newSchedule);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на запис в график" });
    }
  });

  app.delete("/api/schedules/:id", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { id } = req.params;
      
      // SECURITY: Teachers can only delete their own schedules
      if (user.role === "teacher" && user.teacherId) {
        // First check if this schedule belongs to the teacher
        const [schedule] = await db
          .select()
          .from(schedules)
          .where(eq(schedules.id, id))
          .limit(1);
        
        if (!schedule) {
          return res.status(404).json({ message: "Записът не е намерен" });
        }
        
        if (schedule.teacherId !== user.teacherId) {
          return res.status(403).json({ message: "Нямате право да изтриете този запис" });
        }
      }
      
      await db
        .delete(schedules)
        .where(eq(schedules.id, id));

      res.json({ message: "Записът е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на запис" });
    }
  });

  app.post("/api/schedules/group/delete", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { dayOfWeek, startTime, endTime, teacherId, courseId } = req.body;
      
      // SECURITY: Build WHERE clause based on role - teachers scope by authenticated teacherId
      let whereConditions;
      
      if (user.role === "teacher") {
        if (!user.teacherId) {
          return res.status(403).json({ message: "Нямате преподавателски профил" });
        }
        
        // Teachers: scope deletion to their own schedules only (ignore request teacherId)
        const normalizedStartTime = startTime.length === 5 ? `${startTime}:00` : startTime;
        const normalizedEndTime = endTime.length === 5 ? `${endTime}:00` : endTime;
        
        whereConditions = and(
          eq(schedules.dayOfWeek, dayOfWeek),
          eq(schedules.startTime, normalizedStartTime),
          eq(schedules.endTime, normalizedEndTime),
          eq(schedules.teacherId, user.teacherId), // Use authenticated user's teacherId
          eq(schedules.courseId, courseId)
        );
      } else {
        // Admins: use teacherId from request
        const normalizedStartTime = startTime.length === 5 ? `${startTime}:00` : startTime;
        const normalizedEndTime = endTime.length === 5 ? `${endTime}:00` : endTime;
        
        whereConditions = and(
          eq(schedules.dayOfWeek, dayOfWeek),
          eq(schedules.startTime, normalizedStartTime),
          eq(schedules.endTime, normalizedEndTime),
          eq(schedules.teacherId, teacherId),
          eq(schedules.courseId, courseId)
        );
      }
      
      const deletedRows = await db
        .delete(schedules)
        .where(whereConditions)
        .returning();

      if (deletedRows.length === 0) {
        return res.status(404).json({ message: "Групата не е намерена" });
      }

      res.json({ message: "Групата е изтрита успешно", deletedCount: deletedRows.length });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на група" });
    }
  });

  // Enrollments routes
  app.get("/api/enrollments", async (req, res) => {
    try {
      const allEnrollments = await db
        .select({
          id: enrollments.id,
          childId: enrollments.childId,
          courseId: enrollments.courseId,
          teacherId: enrollments.teacherId,
          status: enrollments.status,
          startedAt: enrollments.startedAt,
          enrolledAt: enrollments.enrolledAt,
          completedAt: enrollments.completedAt,
          certificateNumber: enrollments.certificateNumber,
        })
        .from(enrollments);

      res.json(allEnrollments);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на записвания" });
    }
  });

  app.post("/api/enrollments", async (req, res) => {
    try {
      const validatedData = insertEnrollmentSchema.parse(req.body);
      
      const [newEnrollment] = await db
        .insert(enrollments)
        .values(validatedData as any)
        .returning();

      res.json(newEnrollment);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на записване" });
    }
  });

  app.patch("/api/enrollments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      console.log("PATCH /api/enrollments - Request body:", JSON.stringify(req.body, null, 2));
      
      // Convert ISO string dates to Date objects before validation
      const requestBody = { ...req.body };
      if (requestBody.completedAt && typeof requestBody.completedAt === 'string') {
        requestBody.completedAt = new Date(requestBody.completedAt);
      }
      if (requestBody.enrolledAt && typeof requestBody.enrolledAt === 'string') {
        requestBody.enrolledAt = new Date(requestBody.enrolledAt);
      }
      if (requestBody.startedAt && typeof requestBody.startedAt === 'string') {
        requestBody.startedAt = new Date(requestBody.startedAt);
      }
      
      const validatedData = insertEnrollmentSchema.partial().parse(requestBody);
      console.log("PATCH /api/enrollments - Validated data:", JSON.stringify(validatedData, null, 2));
      
      // Automatically set completedAt when status changes to 'completed'
      if (validatedData.status === 'completed' && !validatedData.completedAt) {
        validatedData.completedAt = new Date();
      }
      
      const [updatedEnrollment] = await db
        .update(enrollments)
        .set(validatedData as any)
        .where(eq(enrollments.id, id))
        .returning();

      if (!updatedEnrollment) {
        return res.status(404).json({ message: "Записването не е намерено" });
      }

      res.json(updatedEnrollment);
    } catch (error: any) {
      console.error("PATCH /api/enrollments - Error:", error);
      if (error.errors) {
        console.error("Zod validation errors:", JSON.stringify(error.errors, null, 2));
      }
      res.status(400).json({ message: error.message || "Грешка при редактиране на записване" });
    }
  });

  app.delete("/api/enrollments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(enrollments)
        .where(eq(enrollments.id, id));

      res.json({ message: "Записването е изтрито успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на записване" });
    }
  });

  // Payments routes
  app.get("/api/payments", async (req, res) => {
    try {
      const allPayments = await db
        .select({
          id: payments.id,
          childId: payments.childId,
          childName: children.fullName,
          courseId: payments.courseId,
          courseName: courses.name,
          month: payments.month,
          year: payments.year,
          amountBGN: payments.amountBGN,
          amountEUR: payments.amountEUR,
          paymentType: payments.paymentType,
          includesTextbooks: payments.includesTextbooks,
          paidAt: payments.paidAt,
          notes: payments.notes,
          createdAt: payments.createdAt,
        })
        .from(payments)
        .leftJoin(children, eq(payments.childId, children.id))
        .leftJoin(courses, eq(payments.courseId, courses.id))
        .orderBy(payments.paidAt);

      res.json(allPayments);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на плащания" });
    }
  });

  app.post("/api/payments", async (req, res) => {
    try {
      const validatedData = insertPaymentSchema.parse(req.body);
      
      const [newPayment] = await db
        .insert(payments)
        .values(validatedData as any)
        .returning();

      await db.insert(feedbackMessages).values({
        paymentId: newPayment.id,
        childId: newPayment.childId,
        courseId: newPayment.courseId,
        month: newPayment.month,
        year: newPayment.year,
        amountBGN: newPayment.amountBGN,
        amountEUR: newPayment.amountEUR,
        paymentType: newPayment.paymentType,
        paidAt: newPayment.paidAt,
        status: "pending",
      } as any);

      res.json(newPayment);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на плащане" });
    }
  });

  app.patch("/api/payments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertPaymentSchema.partial().parse(req.body);
      
      const [updatedPayment] = await db
        .update(payments)
        .set(validatedData as any)
        .where(eq(payments.id, id))
        .returning();

      if (!updatedPayment) {
        return res.status(404).json({ message: "Плащането не е намерено" });
      }

      res.json(updatedPayment);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на плащане" });
    }
  });

  app.delete("/api/payments/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(payments)
        .where(eq(payments.id, id));

      res.json({ message: "Плащането е изтрито успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на плащане" });
    }
  });

  app.get("/api/feedback-messages", requireAuth, async (req, res) => {
    try {
      const allMessages = await db
        .select({
          id: feedbackMessages.id,
          paymentId: feedbackMessages.paymentId,
          childId: feedbackMessages.childId,
          childName: children.fullName,
          courseId: feedbackMessages.courseId,
          courseName: courses.name,
          month: feedbackMessages.month,
          year: feedbackMessages.year,
          amountBGN: feedbackMessages.amountBGN,
          amountEUR: feedbackMessages.amountEUR,
          paymentType: feedbackMessages.paymentType,
          paidAt: feedbackMessages.paidAt,
          status: feedbackMessages.status,
          sentAt: feedbackMessages.sentAt,
          createdAt: feedbackMessages.createdAt,
        })
        .from(feedbackMessages)
        .leftJoin(children, eq(feedbackMessages.childId, children.id))
        .leftJoin(courses, eq(feedbackMessages.courseId, courses.id))
        .orderBy(feedbackMessages.createdAt);

      res.json(allMessages);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на съобщения" });
    }
  });

  app.post("/api/feedback-messages/:id/send", requireAuth, async (req, res) => {
    try {
      const { id } = req.params;
      
      const [updatedMessage] = await db
        .update(feedbackMessages)
        .set({ 
          status: "sent",
          sentAt: new Date(),
        } as any)
        .where(eq(feedbackMessages.id, id))
        .returning();

      if (!updatedMessage) {
        return res.status(404).json({ message: "Съобщението не е намерено" });
      }

      res.json(updatedMessage);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изпращане на съобщение" });
    }
  });

  // Expenses routes (Admin only)
  app.get("/api/expenses", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { month, year } = req.query;
      
      let query = db.select().from(expenses);
      
      if (month && year) {
        query = query.where(
          and(
            eq(expenses.month, parseInt(month as string)),
            eq(expenses.year, parseInt(year as string))
          )
        ) as any;
      }
      
      const allExpenses = await query.orderBy(expenses.expenseDate);

      res.json(allExpenses);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на разходи" });
    }
  });

  app.post("/api/expenses", requireAuth, requireAdmin, async (req, res) => {
    try {
      const validatedData = insertExpenseSchema.parse(req.body);
      
      const [newExpense] = await db
        .insert(expenses)
        .values(validatedData as any)
        .returning();

      res.json(newExpense);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на разход" });
    }
  });

  app.delete("/api/expenses/:id", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(expenses)
        .where(eq(expenses.id, id));

      res.json({ message: "Разходът е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на разход" });
    }
  });

  // Statistics route (Admin only)
  app.get("/api/statistics", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { month, year } = req.query;
      
      if (!month || !year) {
        return res.status(400).json({ message: "Месец и година са задължителни" });
      }

      const selectedMonth = parseInt(month as string);
      const selectedYear = parseInt(year as string);

      // Check if month is closed
      const [closedMonth] = await db
        .select()
        .from(closedMonthlyStatistics)
        .where(
          and(
            eq(closedMonthlyStatistics.month, selectedMonth),
            eq(closedMonthlyStatistics.year, selectedYear)
          )
        )
        .limit(1);

      // If month is closed, return archived data
      if (closedMonth) {
        return res.json({
          isClosed: true,
          closedAt: closedMonth.closedAt,
          monthName: closedMonth.monthName,
          income: {
            total: parseFloat(closedMonth.totalIncome),
            payments: closedMonth.paymentsCount,
          },
          expenses: {
            salaries: parseFloat(closedMonth.totalSalaries),
            fixed: {
              total: parseFloat(closedMonth.totalFixedExpenses),
              rent: parseFloat(closedMonth.rent),
              franchise: parseFloat(closedMonth.franchise),
              socialSecurity: parseFloat(closedMonth.socialSecurity),
              accounting: parseFloat(closedMonth.accounting),
              teacherCount: closedMonth.teacherCount,
            },
            manual: {
              total: parseFloat(closedMonth.totalManualExpenses),
              byCategory: Object.fromEntries(
                EXPENSE_CATEGORY_METADATA.map(meta => [
                  meta.label,
                  parseFloat((closedMonth as any)[meta.column] || "0")
                ])
              ),
            },
            total: parseFloat(closedMonth.totalSalaries) + parseFloat(closedMonth.totalFixedExpenses) + parseFloat(closedMonth.totalManualExpenses),
          },
          netProfit: parseFloat(closedMonth.netProfit),
        });
      }

      // Get all payments for the selected month
      const monthlyPayments = await db
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.month, selectedMonth),
            eq(payments.year, selectedYear)
          )
        );

      // Calculate total income
      const totalIncome = monthlyPayments.reduce((sum, payment) => {
        return sum + parseFloat(payment.amountBGN);
      }, 0);

      // Get all enrollments for salary calculation
      const allEnrollments = await db
        .select({
          id: enrollments.id,
          childId: enrollments.childId,
          teacherId: enrollments.teacherId,
          status: enrollments.status,
          startedAt: enrollments.startedAt,
          enrolledAt: enrollments.enrolledAt,
          completedAt: enrollments.completedAt,
        })
        .from(enrollments);

      const allTeachers = await db
        .select()
        .from(teachers);

      // Helper to check if enrollment is active for this month
      const isActiveForMonth = (enrollment: typeof allEnrollments[0]) => {
        if (enrollment.status !== 'active') return false;
        
        // Last day of the reporting month
        const lastDayOfMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        const reportEndDate = new Date(selectedYear, selectedMonth - 1, lastDayOfMonth);
        
        // Enrollment must have started by the end of the reporting month
        if (enrollment.startedAt) {
          const startDate = new Date(enrollment.startedAt);
          if (startDate > reportEndDate) return false;
        }
        
        // If completed, must be completed AFTER the reporting month
        if (enrollment.completedAt) {
          const completedDate = new Date(enrollment.completedAt);
          if (completedDate <= reportEndDate) return false;
        }
        
        return true;
      };

      // Calculate total salaries based on active enrollments for this month
      let totalSalaries = 0;
      const teacherSalaries: { teacherId: string; salary: number; contractType: string; civilInsuranceRate: string | null }[] = [];
      
      allTeachers.forEach(teacher => {
        const teacherEnrollments = allEnrollments.filter(
          e => e.teacherId === teacher.id && isActiveForMonth(e)
        );
        const uniqueChildIds = new Set(teacherEnrollments.map(e => e.childId));
        const studentCount = uniqueChildIds.size;
        const ratePerChild = teacher.name.toLowerCase().trim() === "детската градина" ? 23 : 50;
        const salary = studentCount * ratePerChild;
        totalSalaries += salary;
        
        teacherSalaries.push({
          teacherId: teacher.id,
          salary,
          contractType: teacher.contractType || "permanent",
          civilInsuranceRate: teacher.civilInsuranceRate,
        });
      });

      // Calculate social security based on contract types
      let totalSocialSecurity = 0;
      teacherSalaries.forEach(ts => {
        if (ts.contractType === "permanent") {
          // Fixed rate for permanent contracts
          totalSocialSecurity += 600;
        } else if (ts.contractType === "civil" && ts.civilInsuranceRate) {
          // Percentage of salary for civil contracts
          const rate = parseFloat(ts.civilInsuranceRate) / 100;
          totalSocialSecurity += ts.salary * rate;
        }
        // "none" contract type = no insurance (0)
      });

      // Fixed monthly expenses
      const teacherCount = allTeachers.length;
      const fixedExpenses = {
        rent: 791,
        franchise: 420,
        socialSecurity: totalSocialSecurity,
        accounting: 150,
      };

      const totalFixedExpenses = 
        fixedExpenses.rent +
        fixedExpenses.franchise +
        fixedExpenses.socialSecurity +
        fixedExpenses.accounting;

      // Get manual expenses for the selected month
      const manualExpenses = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.month, selectedMonth),
            eq(expenses.year, selectedYear)
          )
        );

      const totalManualExpenses = manualExpenses.reduce((sum, expense) => {
        return sum + parseFloat(expense.amount);
      }, 0);

      // Total expenses
      const totalExpenses = totalSalaries + totalFixedExpenses + totalManualExpenses;

      // Net profit
      const netProfit = totalIncome - totalExpenses;

      // Calculate manual expenses by category using metadata
      const expensesByCategoryLive: Record<string, number> = {};
      EXPENSE_CATEGORY_METADATA.forEach(meta => {
        expensesByCategoryLive[meta.label] = 0;
      });

      manualExpenses.forEach(expense => {
        const amount = parseFloat(expense.amount);
        if (expensesByCategoryLive.hasOwnProperty(expense.category)) {
          expensesByCategoryLive[expense.category] += amount;
        }
      });

      res.json({
        isClosed: false,
        income: {
          total: totalIncome,
          payments: monthlyPayments.length,
        },
        expenses: {
          salaries: totalSalaries,
          fixed: {
            total: totalFixedExpenses,
            rent: fixedExpenses.rent,
            franchise: fixedExpenses.franchise,
            socialSecurity: fixedExpenses.socialSecurity,
            accounting: fixedExpenses.accounting,
            teacherCount,
          },
          manual: {
            total: totalManualExpenses,
            items: manualExpenses,
            byCategory: expensesByCategoryLive,
          },
          total: totalExpenses,
        },
        netProfit,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на статистика" });
    }
  });

  // Close month route (Admin only)
  app.post("/api/close-month", requireAuth, requireAdmin, async (req, res) => {
    try {
      const { month, year } = req.body;
      const user = req.user as any;
      
      if (!month || !year) {
        return res.status(400).json({ message: "Месец и година са задължителни" });
      }

      const selectedMonth = parseInt(month);
      const selectedYear = parseInt(year);

      // Check if already closed
      const [existing] = await db
        .select()
        .from(closedMonthlyStatistics)
        .where(
          and(
            eq(closedMonthlyStatistics.month, selectedMonth),
            eq(closedMonthlyStatistics.year, selectedYear)
          )
        )
        .limit(1);

      if (existing) {
        return res.status(400).json({ message: "Този месец вече е затворен" });
      }

      // Calculate statistics (same logic as GET /api/statistics)
      const monthlyPayments = await db
        .select()
        .from(payments)
        .where(
          and(
            eq(payments.month, selectedMonth),
            eq(payments.year, selectedYear)
          )
        );

      const totalIncome = monthlyPayments.reduce((sum, payment) => {
        return sum + parseFloat(payment.amountBGN);
      }, 0);

      const allEnrollments = await db
        .select({
          id: enrollments.id,
          childId: enrollments.childId,
          teacherId: enrollments.teacherId,
          status: enrollments.status,
          startedAt: enrollments.startedAt,
          enrolledAt: enrollments.enrolledAt,
          completedAt: enrollments.completedAt,
        })
        .from(enrollments);

      const allTeachers = await db
        .select()
        .from(teachers);

      const isActiveForMonth = (enrollment: typeof allEnrollments[0]) => {
        if (enrollment.status !== 'active') return false;
        const lastDayOfMonth = new Date(selectedYear, selectedMonth, 0).getDate();
        const reportEndDate = new Date(selectedYear, selectedMonth - 1, lastDayOfMonth);
        if (enrollment.startedAt) {
          const startDate = new Date(enrollment.startedAt);
          if (startDate > reportEndDate) return false;
        }
        if (enrollment.completedAt) {
          const completedDate = new Date(enrollment.completedAt);
          if (completedDate <= reportEndDate) return false;
        }
        return true;
      };

      let totalSalaries = 0;
      const teacherSalaries: { teacherId: string; salary: number; contractType: string; civilInsuranceRate: string | null }[] = [];
      
      allTeachers.forEach(teacher => {
        const teacherEnrollments = allEnrollments.filter(
          e => e.teacherId === teacher.id && isActiveForMonth(e)
        );
        const uniqueChildIds = new Set(teacherEnrollments.map(e => e.childId));
        const studentCount = uniqueChildIds.size;
        const ratePerChild = teacher.name.toLowerCase().trim() === "детската градина" ? 23 : 50;
        const salary = studentCount * ratePerChild;
        totalSalaries += salary;
        
        teacherSalaries.push({
          teacherId: teacher.id,
          salary,
          contractType: teacher.contractType || "permanent",
          civilInsuranceRate: teacher.civilInsuranceRate,
        });
      });

      // Calculate social security based on contract types
      let totalSocialSecurity = 0;
      teacherSalaries.forEach(ts => {
        if (ts.contractType === "permanent") {
          totalSocialSecurity += 600;
        } else if (ts.contractType === "civil" && ts.civilInsuranceRate) {
          const rate = parseFloat(ts.civilInsuranceRate) / 100;
          totalSocialSecurity += ts.salary * rate;
        }
      });

      const teacherCount = allTeachers.length;
      const fixedExpenses = {
        rent: 791,
        franchise: 420,
        socialSecurity: totalSocialSecurity,
        accounting: 150,
      };

      const totalFixedExpenses = 
        fixedExpenses.rent +
        fixedExpenses.franchise +
        fixedExpenses.socialSecurity +
        fixedExpenses.accounting;

      const manualExpenses = await db
        .select()
        .from(expenses)
        .where(
          and(
            eq(expenses.month, selectedMonth),
            eq(expenses.year, selectedYear)
          )
        );

      const totalManualExpenses = manualExpenses.reduce((sum, expense) => {
        return sum + parseFloat(expense.amount);
      }, 0);

      // Calculate expenses by category using metadata
      const expensesByCategory: Record<string, number> = {};
      EXPENSE_CATEGORY_METADATA.forEach(meta => {
        expensesByCategory[meta.column] = 0;
      });

      manualExpenses.forEach(expense => {
        const amount = parseFloat(expense.amount);
        const categoryMeta = EXPENSE_CATEGORY_METADATA.find(m => m.label === expense.category);
        if (categoryMeta) {
          expensesByCategory[categoryMeta.column] += amount;
        }
      });

      const totalExpenses = totalSalaries + totalFixedExpenses + totalManualExpenses;
      const netProfit = totalIncome - totalExpenses;

      // Month names in Bulgarian
      const monthNames = [
        "Януари", "Февруари", "Март", "Април", "Май", "Юни",
        "Юли", "Август", "Септември", "Октомври", "Ноември", "Декември"
      ];
      const monthName = `${monthNames[selectedMonth - 1]} ${selectedYear}`;

      // Build expense category values dynamically from metadata
      const categoryValues: any = {};
      EXPENSE_CATEGORY_METADATA.forEach(meta => {
        categoryValues[meta.column] = expensesByCategory[meta.column].toString();
      });

      // Save closed month statistics
      const [closedStat] = await db
        .insert(closedMonthlyStatistics)
        .values({
          month: selectedMonth,
          year: selectedYear,
          monthName,
          totalIncome: totalIncome.toString(),
          paymentsCount: monthlyPayments.length,
          totalSalaries: totalSalaries.toString(),
          totalFixedExpenses: totalFixedExpenses.toString(),
          totalManualExpenses: totalManualExpenses.toString(),
          ...categoryValues,
          rent: fixedExpenses.rent.toString(),
          franchise: fixedExpenses.franchise.toString(),
          socialSecurity: fixedExpenses.socialSecurity.toString(),
          accounting: fixedExpenses.accounting.toString(),
          teacherCount,
          netProfit: netProfit.toString(),
          closedByUserId: user.id,
        })
        .returning();

      res.json({ 
        message: `Месец ${monthName} беше успешно затворен`,
        closedStatistic: closedStat,
      });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при затваряне на месец" });
    }
  });

  // Reopen closed month route (Admin only)
  app.delete("/api/closed-statistics/:month/:year", requireAuth, requireAdmin, async (req, res) => {
    try {
      const month = parseInt(req.params.month);
      const year = parseInt(req.params.year);

      await db
        .delete(closedMonthlyStatistics)
        .where(
          and(
            eq(closedMonthlyStatistics.month, month),
            eq(closedMonthlyStatistics.year, year)
          )
        );

      res.json({ message: "Месецът беше успешно отворен за редакция" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при отваряне на месец" });
    }
  });

  // Helper function to calculate monthly report statistics
  async function calculateReportStatistics(month: number, year: number) {
    // Get all enrollments for the specified month
    const allEnrollments = await db
      .select({
        id: enrollments.id,
        childId: enrollments.childId,
        courseId: enrollments.courseId,
        status: enrollments.status,
        startedAt: enrollments.startedAt,
        enrolledAt: enrollments.enrolledAt,
        completedAt: enrollments.completedAt,
      })
      .from(enrollments)
      .leftJoin(courses, eq(enrollments.courseId, courses.id));

    const allCourses = await db.select().from(courses);
    
    // Helper to find course by name
    const findCourseByName = (name: string) => allCourses.find(c => c.name === name);
    
    // Helper to check if enrollment is new this month
    const isNewThisMonth = (enrolledAt: Date) => {
      const enrollDate = new Date(enrolledAt);
      return enrollDate.getMonth() + 1 === month && enrollDate.getFullYear() === year;
    };
    
    // Helper to check if enrollment should be counted for this month
    // An enrollment is counted if it's active, started by month-end, and not completed during or before the month
    const shouldCountEnrollment = (enrollment: typeof allEnrollments[0]) => {
      if (enrollment.status !== 'active') return false;
      
      // Get last day of the reporting month
      const lastDayOfMonth = new Date(year, month, 0).getDate();
      
      // Helper to extract date only (YYYY-MM-DD) for comparison
      const getDateOnly = (d: Date) => {
        const date = new Date(d);
        return new Date(date.getFullYear(), date.getMonth(), date.getDate());
      };
      
      const reportEndDateOnly = new Date(year, month - 1, lastDayOfMonth);
      
      // Enrollment must have started by the end of the reporting month
      if (enrollment.startedAt) {
        const startDateOnly = getDateOnly(new Date(enrollment.startedAt));
        if (startDateOnly > reportEndDateOnly) return false;
      }
      
      // If completed, must be completed AFTER the reporting month
      if (enrollment.completedAt) {
        const completedDateOnly = getDateOnly(new Date(enrollment.completedAt));
        if (completedDateOnly <= reportEndDateOnly) return false;
      }
      
      return true;
    };
    
    // Count enrollments by course
    const stats = {
      totalChildren: 0,
      totalCourseS: 0,
      totalCourseM: 0,
      totalCourseA: 0,
      totalCourseR: 0,
      totalCourseY: 0,
      totalCourseT: 0,
      newSpeedReading: 0,
      totalSpeedReading: 0,
      newFinancialLiteracy: 0,
      totalFinancialLiteracy: 0,
      newBeautifulHandwriting: 0,
      totalBeautifulHandwriting: 0,
      newFascinatingMath: 0,
      totalFascinatingMath: 0,
      totalA1: 0,
      totalA2: 0,
      totalReadingLittleFriends: 0,
    };
    
    for (const enrollment of allEnrollments) {
      if (!shouldCountEnrollment(enrollment)) continue;
      
      // Count this enrollment towards total
      stats.totalChildren++;
      
      const course = allCourses.find(c => c.id === enrollment.courseId);
      if (!course) continue;
      
      const isNew = enrollment.enrolledAt && isNewThisMonth(enrollment.enrolledAt);
      
      switch (course.name) {
        case 'S':
          stats.totalCourseS++;
          break;
        case 'M':
          stats.totalCourseM++;
          break;
        case 'A':
          stats.totalCourseA++;
          break;
        case 'R':
          stats.totalCourseR++;
          break;
        case 'Y':
          stats.totalCourseY++;
          break;
        case 'T':
          stats.totalCourseT++;
          break;
        case 'Бързо четене':
          stats.totalSpeedReading++;
          if (isNew) stats.newSpeedReading++;
          break;
        case 'Финансова грамотност':
          stats.totalFinancialLiteracy++;
          if (isNew) stats.newFinancialLiteracy++;
          break;
        case 'Красив почерк':
          stats.totalBeautifulHandwriting++;
          if (isNew) stats.newBeautifulHandwriting++;
          break;
        case 'Sm1':
        case 'Sm2':
          stats.totalFascinatingMath++;
          if (isNew) stats.newFascinatingMath++;
          break;
        case 'A1':
          stats.totalA1++;
          break;
        case 'A2':
          stats.totalA2++;
          break;
        case 'Четене малки приятели':
          stats.totalReadingLittleFriends++;
          break;
      }
    }
    
    return stats;
  }

  // Monthly Reports routes
  app.get("/api/reports", async (req, res) => {
    try {
      const allReports = await db
        .select()
        .from(monthlyReports)
        .orderBy(monthlyReports.year, monthlyReports.month);

      res.json(allReports);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на отчети" });
    }
  });

  app.get("/api/reports/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      const [report] = await db
        .select()
        .from(monthlyReports)
        .where(eq(monthlyReports.id, id))
        .limit(1);

      if (!report) {
        return res.status(404).json({ message: "Отчетът не е намерен" });
      }

      res.json(report);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на отчет" });
    }
  });

  app.post("/api/reports", async (req, res) => {
    try {
      const validatedData = insertMonthlyReportSchema.parse(req.body);
      
      // Calculate automatic statistics
      const stats = await calculateReportStatistics(validatedData.month, validatedData.year);
      
      const [newReport] = await db
        .insert(monthlyReports)
        .values({
          ...validatedData,
          ...stats,
        } as any)
        .returning();

      res.json(newReport);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на отчет" });
    }
  });

  app.patch("/api/reports/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const validatedData = insertMonthlyReportSchema.partial().parse(req.body);
      
      // Get current report to get month/year
      const [currentReport] = await db
        .select()
        .from(monthlyReports)
        .where(eq(monthlyReports.id, id))
        .limit(1);
      
      if (!currentReport) {
        return res.status(404).json({ message: "Отчетът не е намерен" });
      }
      
      // Recalculate statistics with current month/year
      const stats = await calculateReportStatistics(
        validatedData.month ?? currentReport.month,
        validatedData.year ?? currentReport.year
      );
      
      const [updatedReport] = await db
        .update(monthlyReports)
        .set({
          ...validatedData,
          ...stats,
          updatedAt: new Date(),
        } as any)
        .where(eq(monthlyReports.id, id))
        .returning();

      res.json(updatedReport);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на отчет" });
    }
  });

  app.delete("/api/reports/:id", async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(monthlyReports)
        .where(eq(monthlyReports.id, id));

      res.json({ message: "Отчетът е изтрит успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на отчет" });
    }
  });

  // Tasks routes
  app.get("/api/tasks", async (req, res) => {
    try {
      const user = req.user as any;
      const { teacherId } = req.query;
      
      // If teacher, only show their tasks
      // If admin, show all tasks or filter by teacherId
      let query = db
        .select({
          id: tasks.id,
          teacherId: tasks.teacherId,
          teacherName: teachers.name,
          title: tasks.title,
          description: tasks.description,
          priority: tasks.priority,
          status: tasks.status,
          deadline: tasks.deadline,
          createdAt: tasks.createdAt,
        })
        .from(tasks)
        .leftJoin(teachers, eq(tasks.teacherId, teachers.id));
      
      // Apply filters based on role
      if (user.role === 'teacher') {
        // Find teacher by user ID (case-insensitive comparison)
        const [teacher] = await db
          .select()
          .from(teachers)
          .where(sql`LOWER(${teachers.name}) = LOWER(${user.username})`)
          .limit(1);
        
        if (teacher) {
          const allTasks = await query.where(eq(tasks.teacherId, teacher.id));
          return res.json(allTasks);
        }
        return res.json([]);
      }
      
      // Admin can filter by teacherId or see all
      if (teacherId && typeof teacherId === 'string') {
        const allTasks = await query.where(eq(tasks.teacherId, teacherId));
        return res.json(allTasks);
      }
      
      const allTasks = await query;
      res.json(allTasks);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на задачи" });
    }
  });

  app.post("/api/tasks", requireAdmin, async (req, res) => {
    try {
      const validatedData = insertTaskSchema.parse(req.body);
      
      const [newTask] = await db
        .insert(tasks)
        .values(validatedData as any)
        .returning();

      res.json(newTask);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на задача" });
    }
  });

  app.patch("/api/tasks/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user as any;
      const validatedData = insertTaskSchema.partial().parse(req.body);
      
      // Teachers can only update status of their own tasks (but not to completed)
      if (user.role === 'teacher') {
        const [task] = await db
          .select()
          .from(tasks)
          .where(eq(tasks.id, id))
          .limit(1);
        
        if (!task) {
          return res.status(404).json({ message: "Задачата не е намерена" });
        }
        
        const [teacher] = await db
          .select()
          .from(teachers)
          .where(sql`LOWER(${teachers.name}) = LOWER(${user.username})`)
          .limit(1);
        
        if (!teacher || task.teacherId !== teacher.id) {
          return res.status(403).json({ message: "Нямате права да редактирате тази задача" });
        }
        
        // Teachers cannot directly mark as completed
        if (validatedData.status === 'completed') {
          return res.status(403).json({ message: "Не можете директно да завършите задача. Подайте заявка за завършване." });
        }
        
        // Teachers can only update status (to pending or in_progress)
        const [updatedTask] = await db
          .update(tasks)
          .set({ status: validatedData.status } as any)
          .where(eq(tasks.id, id))
          .returning();
        
        return res.json(updatedTask);
      }
      
      // Admin can update everything
      const [updatedTask] = await db
        .update(tasks)
        .set(validatedData as any)
        .where(eq(tasks.id, id))
        .returning();

      res.json(updatedTask);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при редактиране на задача" });
    }
  });

  app.delete("/api/tasks/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      
      await db
        .delete(tasks)
        .where(eq(tasks.id, id));

      res.json({ message: "Задачата е изтрита успешно" });
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при изтриване на задача" });
    }
  });

  // Task Completion Requests routes
  app.post("/api/task-completion-requests", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const { taskId, reason } = req.body;
      
      // Find teacher by username
      const [teacher] = await db
        .select()
        .from(teachers)
        .where(sql`LOWER(${teachers.name}) = LOWER(${user.username})`)
        .limit(1);
      
      if (!teacher) {
        return res.status(404).json({ message: "Преподавател не е намерен" });
      }
      
      // Verify task belongs to teacher
      const [task] = await db
        .select()
        .from(tasks)
        .where(eq(tasks.id, taskId))
        .limit(1);
      
      if (!task) {
        return res.status(404).json({ message: "Задачата не е намерена" });
      }
      
      if (task.teacherId !== teacher.id) {
        return res.status(403).json({ message: "Нямате права за тази задача" });
      }
      
      const validatedData = insertTaskCompletionRequestSchema.parse({
        taskId,
        teacherId: teacher.id,
        reason,
        status: "pending",
      });

      const [newRequest] = await db
        .insert(taskCompletionRequests)
        .values(validatedData as any)
        .returning();

      res.json(newRequest);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на заявка за завършване" });
    }
  });

  app.get("/api/task-completion-requests", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;

      if (user.role === "admin") {
        // Admin sees all requests with task and teacher details
        const requests = await db
          .select({
            id: taskCompletionRequests.id,
            taskId: taskCompletionRequests.taskId,
            taskTitle: tasks.title,
            requestedBy: teachers.name,
            reason: taskCompletionRequests.reason,
            status: taskCompletionRequests.status,
            requestedAt: taskCompletionRequests.requestedAt,
            resolvedAt: taskCompletionRequests.resolvedAt,
            resolvedBy: taskCompletionRequests.resolvedBy,
          })
          .from(taskCompletionRequests)
          .leftJoin(tasks, eq(taskCompletionRequests.taskId, tasks.id))
          .leftJoin(teachers, eq(taskCompletionRequests.teacherId, teachers.id));
        
        return res.json(requests);
      } else {
        // Teachers see only their own requests
        const [teacher] = await db
          .select()
          .from(teachers)
          .where(sql`LOWER(${teachers.name}) = LOWER(${user.username})`)
          .limit(1);
        
        if (!teacher) {
          return res.json([]);
        }
        
        const requests = await db
          .select({
            id: taskCompletionRequests.id,
            taskId: taskCompletionRequests.taskId,
            taskTitle: tasks.title,
            requestedBy: teachers.name,
            reason: taskCompletionRequests.reason,
            status: taskCompletionRequests.status,
            requestedAt: taskCompletionRequests.requestedAt,
            resolvedAt: taskCompletionRequests.resolvedAt,
            resolvedBy: taskCompletionRequests.resolvedBy,
          })
          .from(taskCompletionRequests)
          .leftJoin(tasks, eq(taskCompletionRequests.taskId, tasks.id))
          .leftJoin(teachers, eq(taskCompletionRequests.teacherId, teachers.id))
          .where(eq(taskCompletionRequests.teacherId, teacher.id));
        
        return res.json(requests);
      }
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при зареждане на заявки за завършване" });
    }
  });

  app.patch("/api/task-completion-requests/:id/approve", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user as any;
      
      const [request] = await db
        .select()
        .from(taskCompletionRequests)
        .where(eq(taskCompletionRequests.id, id))
        .limit(1);
      
      if (!request) {
        return res.status(404).json({ message: "Заявката не е намерена" });
      }
      
      if (request.status !== "pending") {
        return res.status(400).json({ message: "Заявката вече е обработена" });
      }
      
      // Update task status to completed
      await db
        .update(tasks)
        .set({ status: "completed" })
        .where(eq(tasks.id, request.taskId));
      
      // Update request status
      const [updatedRequest] = await db
        .update(taskCompletionRequests)
        .set({
          status: "approved",
          resolvedAt: new Date(),
          resolvedBy: user.username,
        } as any)
        .where(eq(taskCompletionRequests.id, id))
        .returning();

      res.json(updatedRequest);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при одобряване на заявка" });
    }
  });

  app.patch("/api/task-completion-requests/:id/reject", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const user = req.user as any;
      
      const [request] = await db
        .select()
        .from(taskCompletionRequests)
        .where(eq(taskCompletionRequests.id, id))
        .limit(1);
      
      if (!request) {
        return res.status(404).json({ message: "Заявката не е намерена" });
      }
      
      if (request.status !== "pending") {
        return res.status(400).json({ message: "Заявката вече е обработена" });
      }
      
      // Update request status only (don't change task)
      const [updatedRequest] = await db
        .update(taskCompletionRequests)
        .set({
          status: "rejected",
          resolvedAt: new Date(),
          resolvedBy: user.username,
        } as any)
        .where(eq(taskCompletionRequests.id, id))
        .returning();

      res.json(updatedRequest);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при отхвърляне на заявка" });
    }
  });

  // Deletion Requests routes
  app.post("/api/deletion-requests", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;
      const validatedData = insertDeletionRequestSchema.parse({
        ...req.body,
        requestedBy: user.username,
        status: "pending",
      });

      const [newRequest] = await db
        .insert(deletionRequests)
        .values(validatedData as any)
        .returning();

      res.json(newRequest);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при създаване на заявка за изтриване" });
    }
  });

  app.get("/api/deletion-requests", requireAuth, async (req, res) => {
    try {
      const user = req.user as any;

      let requests;
      if (user.role === "admin") {
        requests = await db.select().from(deletionRequests);
      } else {
        requests = await db
          .select()
          .from(deletionRequests)
          .where(eq(deletionRequests.requestedBy, user.username));
      }

      res.json(requests);
    } catch (error: any) {
      res.status(500).json({ message: "Грешка при извличане на заявки за изтриване" });
    }
  });

  app.patch("/api/deletion-requests/:id", requireAdmin, async (req, res) => {
    try {
      const { id } = req.params;
      const { status } = req.body;
      const user = req.user as any;

      if (!status || !["approved", "rejected"].includes(status)) {
        return res.status(400).json({ message: "Невалиден статус" });
      }

      // Get the deletion request
      const [request] = await db
        .select()
        .from(deletionRequests)
        .where(eq(deletionRequests.id, id))
        .limit(1);

      if (!request) {
        return res.status(404).json({ message: "Заявката не е намерена" });
      }

      // Update status
      const [updatedRequest] = await db
        .update(deletionRequests)
        .set({
          status,
          resolvedAt: new Date(),
          resolvedBy: user.username,
        })
        .where(eq(deletionRequests.id, id))
        .returning();

      // If approved, delete the entity
      if (status === "approved") {
        if (request.entityType === "schedule") {
          await db
            .delete(schedules)
            .where(eq(schedules.id, request.entityId));
        } else if (request.entityType === "task") {
          await db
            .delete(tasks)
            .where(eq(tasks.id, request.entityId));
        }
      }

      res.json(updatedRequest);
    } catch (error: any) {
      res.status(400).json({ message: error.message || "Грешка при обработка на заявката" });
    }
  });

  // Excel Templates Export
  app.get("/api/templates/:entity", requireAdmin, async (req, res) => {
    try {
      const { entity } = req.params;
      const XLSX = await import("xlsx");

      let workbook;
      let filename;

      switch (entity) {
        case "parents": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на родител", "Телефон", "Email", "Съгласие лични данни (да/не)", "Съгласие снимки (да/не)"],
            ["Иван Петров", "0888123456", "ivan@example.com", "да", "да"],
            ["Мария Георгиева", "0887654321", "maria@example.com", "да", "не"],
          ]);
          ws["!cols"] = [
            { wch: 25 },
            { wch: 15 },
            { wch: 25 },
            { wch: 30 },
            { wch: 30 },
          ];
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "Родители");
          filename = "shablon_roditeli.xlsx";
          break;
        }

        case "children": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на дете", "Рождена дата (ГГГГ-ММ-ДД)", "Близнак (да/не)", "Номер на договор", "Email на родител"],
            ["Георги Иванов Петров", "2015-03-15", "не", "DOG-2024-001", "ivan@example.com"],
            ["Петър Иванов Петров", "2015-03-15", "да", "DOG-2024-001", "ivan@example.com"],
            ["София Николова Георгиева", "2016-07-22", "не", "DOG-2024-002", "maria@example.com"],
          ]);
          ws["!cols"] = [
            { wch: 30 },
            { wch: 25 },
            { wch: 20 },
            { wch: 20 },
            { wch: 25 },
          ];
          
          const instructionsWs = XLSX.utils.aoa_to_sheet([
            ["ИНСТРУКЦИИ:"],
            [""],
            ["1. Първо попълнете шаблона 'Родители'"],
            ["2. В колона 'Email на родител' използвайте същия email като в шаблона 'Родители'"],
            ["3. След импортиране системата ще свърже децата с родителите автоматично"],
            ["4. Датата трябва да е във формат ГГГГ-ММ-ДД (пример: 2015-03-15)"],
            ["5. За близнаци използвайте 'да', за останалите 'не'"],
            ["6. Номер на договор е опционален - може да се използва същият номер за братя/близнаци"],
          ]);
          instructionsWs["!cols"] = [{ wch: 80 }];
          
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "Деца");
          XLSX.utils.book_append_sheet(workbook, instructionsWs, "Инструкции");
          filename = "shablon_deca.xlsx";
          break;
        }

        case "teachers": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на учител", "Вид договор", "Осигуровки при граждански договор (%)"],
            ["Мария Иванова", "Постоянен", ""],
            ["Елена Петрова", "Граждански", "10.00"],
            ["Иван Георгиев", "Без договор", ""],
          ]);
          ws["!cols"] = [
            { wch: 30 },
            { wch: 20 },
            { wch: 40 },
          ];
          
          const instructionsWs = XLSX.utils.aoa_to_sheet([
            ["ИНСТРУКЦИИ:"],
            [""],
            ["Видове договори:"],
            ["• Постоянен - осигуровки 600 лв на месец"],
            ["• Граждански - осигуровки като процент от заплатата (въведете процента в колона 3)"],
            ["• Без договор - без осигуровки (0 лв)"],
            [""],
            ["Примери:"],
            ["1. Учител с постоянен договор → 'Постоянен' + празно поле за осигуровки"],
            ["2. Учител с граждански договор и 10% осигуровки → 'Граждански' + '10.00'"],
            ["3. Учител без договор → 'Без договор' + празно поле за осигуровки"],
          ]);
          instructionsWs["!cols"] = [{ wch: 80 }];
          
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "Учители");
          XLSX.utils.book_append_sheet(workbook, instructionsWs, "Инструкции");
          filename = "shablon_uchiteli.xlsx";
          break;
        }

        case "courses": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на курс", "Месечна такса (лв)", "Префикс за сертификат"],
            ["S", "80.00", "MA-S"],
            ["M", "80.00", "MA-M"],
            ["A", "80.00", "MA-A"],
            ["Скорочетене", "100.00", "SR"],
            ["Финансова грамотност", "100.00", "FG"],
          ]);
          ws["!cols"] = [
            { wch: 30 },
            { wch: 20 },
            { wch: 25 },
          ];
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "Курсове");
          filename = "shablon_kursove.xlsx";
          break;
        }

        case "enrollments": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на дете", "Курс", "Учител", "Статус (active/completed)", "Дата записване (ГГГГ-ММ-ДД)", "Дата начало (ГГГГ-ММ-ДД)"],
            ["Георги Иванов Петров", "S", "Мария Иванова", "active", "2024-09-01", "2024-09-15"],
            ["София Николова Георгиева", "M", "Елена Петрова", "active", "2024-09-10", "2024-09-20"],
          ]);
          ws["!cols"] = [
            { wch: 30 },
            { wch: 20 },
            { wch: 25 },
            { wch: 25 },
            { wch: 28 },
            { wch: 28 },
          ];
          
          const instructionsWs = XLSX.utils.aoa_to_sheet([
            ["ИНСТРУКЦИИ:"],
            [""],
            ["1. Първо попълнете шаблоните: Деца, Учители и Курсове"],
            ["2. Използвайте точните имена както сте ги въвели в другите шаблони"],
            ["3. Статус може да е: active (активен), completed (завършен), unfinished (незавършен)"],
            ["4. Дати във формат ГГГГ-ММ-ДД"],
          ]);
          instructionsWs["!cols"] = [{ wch: 80 }];
          
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "Записвания");
          XLSX.utils.book_append_sheet(workbook, instructionsWs, "Инструкции");
          filename = "shablon_zapisvania.xlsx";
          break;
        }

        case "schedules": {
          const ws = XLSX.utils.aoa_to_sheet([
            ["Име на дете", "Учител", "Курс", "Ден (1-7)", "Начален час (ЧЧ:ММ)", "Краен час (ЧЧ:ММ)"],
            ["Георги Иванов Петров", "Мария Иванова", "S", "1", "17:00", "18:00"],
            ["София Николова Георгиева", "Елена Петрова", "M", "3", "18:00", "19:00"],
          ]);
          ws["!cols"] = [
            { wch: 30 },
            { wch: 25 },
            { wch: 15 },
            { wch: 12 },
            { wch: 20 },
            { wch: 20 },
          ];
          
          const instructionsWs = XLSX.utils.aoa_to_sheet([
            ["ИНСТРУКЦИИ:"],
            [""],
            ["1. Първо попълнете: Деца, Учители и Курсове"],
            ["2. Ден на седмицата: 1=Понеделник, 2=Вторник, 3=Сряда, 4=Четвъртък, 5=Петък, 6=Събота, 7=Неделя"],
            ["3. Час във формат ЧЧ:ММ (пример: 17:00, 18:30)"],
            ["4. Използвайте точните имена както в другите шаблони"],
          ]);
          instructionsWs["!cols"] = [{ wch: 80 }];
          
          workbook = XLSX.utils.book_new();
          XLSX.utils.book_append_sheet(workbook, ws, "График");
          XLSX.utils.book_append_sheet(workbook, instructionsWs, "Инструкции");
          filename = "shablon_grafik.xlsx";
          break;
        }

        default:
          return res.status(404).json({ message: "Неизвестен шаблон" });
      }

      const buffer = XLSX.write(workbook, { type: "buffer", bookType: "xlsx" });
      
      res.setHeader("Content-Disposition", `attachment; filename="${filename}"`);
      res.setHeader("Content-Type", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
      res.send(buffer);
    } catch (error: any) {
      res.status(500).json({ message: error.message || "Грешка при генериране на шаблон" });
    }
  });

  // Import production data endpoint (requires admin)
  app.post("/api/import-production-data", requireAdmin, async (req, res) => {
    try {
      const fs = await import('fs/promises');
      const path = await import('path');
      
      // Read the clean SQL export file (without pg_dump metadata)
      const sqlFilePath = path.join(process.cwd(), 'clean_data_export.sql');
      const sqlContent = await fs.readFile(sqlFilePath, 'utf8');
      
      // Split into individual INSERT statements and execute them
      const statements = sqlContent
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);
      
      console.log(`Executing ${statements.length} SQL statements...`);
      
      for (const statement of statements) {
        try {
          await db.execute(sql.raw(statement + ';'));
        } catch (err: any) {
          // Ignore duplicate key errors (data already exists)
          if (!err.message?.includes('duplicate') && !err.message?.includes('already exists')) {
            throw err;
          }
        }
      }
      
      res.json({ message: "Данните са успешно импортирани" });
    } catch (error: any) {
      console.error('Import error:', error);
      res.status(500).json({ message: error.message || "Грешка при импортиране на данните" });
    }
  });

  const httpServer = createServer(app);

  return httpServer;
}
