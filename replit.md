# Course Management System

## Overview
This full-stack web application is a comprehensive course management system for educational institutions. It facilitates the management of students, parents, teachers, courses, enrollments, and payments. Built with a React frontend, Express backend, and PostgreSQL database, the system efficiently handles complex relationships and provides administrative interfaces for all operational aspects, including enrollment tracking, payment status, and reporting. Its primary purpose is to streamline educational administration and provide robust reporting capabilities for institutional oversight.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Frameworks**: React 18 with TypeScript, Vite for build and development, Wouter for routing.
- **UI/UX**: Shadcn/UI (built on Radix UI) and Tailwind CSS for styling, inspired by Linear/Notion for productivity. Uses custom CSS variables for themes and Inter font for readability.
- **State Management**: TanStack Query for server state caching with custom authentication handling.
- **Form Handling**: React Hook Form with Zod for validation.
- **Design Principles**: Emphasis on information hierarchy, consistent spacing (Tailwind units), responsive layouts, and interactive feedback through hover/active states.
- **Mobile Responsive Design**: Fully optimized for mobile devices across all 13+ pages with card layouts on small screens, responsive padding/spacing, and touch-friendly dialogs.
  - **Design Pattern**: Consistent mobile-first approach using Tailwind breakpoints (sm: 640px, md: 768px)
  - **Responsive Padding**: All pages use `p-4 sm:p-6 md:p-8` for optimal spacing across devices
  - **Responsive Spacing**: Vertical rhythm with `space-y-4 sm:space-y-6` throughout
  - **Responsive Typography**: Headings scale with `text-2xl sm:text-3xl`, body text adapts appropriately
  - **Mobile Card Layouts**: Tables hidden on mobile (`hidden md:table`), replaced with card layouts (`md:hidden`)
    - **Dashboard**: Responsive stat cards and activity lists with truncation for long text
    - **Courses/Teachers/Users**: Mobile cards show essential info, desktop tables show all columns
    - **Reports/Payments/Certificates**: Card grids on mobile, tables on desktop
    - **Parents/Children**: Card layouts with first 3 enrollments visible, expandable on click
    - **Deletion Requests**: Card-based layout responsive across all viewports
  - **Schedule Page**: Smart column hiding on mobile (teacher/course shown inline), horizontal scroll for time slots with responsive filters
  - **Timetable Page**: Accordion-based day-by-day layout on mobile (no horizontal scroll), grid layout on desktop
  - **Tasks Page**: Already card-based, optimized with smaller buttons on mobile ("Ред." vs "Редактирай")
  - **Dialog Component**: Mobile-optimized with `max-h-[90vh]`, `overflow-y-auto` for scrolling, responsive padding (`p-4 sm:p-6`)
  - **Touch Targets**: All interactive elements sized appropriately (buttons h-9 w-9 = 36x36px minimum)
  - **Icons & Badges**: Responsive sizing (`h-3 w-3 sm:h-4 sm:w-4` for icons, smaller text in badges)
  - **No Horizontal Scrolling**: All pages accessible without horizontal panning on iPhone SE (375×667) and larger

### Backend
- **Server**: Express.js with custom middleware for logging and JSON body parsing.
- **Authentication**: Passport.js with Local Strategy, Express sessions, PBKDF2 password hashing with SHA-512. Role-based access control (Admin, Teacher) with protected routes.
- **API Design**: RESTful endpoints under `/api` for authentication, user management, and data management (children, teachers, courses, enrollments, payments, schedules, reports). Includes consistent error handling.
- **Development**: TSX for TypeScript execution, integrated Vite dev server, Replit-specific plugins.

### Role-Based Access Control
- **Admin Access**: Full access to all pages and features including Dashboard, Reports, Courses, Teachers, Users, and all management pages.
- **Teacher Access**: 
  - **Allowed Pages**: Tasks, Timetable (Schedule), Parents, Children, Schedule (Add to Schedule), Payments, Certificates, and Deletion Requests (own only)
  - **Restricted Pages**: Dashboard (/), Reports (/reports), Courses (/courses), Teachers (/teachers), Users (/users)
  - **Route Guards**: App.tsx includes redirect logic that sends teachers to /tasks if they attempt to access restricted pages
  - **Sidebar Navigation**: Teachers see only allowed pages in sidebar menu
  - **Default Landing**: Teachers are automatically redirected to /tasks upon login

