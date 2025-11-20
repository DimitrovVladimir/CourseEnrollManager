# Course Management System

## Overview
This full-stack web application is a comprehensive course management system for educational institutions. It streamlines the management of students, parents, teachers, courses, enrollments, and payments, offering robust reporting and efficient data handling. The system provides administrative interfaces for all operational aspects, including enrollment tracking, payment status, and reporting, aiming to enhance educational administration.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX
The frontend is built with React 18, TypeScript, Vite, and Wouter for routing. It utilizes Shadcn/UI (based on Radix UI) and Tailwind CSS, inspired by productivity tools. Key UI/UX principles include clear information hierarchy, consistent spacing, responsive layouts, and interactive feedback. The design is mobile-first, ensuring optimization across devices.

### Backend
The backend uses Express.js with custom middleware. Authentication is handled by Passport.js with Local Strategy, Express sessions, and PBKDF2 password hashing, including role-based access control (Admin, Teacher). The API is RESTful, with endpoints under `/api` for authentication and data management, featuring consistent error handling. TSX is used for TypeScript execution.

### Data Management
PostgreSQL, via Neon serverless database, is used for data storage, with Drizzle ORM for type-safe queries. The schema includes `users`, `parents`, `children`, `teachers`, `courses`, `enrollments`, `payments`, `schedules`, and `monthlyReports`, featuring UUID primary keys, cascade deletes, and Drizzle-Zod validation.

### Key Features
*   **Role-Based Access Control**: Admins have full access; Teachers have restricted access to relevant sections like Tasks, Timetable, and specific reporting.
*   **My Children Page (Teachers Only)**: A dedicated page where teachers can view only the children they teach. Accessible via "Мой деца" menu item (visible only to teachers, not admins). Shows student information including name, age, contract number, parent contact details. Backend enforces teacher-only access and filters data by the logged-in teacher's ID through the enrollments table.
*   **Role-Based Schedule Filtering**: Teachers see only their own schedules (backend enforces filtering by teacherId), while admins see all schedules. The system includes user-teacher account linking via FK in users table, conditional backend filtering on GET /api/schedules, ownership validation on mutations, and role-based UI (teachers get readonly pre-filled teacher field, admins get interactive dropdown). Anonymous users can access the public timetable page without authentication.
*   **Child and Parent Management**: Parent information is managed through the Children page; there is no separate Parents page. A unified registration form allows creating new parents or selecting existing ones during child registration. Each child can have an optional contract number (manually entered) that can be shared among siblings.
*   **Enrollment Management**: Tracks `enrolledAt` and `startedAt` dates, supports multi-course enrollments, and allows editing of enrollment dates.
*   **Payment System**: Payments are linked to specific children and their course enrollments. Monthly fees are per course, with differential pricing for twins.
*   **Certificate Management**: Tracks and automatically generates certificate numbers for enrollments, with a dedicated page for management.
*   **Task Management System**: Allows admins to assign tasks to teachers with priorities and deadlines. Teachers can view their tasks and update their status (pending/in\_progress). A completion request system requires admin approval for task completion.
*   **Teacher Management**: Automatically calculates teacher salaries based on unique children taught, with a special rate for a specific teacher. Includes contract type management with three options: Постоянен (Permanent - 600 лв fixed insurance), Граждански (Civil contract - customizable insurance % of salary), and Без договор (No contract - zero insurance). Insurance calculations in statistics automatically adjust based on contract type.
*   **Schedule Management**: Schedules are grouped by day, time, teacher, and course. Admins can remove individual children or delete entire groups. Teachers have role-based access: they can only create, view, and delete their own schedules through backend enforcement.
*   **Deletion Request System**: Teachers submit requests for deleting tasks and schedules, which admins review and approve/reject.
*   **Info Page**: Provides an Excel-like table view of children with parent contact information and search functionality, accessible to both Admins and Teachers.
*   **Feedback System**: Automatically generates feedback messages upon payment creation, tracking their status (pending/sent) on a dedicated page.
*   **Statistics and Financial Management**: An Admin-only page provides monthly income, expense, and net profit summaries. It includes fixed expenses, auto-calculated teacher salaries, and manual expense tracking with four categories (Комунални, ремонти, канцеларски, лекторски). A monthly archiving feature allows creating immutable financial snapshots, with the ability to reopen months for editing. The expense category system uses a shared constant (EXPENSE_CATEGORIES) across database enum, Zod validation, and frontend dropdown to ensure consistency.
*   **Excel Templates**: Provides downloadable Excel templates for organizing data before manual entry. The Children template includes columns for name, birth date, twin status, contract number (optional, shareable among siblings), and parent email.

## External Dependencies

*   **Database Service**: Neon PostgreSQL.
*   **UI Libraries**: Radix UI, Shadcn/UI.
*   **Styling**: Tailwind CSS, class-variance-authority, clsx, tailwind-merge.
*   **Date Handling**: date-fns.
*   **Development Tools**: Replit-specific Vite plugins, esbuild, PostCSS, Autoprefixer.
*   **Session Storage**: memorystore.
*   **Type Safety**: TypeScript, `@shared` namespace.