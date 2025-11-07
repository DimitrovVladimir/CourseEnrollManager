# Course Management System

## Overview

This is a comprehensive course management system designed for educational institutions to manage students, parents, teachers, courses, enrollments, and payments. The application is built as a full-stack web application with a React frontend and Express backend, using PostgreSQL for data persistence.

The system handles complex relationships between parents, children (students), teachers, courses, and payment tracking. It provides administrative interfaces for managing all aspects of course operations, including enrollment tracking, payment status monitoring, and reporting capabilities.

**Enrollment Creation Workflow**: Enrollments are created automatically when adding a schedule entry (not from the Children section). The Schedule page includes fields for course start date and enrollment status, which automatically create the enrollment record when a new schedule is added.

## Application Sections

The application is organized into the following main sections:

1. **Табло (Dashboard)** - `/` - Overview with statistics:
   - Total counts: Parents, Children, Teachers, Courses, Active Enrollments
   - Revenue this month (BGN)
   - Recent payments list (last 5, sorted by creation date)
   - Active courses with enrollment counts

2. **График (Timetable)** - `/timetable` - Weekly schedule visualization:
   - Weekly grid showing class schedule (Monday-Sunday)
   - Teacher filter to view specific teacher's schedule
   - Class cards showing course name and teacher
   - Click on class to see list of enrolled children

3. **Задачи (Tasks)** - `/tasks` - Task management:
   - Create/edit/delete tasks
   - Task priorities: Low, Medium, High
   - Task status: Pending, Completed
   - Due dates tracking
   - Filter by status (All/Pending/Completed)
   - Currently uses local state (mock data) - will be connected to API in future

4. **Родители (Parents)** - `/parents` - Parent management with GDPR consent tracking

5. **Деца (Children)** - `/children` - Student management with twin discount tracking

6. **Преподаватели (Teachers)** - `/teachers` - Teacher profiles

7. **Курсове (Courses)** - `/courses` - Course definitions with pricing

8. **Плащания (Payments)** - `/payments` - Payment tracking with dual currency (BGN/EUR)

9. **Справки (Reports)** - `/reports` - Monthly reports with manual inputs and automated statistics:
   - List of all enrolled children with their courses
   - Create/edit monthly reports for specific month/year
   - Manual fields: Demo lessons, certificates link, social media metrics, surveys, reflections (256+ chars)
   - Automated calculations: Total children count, student counts per course (S, M, A, R, Y, T), new enrollments and totals for special courses (Speed Reading, Financial Literacy, Beautiful Handwriting, Fascinating Math), totals for A1, A2, Reading Little Friends
  - List of enrolled children with courses displayed in report dialog
   - Monthly report API endpoints with automatic statistics calculation based on active enrollments

10. **Schedule (Hidden)** - `/schedule` - CRUD operations for schedule entries (used internally, not in main navigation)

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture

**Framework & Build Tools**
- React 18 with TypeScript for type-safe component development
- Vite as the build tool and development server for fast HMR (Hot Module Replacement)
- Wouter for lightweight client-side routing instead of React Router

**UI Component System**
- Shadcn/UI component library built on Radix UI primitives
- Tailwind CSS for utility-first styling with custom design tokens
- Design system inspired by Linear and Notion for productivity-focused interfaces
- Custom CSS variables for theme support (light/dark mode)
- Typography system using Inter font family for optimal readability

**State Management**
- TanStack Query (React Query) for server state management and caching
- Query client configured with infinite stale time to prevent unnecessary refetches
- Custom query functions with authentication handling (401 redirect logic)

**Form Handling**
- React Hook Form for performant form management
- Zod for schema validation
- @hookform/resolvers for integrating Zod with React Hook Form

**Design Principles**
- Information hierarchy through typography and spacing rather than decoration
- Consistent spacing using Tailwind units (2, 4, 6, 8, 12, 16)
- Responsive grid layouts with max-width containers (max-w-7xl)
- Hover and active state elevations for interactive feedback

### Backend Architecture

**Server Framework**
- Express.js as the HTTP server
- Custom middleware for request logging with response time tracking
- JSON body parsing with raw body preservation for webhooks

