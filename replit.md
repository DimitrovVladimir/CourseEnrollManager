# Course Management System

## Overview
This full-stack web application is a comprehensive course management system for educational institutions, designed to manage students, parents, teachers, courses, enrollments, and payments. It aims to streamline educational administration, provide robust reporting capabilities, and efficiently handle complex data relationships. The system offers administrative interfaces for all operational aspects, including enrollment tracking, payment status, and reporting.

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend
- **Frameworks**: React 18 with TypeScript, Vite, and Wouter for routing.
- **UI/UX**: Shadcn/UI (based on Radix UI) and Tailwind CSS, inspired by productivity tools like Linear/Notion, with custom CSS variables and Inter font. Emphasizes information hierarchy, consistent spacing, responsive layouts, and interactive feedback.
- **State Management**: TanStack Query for server state caching with custom authentication.
- **Form Handling**: React Hook Form with Zod for validation.
- **Mobile Responsive Design**: Optimized for mobile devices using a mobile-first approach with Tailwind breakpoints, responsive padding/spacing, typography, and card layouts for tables on small screens. Interactive elements are touch-friendly with appropriate sizing.

### Backend
- **Server**: Express.js with custom middleware.
- **Authentication**: Passport.js with Local Strategy, Express sessions, and PBKDF2 password hashing (SHA-512). Includes role-based access control (Admin, Teacher).
- **API Design**: RESTful endpoints under `/api` for authentication, user management, and data management with consistent error handling.
- **Development**: TSX for TypeScript execution and integration with Vite dev server.

### Role-Based Access Control
- **Admin Access**: Full access to all features and management pages.
- **Teacher Access**: Restricted access to specific pages (Tasks, Timetable, Parents, Children, Schedule, Payments, Certificates, own Deletion Requests) with automatic redirection to `/tasks` upon login and a tailored sidebar.

### Data Storage
- **Database**: PostgreSQL via Neon serverless database.
- **ORM**: Drizzle ORM for type-safe queries and schema management.
- **Schema**: Includes `users`, `parents`, `children`, `teachers`, `courses`, `enrollments`, `payments`, `schedules`, and `monthlyReports`. Features UUID primary keys, cascade deletes, `createdAt` timestamps, and Drizzle-Zod validation.
- **Monthly Reports**: Calculates total children based on active enrollments within the reporting month.

### Child and Parent Management
- **No Separate Parents Page**: Parent information is managed entirely through the Children page - there is no dedicated /parents route or menu item
- **Parent Information Display**: Full parent details (name, phone, email, consents) are shown in child details dialog within a dedicated parent information card with color-coded consent badges
- **Unified Registration**: Integrated form for child registration allows selecting existing parents or creating new ones simultaneously
- **Workflow**: Parent creation precedes child creation when registering a new parent. Form state manages the display of parent fields based on selection mode
- **Twin Status**: Twin status is displayed in child information section of details dialog

### Enrollment Management
- **Date Tracking**: Each enrollment tracks `enrolledAt` and `startedAt` dates.
- **Editing**: Enrollment dates are editable via the Children page.
- **Multi-course Support**: Displays individual enrollment dates for children taking multiple courses.

### Payment System
- **Individual Course Payments**: Payments are linked to a specific child and their active course enrollments.
- **Pricing Logic**: Monthly fees are per course, with differential pricing based on twin status. Other payment types have fixed rates.

### Certificate Management
- **Tracking**: `certificateNumber` field in enrollments tracks issued certificates.
- **Generation**: Automatic certificate number generation (e.g., `PREFIX/AGE/SEQ/MM.YY/NS`) based on course prefix, child's age, and completion date.
- **Management**: Dedicated `/certificates` page for filtering, inline editing, and display of certificate information.

### Task Management System
- **Purpose**: Admin-assigned tasks for teachers with title, description, priority, and deadline.
- **Access Control**: Admins can create, view, edit, and delete all tasks. Teachers can only view their assigned tasks and update their status (pending ↔ in_progress).
- **Workflow**: Tasks progress through pending, in_progress, and completed statuses. Visual indicators represent status and priority.
- **Completion Request System**: Teachers cannot directly mark tasks as completed. When a teacher attempts to complete an in_progress task, a dialog opens to submit a completion request with a reason. Admins review and approve/reject these requests via the `/completion-requests` page. Upon approval, the task is automatically marked as completed.
- **Teacher View of Completed Tasks**: 
  - Completed tasks are hidden from default view (all, pending, in_progress filters)
  - Teachers can view completed tasks by clicking "Завършени" filter
  - Completed tasks display with green disabled button showing "завършена" text
  - After admin approval, tasks remain visible only in "Завършени" filter for teachers
- **Authorization**: Backend implements case-insensitive teacher name matching to ensure proper authorization for task updates.

### Teacher Management
- **Salary Calculation**: Automatic salary calculation displayed on teachers page based on number of unique children taught.
  - **Standard Rate**: Most teachers receive 50 BGN per unique child
  - **Special Rate**: Teacher "детската градина" receives 23 BGN per unique child (case-insensitive matching with whitespace trimming)
  - **Unique Child Counting**: Uses Set-based deduplication to count each child only once, even if enrolled in multiple courses with the same teacher
  - **Display**: Salary shown in both desktop table view (dedicated "Заплата" column) and mobile card view (badge format)
- **Student Count**: Shows number of unique children per teacher, not total enrollments
- **Enrollment Details**: Expandable view shows all child-course combinations for each teacher

