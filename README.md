# SmartyKids — Course Management System

A full-stack web application for managing children's educational courses, enrollments, payments, teachers, and schedules. Built as an internal management tool for a Bulgarian educational center.

> **Portfolio demo** — All data is fictional. Run the seed script to populate with realistic sample data.

---

## Features

- **Role-based access** — Admin and Teacher roles with separate permissions
- **Children & Parents** — Register children with parent contact info, consent tracking, contract numbers
- **Courses & Enrollments** — Manage courses, enroll children, track start dates and certificates
- **Payments** — Record monthly/quarterly/yearly payments per child per course
- **Schedule (Timetable)** — Weekly schedule grouped by day, teacher, and course
- **Teacher Management** — Salary calculation, contract types (permanent/civil/none), insurance
- **Tasks** — Admins assign tasks to teachers with priorities and deadlines
- **Statistics** — Monthly income/expense summaries with archiving
- **Feedback Messages** — Auto-generated messages on payment creation
- **Excel Templates** — Downloadable templates for bulk data entry
- **Bulgarian language** throughout the UI

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite |
| Routing | Wouter |
| UI | Shadcn/UI, Radix UI, Tailwind CSS |
| State | TanStack Query v5 |
| Backend | Express.js, TypeScript |
| Auth | Passport.js (Local Strategy), PBKDF2 |
| Database | PostgreSQL (Neon serverless) |
| ORM | Drizzle ORM |
| Validation | Zod, drizzle-zod |

---

## Getting Started

### Prerequisites

- Node.js 18+
- PostgreSQL database (local or [Neon](https://neon.tech) free tier)

### 1. Clone the repository

```bash
git clone https://github.com/YOUR_USERNAME/smartykids-cms.git
cd smartykids-cms
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Create a `.env` file in the project root:

```env
DATABASE_URL=postgresql://user:password@host:5432/dbname
SESSION_SECRET=your-random-secret-key-here
```

> For a free PostgreSQL database, sign up at [neon.tech](https://neon.tech) and copy the connection string.

### 4. Push the database schema

```bash
npm run db:push
```

### 5. Seed with demo data

```bash
npx tsx server/seed.ts
```

This creates:
- 4 users (1 admin + 3 teachers)
- 10 parents and 16 children (including twins)
- 5 courses with enrollments
- ~40 payments across multiple months
- Weekly schedules
- Tasks, expenses, feedback messages, and an archived month

### 6. Start the development server

```bash
npm run dev
```

Open [http://localhost:5000](http://localhost:5000)

---

## Demo Credentials

| Role | Username | Password |
|------|----------|----------|
| Admin | `admin` | `admin` |
| Teacher | `maria` | `teacher` |
| Teacher | `elena` | `teacher` |
| Teacher | `ivan` | `teacher` |

---

## Project Structure

```
├── client/              # React frontend
│   └── src/
│       ├── pages/       # Route pages
│       ├── components/  # Shared UI components
│       └── lib/         # Query client, utilities
├── server/              # Express backend
│   ├── routes.ts        # API endpoints
│   ├── auth.ts          # Passport.js authentication
│   ├── db.ts            # Drizzle database connection
│   ├── storage.ts       # Data access layer
│   └── seed.ts          # Demo data seed script
└── shared/
    └── schema.ts        # Drizzle schema + Zod types (shared)
```

---

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server |
| `npm run build` | Build for production |
| `npm run start` | Run production build |
| `npm run db:push` | Sync database schema |
| `npx tsx server/seed.ts` | Seed demo data |

---

## Screenshots

> Add screenshots here after deployment

---

## License

MIT