### User Management and Password Change
- **User Creation**: Each teacher has a corresponding user account. Usernames are based on teacher names (lowercase, no spaces).
- **Default Passwords**: Admin default password is `admin123`, teacher default password is `password123`.
- **Password Change**: All users can change their password via the user menu in the header.
  - **UI**: UserMenu component in header with dropdown showing username, role, "Смени парола" and "Изход" options.
  - **Password Dialog**: Form with fields for current password, new password, and confirm password.
  - **Validation**: Current password verified, new password minimum 6 characters, confirmation must match.
  - **API Endpoint**: PATCH /api/auth/password (requires authentication).
  - **Security**: Uses verifyPassword to check current password, hashPassword to store new password.

### Data Storage
- **Database**: PostgreSQL via Neon serverless database, utilizing WebSocket connections and connection pooling.
- **ORM**: Drizzle ORM for type-safe queries and schema management.
- **Schema**: Includes `users`, `parents` (with GDPR), `children` (with twin discount), `teachers`, `courses`, `courseTeachers`, `enrollments` (with status and dates), `payments` (dual currency, payment types, child/course references), `schedules` (weekly entries), and `monthlyReports` (manual fields and enrollment-based statistics).
- **Monthly Reports**: totalChildren counts active ENROLLMENTS (not unique children) towards end of reporting month. Child with 2 courses = 2 in count. Equals sum of all course statistics. Filters by: status='active', startedAt <= month-end, completedAt > month-end (or null). Uses timezone-safe date comparison.
- **Schema Design**: UUID primary keys, cascade deletes, `createdAt` timestamps, decimal precision for currency, boolean flags for consent.
- **Validation**: Drizzle-Zod integration for runtime schema validation.

### Enrollment Management
- **Date Tracking**: Each enrollment tracks both `enrolledAt` (date of registration) and `startedAt` (date course began).
- **Editing**: Enrollment dates can be edited via the "View Enrollments" dialog in the Children page.
- **UI**: Detailed table view shows course, teacher, enrolled date, and started date for each enrollment.
- **Multi-course Support**: When a child has 2+ courses with different dates, each enrollment is displayed separately with its own dates.

### Payment System
- **Individual Course Payments**: Payments are linked to a specific child and an active course.
- **Course Selection**: When a child is selected, only courses with active enrollments for that child are shown.
- **Pricing**: Monthly fees are per course, based on twin status (Twin: 293 BGN/150 EUR; Regular: 154 BGN/79 EUR). Other payment types (Quarterly, Yearly, Textbooks) have fixed rates.
- **Logic**: Implemented in `client/src/pages/payments.tsx` to filter courses and calculate prices based on twin status.

### Certificate Management
- **Certificate Tracking**: Each enrollment includes a `certificateNumber` field (text) to track issued certificates for completed courses.
- **Certificate Prefix**: Each course has a `certificatePrefix` field (e.g., "MAS", "MAM", "SR") used for automatic certificate number generation.
- **Certificate Page**: Dedicated page (`/certificates`) for managing all issued certificates for completed courses.
- **Certificate Issuance**: "Издай сертификат" dialog allows selecting a child and active enrollment, choosing completion date, and automatically generates certificate number in format: PREFIX/ГД/ПН/ММ.ГГ/NS
  - PREFIX: Course certificate prefix
  - ГД: Child's age in years (calculated from birth date, accounting for whether birthday has passed)
  - ПН: Sequential number of certificates issued in the same month
  - ММ.ГГ: Month.Year of completion date
  - NS: Constant suffix
  - Example: "MAS/7/1/11.24/NS" = MAS course, 7 years old, first certificate in November 2024
- **Display Format**: Completed courses show certificate information in format: `{CourseInitial} - {CompletionDate} - № {CertificateNumber}` (e.g., "S - 15.11.24 - № MAS/7/1/11.24/NS").
- **Filtering**: Certificate page supports filtering by certificate status (with/without certificate) and searching by child or course name.
- **Inline Editing**: Certificate numbers can be added or modified directly in the certificates table with inline editing.
- **Children Details**: Completed courses in child detail view display the certificate format for easy reference.
- **Backend**: PATCH /api/enrollments/:id accepts ISO date strings and converts them to Date objects for validation.