### Schedule Management
- **Group Display**: Schedules are displayed grouped by day, time, teacher, and course with all children in each class shown together.
- **Course Name Display**: Mental Arithmetic courses (S, M, A, R, T, Y levels) are displayed as "МА" for simplified visualization. Other courses show their original names.
- **Editing Capabilities**: 
  - **Remove Individual Children**: Each child badge in a schedule group has an inline X button for precise removal of single children from groups.
  - **Delete Entire Group**: Option to delete all children from a schedule group at once using the trash icon.
- **Admin Actions**: Direct deletion with confirmation for both individual children and entire groups.
- **Teacher Actions**: Must submit deletion requests (with reason) which admins review on the `/deletion-requests` page.
- **UI Design**: X button is always visible inline within each child badge, providing clear visual affordance for removal actions.

### Deletion Request System
- **Purpose**: Teachers request deletion of tasks and schedules, which admins then review and approve/reject.
- **Workflow**: Teachers submit requests with a reason; requests are highlighted as pending. Admins use a dedicated page to approve (leading to entity deletion) or reject requests.
- **Access Control**: Teachers view only their own requests; admins manage all requests.

### Info Page
- **Purpose**: Provides an Excel-like table view of children with parent contact information for quick reference.
- **Display Columns**: Child name, Parent name, GSM (phone), and Email.
- **Features**: Search functionality filters across all columns (child name, parent name, phone, email).
- **Data Source**: API endpoint `/api/info` performs left join between children and parents tables, ordered by child name.
- **Access Control**: Available to both Admin and Teacher roles.
- **UI/UX**: Clean table layout with search bar, loading states, and empty state handling. Displays "-" for null values.

### Feedback System
- **Purpose**: Automated tracking and management of payment feedback messages.
- **Automatic Generation**: When a payment is created, a feedback message is automatically generated in the `feedbackMessages` table containing all payment details (child, course, month, year, amounts, payment type, payment date).
- **Message Status**: Messages have two states:
  - **Pending**: Newly created messages awaiting feedback dispatch, displayed in "За обратна връзка" table.
  - **Sent**: Messages marked as sent via "ОВ" button, displayed in "Изпратена обратна връзка за плащане" table with timestamp.
- **Feedback Page** (`/feedback`): Dedicated page with two sections:
  - **"За обратна връзка"**: Table showing pending messages with child name, course, month (Bulgarian format), amounts (BGN/EUR), payment type badge, payment date, and "ОВ" action button.
  - **"Изпратена обратна връзка за плащане"**: Table showing sent messages with same information plus sent timestamp.
- **API Endpoints**:
  - `GET /api/feedback-messages`: Retrieves all messages with child and course details joined.
  - `POST /api/feedback-messages/:id/send`: Marks message as sent and records timestamp.
- **Data Flow**: Payment creation → Auto-generate feedback message (pending) → User clicks "ОВ" → Message status changes to sent → Message appears in sent table.
- **Access Control**: Available to both Admin and Teacher roles.

### Statistics and Financial Management
- **Purpose**: Comprehensive financial tracking and reporting system showing income, expenses, and net profit by month.
- **Statistics Page** (`/statistics`): Admin-only page with month/year selectors and the following sections:
  - **Income Summary**: Total revenue from payments for selected month with payment count.
  - **Expenses Summary**: Total expenses broken down by category (salaries, fixed expenses, manual expenses).
  - **Net Profit**: Calculated as income minus total expenses, color-coded (green for profit, red for loss).
  - **Fixed Expenses Card**: Shows monthly fixed costs:
    - Rent (Наем): 791 BGN
    - Franchise (Франчайз): 420 BGN
    - Social Security + Utilities (Осигуровки + счет.): 600 BGN × number of teachers
    - Accounting (Счетоводство): 150 BGN
  - **Salaries Card**: Auto-calculated total teacher salaries for the selected month using `isActiveForMonth` logic to count only enrollments active during that month.
  - **Manual Expenses Table**: User-managed expenses with columns for description, amount, category, and date. Includes "Add Expense" button and delete functionality.
- **Expense Management**:
  - **Database Table**: `expenses` table with fields: id, description, amount, category, month, year, expenseDate, createdAt.
  - **Admin-Only Access**: All expense CRUD operations require admin role via `requireAdmin` middleware.
  - **Server-Side Filtering**: Expenses filtered by month/year on server to ensure consistency and performance.
- **API Endpoints** (Admin-only):
  - `GET /api/statistics?month=X&year=Y`: Returns complete financial breakdown for specified month including income, expenses breakdown, and net profit.
  - `GET /api/expenses?month=X&year=Y`: Returns manual expenses filtered by month/year.
  - `POST /api/expenses`: Creates new manual expense with validation.
  - `DELETE /api/expenses/:id`: Deletes manual expense.
- **Salary Calculation Logic**: Uses same `isActiveForMonth` helper as monthlyReports to ensure consistency. Only counts enrollments where:
  - Status is 'active'
  - Started by the end of reporting month
  - Not completed before the end of reporting month
  - Each child counted once per teacher (Set-based deduplication)
  - Rate: 50 BGN per child (23 BGN for "детската градина" teacher)
- **Access Control**: Entire statistics feature restricted to Admin role only.

## External Dependencies

- **Database Service**: Neon PostgreSQL.
- **UI Libraries**: Radix UI, Shadcn/UI.
- **Styling**: Tailwind CSS, class-variance-authority, clsx, tailwind-merge.
- **Date Handling**: date-fns.
- **Development Tools**: Replit-specific Vite plugins, esbuild, PostCSS, Autoprefixer.
- **Session Storage**: memorystore.
- **Type Safety**: TypeScript, `@shared` namespace.