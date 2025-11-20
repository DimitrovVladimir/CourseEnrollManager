import { sql } from "drizzle-orm";
import { pgTable, text, varchar, boolean, date, integer, decimal, timestamp, time, unique, pgEnum } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// Expense category labels - primary definition
export const EXPENSE_CATEGORIES = ["Комунални", "ремонти", "канцеларски", "лекторски"] as const;

// Mapping from category labels to database column names
export const EXPENSE_CATEGORY_COLUMN_MAP = {
  "Комунални": "expenseUtilities",
  "ремонти": "expenseRepairs",
  "канцеларски": "expenseOfficeSupplies",
  "лекторски": "expenseLecture"
} as const;

// Helper to get all metadata entries
export const EXPENSE_CATEGORY_METADATA = EXPENSE_CATEGORIES.map(label => ({
  label,
  column: EXPENSE_CATEGORY_COLUMN_MAP[label]
}));

export const expenseCategoryEnum = pgEnum("expense_category", EXPENSE_CATEGORIES);

// Contract types for teachers
export const CONTRACT_TYPES = ["permanent", "civil", "none"] as const;
export const contractTypeEnum = pgEnum("contract_type", CONTRACT_TYPES);

export const teachers = pgTable("teachers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  contractType: contractTypeEnum("contract_type").notNull().default("permanent"),
  civilInsuranceRate: decimal("civil_insurance_rate", { precision: 5, scale: 2 }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: text("role").notNull().$type<"admin" | "teacher">(),
  teacherId: varchar("teacher_id").references(() => teachers.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const parents = pgTable("parents", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  email: text("email").notNull(),
  personalDataConsent: boolean("personal_data_consent").notNull().default(false),
  photographyConsent: boolean("photography_consent").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const children = pgTable("children", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  parentId: varchar("parent_id").notNull().references(() => parents.id, { onDelete: "cascade" }),
  fullName: text("full_name").notNull(),
  birthDate: date("birth_date").notNull(),
  isTwin: boolean("is_twin").notNull().default(false),
  contractNumber: text("contract_number"),
  archived: boolean("archived").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const courses = pgTable("courses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  monthlyFee: decimal("monthly_fee", { precision: 10, scale: 2 }).notNull(),
  certificatePrefix: text("certificate_prefix"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const courseTeachers = pgTable("course_teachers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  courseId: varchar("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
});

export const enrollments = pgTable("enrollments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  childId: varchar("child_id").notNull().references(() => children.id, { onDelete: "cascade" }),
  courseId: varchar("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  status: text("status").notNull().default("active").$type<"active" | "completed" | "unfinished">(),
  startedAt: date("started_at"),
  enrolledAt: timestamp("enrolled_at").notNull().defaultNow(),
  completedAt: timestamp("completed_at"),
  certificateNumber: text("certificate_number"),
});

export const payments = pgTable("payments", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  childId: varchar("child_id").notNull().references(() => children.id, { onDelete: "cascade" }),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: "cascade" }),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  amountBGN: decimal("amount_bgn", { precision: 10, scale: 2 }).notNull(),
  amountEUR: decimal("amount_eur", { precision: 10, scale: 2 }).notNull(),
  paymentType: text("payment_type").notNull().$type<"monthly" | "quarterly" | "yearly" | "textbooks">(),
  includesTextbooks: boolean("includes_textbooks").notNull().default(false),
  paidAt: date("paid_at").notNull(),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const expenses = pgTable("expenses", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  description: text("description").notNull(),
  amount: decimal("amount", { precision: 10, scale: 2 }).notNull(),
  category: expenseCategoryEnum("category").notNull(),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  expenseDate: date("expense_date").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const closedMonthlyStatistics = pgTable("closed_monthly_statistics", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  monthName: text("month_name").notNull(), // e.g. "Януари 2025"
  
  // Income data
  totalIncome: decimal("total_income", { precision: 10, scale: 2 }).notNull(),
  paymentsCount: integer("payments_count").notNull(),
  
  // Expenses data
  totalSalaries: decimal("total_salaries", { precision: 10, scale: 2 }).notNull(),
  totalFixedExpenses: decimal("total_fixed_expenses", { precision: 10, scale: 2 }).notNull(),
  totalManualExpenses: decimal("total_manual_expenses", { precision: 10, scale: 2 }).notNull(),
  
  // Manual expenses by category
  expenseUtilities: decimal("expense_utilities", { precision: 10, scale: 2 }).notNull().default("0"),
  expenseRepairs: decimal("expense_repairs", { precision: 10, scale: 2 }).notNull().default("0"),
  expenseOfficeSupplies: decimal("expense_office_supplies", { precision: 10, scale: 2 }).notNull().default("0"),
  expenseLecture: decimal("expense_lecture", { precision: 10, scale: 2 }).notNull().default("0"),
  
  // Fixed expenses breakdown
  rent: decimal("rent", { precision: 10, scale: 2 }).notNull(),
  franchise: decimal("franchise", { precision: 10, scale: 2 }).notNull(),
  socialSecurity: decimal("social_security", { precision: 10, scale: 2 }).notNull(),
  accounting: decimal("accounting", { precision: 10, scale: 2 }).notNull(),
  teacherCount: integer("teacher_count").notNull(),
  
  // Net profit
  netProfit: decimal("net_profit", { precision: 10, scale: 2 }).notNull(),
  
  closedAt: timestamp("closed_at").notNull().defaultNow(),
  closedByUserId: varchar("closed_by_user_id").notNull().references(() => users.id),
}, (table) => ({
  monthYearUnique: unique().on(table.month, table.year),
}));

export const schedules = pgTable("schedules", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  childId: varchar("child_id").notNull().references(() => children.id, { onDelete: "cascade" }),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  courseId: varchar("course_id").notNull().references(() => courses.id, { onDelete: "cascade" }),
  dayOfWeek: integer("day_of_week").notNull(),
  startTime: time("start_time").notNull(),
  endTime: time("end_time").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const monthlyReports = pgTable("monthly_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  
  // Manual fields
  demoLessons: integer("demo_lessons").notNull().default(0),
  demoAttendees: integer("demo_attendees").notNull().default(0),
  certificatesLink: text("certificates_link"),
  socialMediaPosts: integer("social_media_posts").notNull().default(0),
  facebookRecommendations: integer("facebook_recommendations").notNull().default(0),
  googleRating: decimal("google_rating", { precision: 3, scale: 2 }),
  positiveReviews: integer("positive_reviews").notNull().default(0),
  eventsParticipation: text("events_participation"),
  surveysSent: integer("surveys_sent").notNull().default(0),
  personalReflection: text("personal_reflection"),
  futureIdea: text("future_idea"),
  
  // Auto-calculated fields
  totalChildren: integer("total_children").notNull().default(0),
  totalCourseS: integer("total_course_s").notNull().default(0),
  totalCourseM: integer("total_course_m").notNull().default(0),
  totalCourseA: integer("total_course_a").notNull().default(0),
  totalCourseR: integer("total_course_r").notNull().default(0),
  totalCourseY: integer("total_course_y").notNull().default(0),
  totalCourseT: integer("total_course_t").notNull().default(0),
  newSpeedReading: integer("new_speed_reading").notNull().default(0),
  totalSpeedReading: integer("total_speed_reading").notNull().default(0),
  newFinancialLiteracy: integer("new_financial_literacy").notNull().default(0),
  totalFinancialLiteracy: integer("total_financial_literacy").notNull().default(0),
  newBeautifulHandwriting: integer("new_beautiful_handwriting").notNull().default(0),
  totalBeautifulHandwriting: integer("total_beautiful_handwriting").notNull().default(0),
  newFascinatingMath: integer("new_fascinating_math").notNull().default(0),
  totalFascinatingMath: integer("total_fascinating_math").notNull().default(0),
  totalA1: integer("total_a1").notNull().default(0),
  totalA2: integer("total_a2").notNull().default(0),
  totalReadingLittleFriends: integer("total_reading_little_friends").notNull().default(0),
  
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
}, (table) => ({
  monthYearUnique: unique().on(table.month, table.year),
}));

export const tasks = pgTable("tasks", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  description: text("description").notNull(),
  priority: text("priority").notNull().$type<"low" | "medium" | "high">(),
  status: text("status").notNull().default("pending").$type<"pending" | "in_progress" | "completed">(),
  deadline: timestamp("deadline").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const deletionRequests = pgTable("deletion_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  entityType: text("entity_type").notNull().$type<"schedule" | "task">(),
  entityId: varchar("entity_id").notNull(),
  requestedBy: text("requested_by").notNull(),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending").$type<"pending" | "approved" | "rejected">(),
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: text("resolved_by"),
});

export const taskCompletionRequests = pgTable("task_completion_requests", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  taskId: varchar("task_id").notNull().references(() => tasks.id, { onDelete: "cascade" }),
  teacherId: varchar("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  reason: text("reason").notNull(),
  status: text("status").notNull().default("pending").$type<"pending" | "approved" | "rejected">(),
  requestedAt: timestamp("requested_at").notNull().defaultNow(),
  resolvedAt: timestamp("resolved_at"),
  resolvedBy: text("resolved_by"),
});

export const feedbackMessages = pgTable("feedback_messages", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  paymentId: varchar("payment_id").notNull().references(() => payments.id, { onDelete: "cascade" }),
  childId: varchar("child_id").notNull().references(() => children.id, { onDelete: "cascade" }),
  courseId: varchar("course_id").references(() => courses.id, { onDelete: "cascade" }),
  month: integer("month").notNull(),
  year: integer("year").notNull(),
  amountBGN: decimal("amount_bgn", { precision: 10, scale: 2 }).notNull(),
  amountEUR: decimal("amount_eur", { precision: 10, scale: 2 }).notNull(),
  paymentType: text("payment_type").notNull().$type<"monthly" | "quarterly" | "yearly" | "textbooks">(),
  paidAt: date("paid_at").notNull(),
  status: text("status").notNull().default("pending").$type<"pending" | "sent">(),
  sentAt: timestamp("sent_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
  createdAt: true,
});

export const insertParentSchema = createInsertSchema(parents).omit({
  id: true,
  createdAt: true,
});

export const insertChildSchema = createInsertSchema(children).omit({
  id: true,
  createdAt: true,
});

export const insertTeacherSchema = createInsertSchema(teachers).omit({
  id: true,
  createdAt: true,
});

export const insertCourseSchema = createInsertSchema(courses).omit({
  id: true,
  createdAt: true,
});

export const insertEnrollmentSchema = createInsertSchema(enrollments)
  .omit({
    id: true,
  })
  .extend({
    enrolledAt: z.union([z.string(), z.date()]).optional().transform(val => {
      if (!val) return undefined;
      if (typeof val === 'string') return new Date(val);
      return val;
    }),
    startedAt: z.union([z.string(), z.date()]).optional().transform(val => {
      if (!val) return undefined;
      if (typeof val === 'string') return new Date(val);
      return val;
    }),
  });

export const insertPaymentSchema = createInsertSchema(payments).omit({
  id: true,
  createdAt: true,
});

export const insertExpenseSchema = createInsertSchema(expenses)
  .omit({
    id: true,
    createdAt: true,
  })
  .extend({
    category: z.enum(EXPENSE_CATEGORIES),
    amount: z.union([z.string(), z.number()]).transform(val => {
      return typeof val === 'number' ? val.toString() : val;
    }),
    expenseDate: z.union([z.string(), z.date()]).transform(val => {
      if (typeof val === 'string') return val;
      return val;
    }),
  });

export const insertScheduleSchema = createInsertSchema(schedules).omit({
  id: true,
  createdAt: true,
});

export const insertMonthlyReportSchema = createInsertSchema(monthlyReports)
  .omit({
    id: true,
    createdAt: true,
    updatedAt: true,
  })
  .extend({
    eventsParticipation: z.string().min(256, "Участие в събития трябва да е поне 256 символа").optional(),
    personalReflection: z.string().min(256, "Лични размисли трябва да е поне 256 символа").optional(),
    futureIdea: z.string().min(256, "Бъдеща идея трябва да е поне 256 символа").optional(),
  });

export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type Parent = typeof parents.$inferSelect;
export type InsertParent = z.infer<typeof insertParentSchema>;

export type Child = typeof children.$inferSelect;
export type InsertChild = z.infer<typeof insertChildSchema>;

export type Teacher = typeof teachers.$inferSelect;
export type InsertTeacher = z.infer<typeof insertTeacherSchema>;

export type Course = typeof courses.$inferSelect;
export type InsertCourse = z.infer<typeof insertCourseSchema>;

export type Enrollment = typeof enrollments.$inferSelect;
export type InsertEnrollment = z.infer<typeof insertEnrollmentSchema>;

export type Payment = typeof payments.$inferSelect;
export type InsertPayment = z.infer<typeof insertPaymentSchema>;

export type Expense = typeof expenses.$inferSelect;
export type InsertExpense = z.infer<typeof insertExpenseSchema>;

export type Schedule = typeof schedules.$inferSelect;
export type InsertSchedule = z.infer<typeof insertScheduleSchema>;

export type MonthlyReport = typeof monthlyReports.$inferSelect;
export type InsertMonthlyReport = z.infer<typeof insertMonthlyReportSchema>;

export const insertTaskSchema = createInsertSchema(tasks)
  .omit({
    id: true,
    createdAt: true,
  })
  .extend({
    deadline: z.union([z.string(), z.date()]).transform(val => {
      if (typeof val === 'string') return new Date(val);
      return val;
    }),
  });

export type Task = typeof tasks.$inferSelect;
export type InsertTask = z.infer<typeof insertTaskSchema>;

export const insertDeletionRequestSchema = createInsertSchema(deletionRequests).omit({
  id: true,
  requestedAt: true,
  resolvedAt: true,
  resolvedBy: true,
});

export type DeletionRequest = typeof deletionRequests.$inferSelect;
export type InsertDeletionRequest = z.infer<typeof insertDeletionRequestSchema>;

export const insertTaskCompletionRequestSchema = createInsertSchema(taskCompletionRequests).omit({
  id: true,
  requestedAt: true,
  resolvedAt: true,
  resolvedBy: true,
});

export type TaskCompletionRequest = typeof taskCompletionRequests.$inferSelect;
export type InsertTaskCompletionRequest = z.infer<typeof insertTaskCompletionRequestSchema>;

export const insertFeedbackMessageSchema = createInsertSchema(feedbackMessages).omit({
  id: true,
  createdAt: true,
  sentAt: true,
});

export type FeedbackMessage = typeof feedbackMessages.$inferSelect;
export type InsertFeedbackMessage = z.infer<typeof insertFeedbackMessageSchema>;

export const insertClosedMonthlyStatisticSchema = createInsertSchema(closedMonthlyStatistics).omit({
  id: true,
  closedAt: true,
});

export type ClosedMonthlyStatistic = typeof closedMonthlyStatistics.$inferSelect;
export type InsertClosedMonthlyStatistic = z.infer<typeof insertClosedMonthlyStatisticSchema>;