### Task Management System
- **Purpose**: Admin task assignment system for teachers with title, description, priority, and deadline.
- **Database Schema**: `tasks` table with fields: `id` (UUID), `teacherId` (foreign key to teachers), `title`, `description`, `priority` (low/medium/high), `status` (pending/in_progress/completed), `deadline` (timestamp), `createdAt`.
- **Access Control**: 
  - Admins can create, view all, edit all fields, and delete tasks
  - Teachers can view only their assigned tasks and update status only
- **Task Page**: Dedicated page (`/tasks`) with task list, filtering by status, and task management dialogs.
- **Task Creation**: "Нова задача" dialog allows admin to select teacher, enter title and description, set priority (low/medium/high), and choose deadline via calendar picker.
- **Status Flow**: Tasks cycle through statuses: pending → in_progress → completed. Status can be toggled via circular icon (grey circle → blue filled circle → green checkmark).
- **Priority Levels**: Visual badges indicate priority - High (red/destructive), Medium (default), Low (secondary).
- **Task Display**: Each task card shows teacher name, title, description, status badge, priority badge, and deadline in dd.mm.yyyy format.
- **Editing**: Admin can edit all task fields except teacher assignment (locked after creation). Teachers can only update status of their own tasks.
- **Deletion**: Admin-only feature with confirmation dialog before deletion.
- **API Endpoints**: GET /api/tasks (filtered by role), POST /api/tasks (admin only), PATCH /api/tasks/:id (status-only for teachers, all fields for admin), DELETE /api/tasks/:id (admin only).
- **Backend Logic**: Teachers identified by matching `teachers.name` with `users.username` for task filtering and permission checks.

### Deletion Request System
- **Purpose**: Teachers request deletion of tasks and schedules; admins review and approve/reject with visual highlighting for pending requests.
- **Database Schema**: `deletionRequests` table with fields: `id` (UUID), `entityType` (task/schedule), `entityId` (UUID), `requestedBy` (username), `reason` (text), `status` (pending/approved/rejected), `requestedAt`, `resolvedAt`, `resolvedBy`.
- **Teacher Workflow**: 
  - Teachers see "Request Deletion" button instead of direct delete in Tasks and Schedule pages
  - Must provide reason for deletion request
  - Pending deletion requests highlighted in red text with "(Чака одобрение за изтриване)" indicator
  - Cannot directly delete - must wait for admin approval
- **Admin Workflow**:
  - Dedicated page (`/deletion-requests`) shows all deletion requests with filtering by status (pending/approved/rejected)
  - Can approve or reject each request with corresponding buttons
  - Approval automatically deletes the entity and marks request as approved
  - Rejection only marks request as rejected without deleting
  - Visual indicators: pending (orange), approved (green), rejected (red)
- **Schedule Groups**: When deleting a schedule group, individual deletion requests are created for each schedule record in the group
- **Access Control**: Teachers can only view their own deletion requests; admins can view and manage all
- **UI Components**: Deletion request dialogs in tasks.tsx and schedule.tsx; admin review page in deletion-requests.tsx
- **API Endpoints**: GET /api/deletion-requests (all for admin, filtered for teachers), POST /api/deletion-requests (teachers), PATCH /api/deletion-requests/:id (admin only for approval/rejection)
- **Navigation**: Admin sidebar includes "Заявки за изтриване" link under Administration section

## External Dependencies

- **Database Service**: Neon PostgreSQL (serverless).
- **UI Libraries**: Radix UI (accessible component primitives), Shadcn/UI (customized components).
- **Styling**: Tailwind CSS, class-variance-authority, clsx, tailwind-merge.
- **Date Handling**: date-fns.
- **Development Tools**: Replit-specific Vite plugins (runtime error modal, code cartographer, dev-banner), esbuild, PostCSS, Autoprefixer.
- **Session Storage**: memorystore (development), connect-pg-simple (production option).
- **Type Safety**: TypeScript, shared types via `@shared` namespace.