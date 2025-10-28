# Design Guidelines: Course Management System

## Design Approach: Modern Productivity Application

**Selected Approach:** Design System - Drawing from Linear and Notion's productivity-focused interfaces combined with Material Design principles for data-heavy components.

**Justification:** This is an information-dense administrative tool requiring efficiency, clarity, and learnability. The system handles complex data relationships (parents, children, courses, teachers, payments) making consistent patterns and proven UI components essential for user success.

**Core Design Principles:**
- Clarity over decoration - every element serves a functional purpose
- Information hierarchy through typography and spacing, not embellishment
- Scannable data displays with generous whitespace
- Immediate action feedback for all user interactions

---

## Typography System

**Font Stack:** Inter (Google Fonts) for entire application - exceptional readability at all sizes, excellent for data-heavy interfaces

**Hierarchy:**
- Page Titles: text-2xl, font-semibold (32px)
- Section Headers: text-xl, font-semibold (24px)
- Card/Panel Titles: text-lg, font-medium (20px)
- Table Headers: text-sm, font-semibold, uppercase, tracking-wide (14px)
- Body Text: text-base, font-normal (16px)
- Secondary/Helper Text: text-sm, font-normal (14px)
- Table Data: text-sm, font-normal (14px)
- Labels: text-xs, font-medium, uppercase, tracking-wide (12px)

---

## Layout System

**Spacing Primitives:** Use Tailwind units of 2, 4, 6, 8, 12, and 16 consistently
- Micro spacing (between related items): 2, 4
- Component padding: 6, 8
- Section spacing: 12, 16
- Page margins: 16, 24

**Container Strategy:**
- Main application wrapper: max-w-7xl mx-auto px-6
- Dashboard grids: 12-column with gap-6
- Forms: max-w-2xl for optimal readability
- Data tables: full-width within container

**Grid Patterns:**
- Dashboard cards: 3-column grid (lg:grid-cols-3 md:grid-cols-2 grid-cols-1)
- Report cards: 2-column split for comparison views
- Forms: Single column for data entry, 2-column for compact fields (name/phone pairs)

---

## Component Library

### Navigation Structure
**Top Navigation Bar:**
- Fixed height of h-16
- Contains application logo (left), main navigation links (center), user profile dropdown (right)
- Subtle bottom border for separation
- Navigation items with icon + label format using Heroicons (16px icons)

**Sidebar Navigation (Optional for larger views):**
- Fixed width w-64 on desktop, collapsible on mobile
- Grouped menu items: Dashboard, Students, Teachers, Courses, Payments, Reports
- Active state with left border accent (border-l-4)

### Dashboard Components
**Stat Cards (Overview Metrics):**
- Grid of 4 cards showing: Total Students, Active Courses, This Month's Payments, Active Teachers
- Each card: p-6, rounded-lg border with hover elevation
- Large number (text-3xl font-bold), label below (text-sm)
- Icon in top-right corner (24px from Heroicons)

**Quick Actions Panel:**
- Prominent buttons for: Add New Student, Add New Course, Record Payment
- Arranged in horizontal row with gap-4
- Each action button includes icon + descriptive text

### Data Tables
**Primary Pattern for all listings:**
- Full-width responsive tables with sticky headers
- Row height: py-4 for comfortable touch targets
- Zebra striping (alternate row treatment) for scannability
- Column headers: sticky top-0, with sort indicators
- Actions column (right-aligned): Edit, View Details, Delete icons
- Pagination at bottom: showing "1-20 of 145 students"
- Search/filter bar above table with real-time filtering

**Table Configurations:**
- Students table: Name, Age, Parent, Enrolled Courses (badge list), Payment Status, Actions
- Teachers table: Name, Courses Teaching (badge list), Student Count, Actions
- Courses table: Name, Teachers, Enrolled Students, Monthly Fee, Actions
- Payments table: Student Name, Parent, Course, Month, Status (badge), Amount, Mark Paid button

### Forms
**Structure:**
- Clear section headers within forms
- Field groups with related inputs
- Label above input pattern
- Helper text below inputs (text-sm)
- Required field indicators (*)
- Validation messages inline, below fields

**Parent Form:**
- Name (text input, full width)
- Phone and Email (side-by-side, 2-column grid)
- Checkboxes section: Two prominent checkboxes with full label text
  - "Declaration for Personal Data Processing"
  - "Declaration for Photography Consent"
- Children section: List existing children + "Add Child" button

**Child Form:**
- Full Name (text input, validates 50+ characters, shows character count)
- Birth Date (date picker, shows calculated age immediately below)
- Course Enrollment section: Multi-select with teacher assignment per course
- Validation: Prevents same course with different teachers

**Course Form:**
- Course Name
- Monthly Fee (number input with currency symbol)
- Assigned Teachers (multi-select checkbox list)

### Cards & Panels
**Information Cards:**
- Rounded corners (rounded-lg)
- Padding: p-6
- Border with subtle shadow
- Header section with title + action button
- Content area with organized information

**Student Detail Card:**
- Photo placeholder (if available), name, age prominently displayed
- Parent information section
- Enrolled courses with teacher names (badge format)
- Payment history table (compact version)

### Badges & Status Indicators
**Badge Patterns:**
- Course badges: rounded-full px-3 py-1 text-xs font-medium
- Payment status: "Paid" vs "Unpaid" with distinct visual treatment
- Age groups: Automatic categorization badges

### Reporting Interface
**Report Selection:**
- Tab navigation for different report types
- Filters panel: Month selector, course dropdown, teacher dropdown
- Export button (CSV format) in top-right

**Report Display:**
- Summary cards at top showing key metrics
- Detailed breakdown table below
- Visual indicators for quick scanning (payment status, enrollment counts)

### Modal Dialogs
**Pattern for confirmations and detail views:**
- Centered overlay with backdrop
- max-w-2xl width for forms, max-w-4xl for detail views
- Header with title + close button (X icon)
- Content area with appropriate padding (p-6)
- Footer with action buttons (right-aligned)

---

## Interaction Patterns

**Buttons:**
- Primary actions: Solid treatment, medium height (h-10), px-6
- Secondary actions: Outlined treatment
- Destructive actions: Use cautiously, require confirmation
- Icon buttons: Square (w-10 h-10), icon centered

**Loading States:**
- Skeleton screens for table data loading
- Spinner for button actions
- Disable interactive elements during processing

**Empty States:**
- Centered content with icon (48px)
- Helpful message text
- Primary action button to resolve (e.g., "Add Your First Student")

**Success Confirmations:**
- Toast notifications (top-right corner)
- Auto-dismiss after 3 seconds
- Include success icon + message

---

## Accessibility Standards
- All form inputs have associated labels
- Focus indicators visible on all interactive elements
- Minimum touch target size: 44×44px
- Keyboard navigation support throughout
- ARIA labels for icon-only buttons
- Sufficient contrast ratios (maintain throughout)