**Authentication & Session Management**
- Passport.js with Local Strategy for username/password authentication
- Express session with MemoryStore (in development)
- Password hashing using crypto.pbkdf2Sync with SHA-256 (salt + hash)
- Role-based access control (admin, teacher roles)
  - Admin: Full access to all functionality including user management
  - Teacher: Can only be created by Admin users
- Session cookies with 7-day expiration
- Protected routes: All /api/* routes require authentication
- Login form with username/password validation
- Initial admin user created via seed script (username: admin, password: admin123)

**API Design**
- RESTful API endpoints under `/api` namespace
- Authentication endpoints:
  - POST /api/auth/login - Login with username/password
  - POST /api/auth/logout - Logout current user
  - GET /api/auth/me - Get current authenticated user
- User management endpoints (Admin only):
  - POST /api/users - Create new user (admin or teacher)
  - GET /api/users - List all users
- Data management endpoints:
  - GET /api/children - List all children (includes isTwin field)
  - POST /api/children - Create new child
  - PATCH /api/children/:id - Update child
  - DELETE /api/children/:id - Delete child
  - GET /api/teachers - List all teachers
  - GET /api/courses - List all courses
  - GET /api/enrollments - List all enrollments
  - POST /api/enrollments - Create new enrollment
  - PATCH /api/enrollments/:id - Update enrollment
  - DELETE /api/enrollments/:id - Delete enrollment
  - GET /api/payments - List all payments
  - POST /api/payments - Create new payment
  - PATCH /api/payments/:id - Update payment
  - DELETE /api/payments/:id - Delete payment
  - GET /api/schedules - List all schedules with joined child, teacher, and course data
  - POST /api/schedules - Create new schedule entry
  - DELETE /api/schedules/:id - Delete schedule entry
  - GET /api/reports - List all monthly reports
  - GET /api/reports/:id - Get specific monthly report
  - POST /api/reports - Create new monthly report (auto-calculates statistics)
  - PATCH /api/reports/:id - Update monthly report (recalculates statistics)
  - DELETE /api/reports/:id - Delete monthly report
- Protected routes using requireAuth and requireAdmin middleware
- Consistent error handling with appropriate HTTP status codes
- Duplicate username detection with 409 Conflict response

**Development Setup**
- TSX for running TypeScript in development
- Vite dev server integration for frontend HMR
- Replit-specific plugins for development tooling (cartographer, dev-banner, runtime error modal)

### Data Storage

**Database**
- PostgreSQL via Neon serverless database
- WebSocket connections for serverless compatibility (using 'ws' package)
- Connection pooling with @neondatabase/serverless
- Seed script available for creating initial admin user: `npx tsx scripts/seed-admin.ts`

**ORM & Schema Management**
- Drizzle ORM for type-safe database queries
- Schema-first design with TypeScript type inference
- Database schema includes:
  - **users**: System users with role-based access (admin/teacher)
  - **parents**: Parent contact information with consent tracking
  - **children**: Student records linked to parents with isTwin boolean flag for twin discount pricing
  - **teachers**: Teacher profiles
  - **courses**: Course definitions with monthly fees
  - **courseTeachers**: Junction table for teacher-course assignments
  - **enrollments**: Student course enrollments with status tracking (active/completed/unfinished), course start dates (startedAt), completion dates (completedAt), and enrollment timestamps (enrolledAt)
  - **payments**: Payment records with dual currency (amountBGN/amountEUR), payment types (monthly/quarterly/yearly/textbooks), child and optional course references, month/year tracking, textbook flag, payment date (paidAt), and notes
  - **schedules**: Weekly schedule entries linking child, teacher, course with day of week (1-7) and time slots (startTime, endTime)
  - **monthlyReports**: Monthly reports with manual fields (demoLessons, demoAttendees, certificatesLink, socialMediaPosts, facebookRecommendations, googleRating, positiveReviews, eventsParticipation, surveysSent, personalReflection, futureIdea) and auto-calculated statistics (totalChildren, totalCourseS/M/A/R/Y/T, new enrollments by special courses)

**Schema Design Patterns**
- UUID primary keys using gen_random_uuid()
- Cascade deletes for maintaining referential integrity
- Timestamp tracking (createdAt) on all entities
- Decimal precision for monetary values (10,2)
- Boolean flags for consent tracking

**Validation**
- Drizzle-Zod integration for runtime schema validation
- Zod schemas derived from Drizzle table definitions
- Type-safe insert and select operations

### External Dependencies

**Database Service**
- Neon PostgreSQL serverless database
- Connection via DATABASE_URL environment variable
- WebSocket-based connection for serverless compatibility

**UI Component Libraries**
- Radix UI for accessible, unstyled component primitives
- Includes: Dialog, Dropdown, Select, Tooltip, Accordion, Tabs, and 20+ other components
- All components are customized with Tailwind styling

**Development Tools**
- Replit-specific vite plugins for enhanced development experience
- Runtime error modal overlay
- Code cartographer for navigation
- Development banner

**Build & Bundling**
- esbuild for server-side bundling in production
- Vite for client-side bundling
- PostCSS with Tailwind and Autoprefixer

**Styling Dependencies**
- Tailwind CSS with custom configuration
- class-variance-authority for variant-based component styling
- clsx and tailwind-merge for conditional class composition

**Date Handling**
- date-fns for date formatting and manipulation
- Custom date utilities for Bulgarian locale formatting (DD.MM.YY)

**Session Storage**
- memorystore for development session persistence
- connect-pg-simple available for production PostgreSQL session storage

**Type Safety**
- Full TypeScript coverage across client and server
- Shared types between frontend and backend via @shared namespace
- Path aliases configured for clean imports (@/, @shared/, @assets/)

## Payment System

### Individual Course Payments

The payment system is designed for **individual course payments** where each payment is linked to a specific child and a specific course they are enrolled in.

**Course Selection Flow**

1. User selects a child from dropdown
2. Course dropdown becomes enabled and shows **only courses where the child has active enrollments**
3. User selects a specific course from the filtered list
4. System automatically calculates fee based on child's twin status
5. User completes payment details and submits

**Course Filtering Logic**

When a child is selected:
- System filters enrollments where `childId` matches and `status === 'active'`
- Maps enrollments to their corresponding courses
- Populates course dropdown with only these enrolled courses

If child has no active enrollments, dropdown shows: "Детето няма активни записвания"

**Pricing Structure (BGN / EUR)**

Monthly fees are calculated **per individual course** based on twin status:
- **Twin child (isTwin = true)**: 293 BGN / 150 EUR per course
- **Regular child (isTwin = false)**: 154 BGN / 79 EUR per course

Other payment types (fixed, not affected by twin status):
- **Quarterly**: 416 BGN / 213 EUR
- **Yearly**: 1114 BGN / 570 EUR
- **Textbooks**: 60 BGN / 30 EUR

**Important Notes**

- Each payment is for **ONE specific course** (courseId is required)
- Multiple courses require multiple payment records
- Pricing is simple: twin rate or regular rate per course
- No multi-course discounts or bundling in the current system

**Implementation**

The calculation is implemented in `client/src/pages/payments.tsx`:
```typescript
// Filter courses to show only child's active enrollments
const childCourses = formData.childId
  ? enrollments
      .filter(e => e.childId === formData.childId && e.status === 'active')
      .map(e => courses.find(c => c.id === e.courseId))
      .filter(Boolean)
  : [];

// Calculate price based on twin status (per course)
useEffect(() => {
  if (formData.childId && formData.paymentType === 'monthly') {
    const child = children.find(c => c.id === formData.childId);
    if (child.isTwin) {
      bgn = 293; eur = 150; // Twin rate
    } else {
      bgn = 154; eur = 79;  // Regular rate
    }
  }
}, [formData.childId, formData.courseId, formData.paymentType]);
```

**UI Flow**

1. User opens "Add Payment" dialog
2. Course dropdown is initially disabled (shows "Първо изберете дете")
3. User selects a child → course dropdown enables
4. Dropdown shows only courses where child has active enrollments
5. User selects a course → amounts auto-populate based on twin status
6. User can override amounts if needed (manual entry allowed)
7. User completes other fields (month, year, date, notes)
8. Submit creates payment record for that specific child + course combination