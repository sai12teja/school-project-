# SchoolApp — Full-Stack School Management System

A production-ready monorepo containing a **Node.js/Express REST API** backend and a **React Native** mobile app, covering all 15 modules of a modern school management system.

---

## Project Structure

```
school app/
├── school.config.json          ← Single source of truth for all config
├── backend/                    ← Node.js / Express / TypeScript API
│   ├── src/
│   │   ├── config/             ← Reads school.config.json + env vars
│   │   ├── db/
│   │   │   ├── client.ts       ← Neon + Drizzle ORM connection
│   │   │   └── schema/         ← All 13 schema files (auto-migrated)
│   │   ├── lib/                ← JWT, hash, OTP, mailer, cloudinary, firebase, razorpay
│   │   ├── middleware/         ← Auth, validate, upload, error handlers
│   │   ├── modules/            ← 15 feature modules (router + controller + service + validation)
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   ├── students/
│   │   │   ├── teachers/
│   │   │   ├── mentors/
│   │   │   ├── classes/
│   │   │   ├── attendance/
│   │   │   ├── exams/
│   │   │   ├── fees/
│   │   │   ├── timetable/
│   │   │   ├── assignments/
│   │   │   ├── library/
│   │   │   ├── transport/
│   │   │   ├── notifications/
│   │   │   └── reports/
│   │   ├── __tests__/          ← Jest test suites
│   │   ├── app.ts              ← Express app (no listen)
│   │   └── server.ts           ← Entry point
│   ├── drizzle.config.ts
│   ├── package.json
│   └── tsconfig.json
└── mobile/                     ← React Native (TypeScript)
    ├── src/
    │   ├── config/api.ts       ← Reads base_url from school.config.json
    │   ├── lib/axios.ts        ← Axios instance with auto-refresh interceptor
    │   ├── store/auth.store.ts ← Zustand auth state
    │   ├── theme/              ← Colors, spacing, typography
    │   ├── components/common/  ← Reusable UI components
    │   ├── navigation/         ← Role-based navigators (Admin/Student/Teacher/Parent)
    │   └── screens/            ← All module screens
    ├── package.json
    └── tsconfig.json
```

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Backend Runtime | Node.js 20 + TypeScript |
| Web Framework | Express.js 4 |
| Database | Neon (serverless PostgreSQL) |
| ORM | Drizzle ORM |
| Auth | JWT (Access 15m + Refresh 7d) |
| File Storage | Cloudinary |
| Payments | Razorpay |
| Push Notifications | Firebase Cloud Messaging |
| Email | Nodemailer (SMTP) |
| SMS | Twilio |
| Mobile | React Native 0.74 + TypeScript |
| Navigation | React Navigation 6 |
| State | Zustand |
| Forms | React Hook Form + Zod |
| HTTP Client | Axios (with interceptors) |
| Testing | Jest + ts-jest |

---

## Quick Start

### Prerequisites
- Node.js 20+
- npm 10+
- Neon database account → https://neon.tech
- Cloudinary account → https://cloudinary.com
- Firebase project (for push notifications)
- Razorpay account (for payments)

### 1. Clone & Install

```bash
# Install all workspace dependencies
npm install

# Install backend dependencies
cd backend && npm install

# Install mobile dependencies
cd ../mobile && npm install
```

### 2. Configure Environment

```bash
# Copy the example file
cp backend/.env.example backend/.env

# Fill in ALL values in backend/.env
# (DATABASE_URL, JWT_SECRET, RAZORPAY_KEY_ID, etc.)
```

> **Zero hardcoding:** every URL, secret, provider name, and credential is read from `school.config.json` or `process.env`. To switch payment providers, edit `school.config.json`.

### 3. Run Database Migrations

```bash
cd backend
npm run migrate
```

This pushes all Drizzle schema files to your Neon database. Tables created:
`users`, `refresh_tokens`, `otps`, `academic_years`, `classes`, `sections`, `subjects`, `class_subjects`, `students`, `guardians`, `student_documents`, `academic_history`, `teachers`, `teacher_subjects`, `teacher_leaves`, `teacher_performance`, `mentors`, `mentor_students`, `mentor_sessions`, `attendance`, `leave_requests`, `grade_schemes`, `exams`, `exam_timetable`, `exam_seating`, `marks`, `results`, `fee_categories`, `fee_structures`, `fee_assignments`, `invoices`, `payments`, `periods`, `timetable`, `substitutions`, `assignments`, `submissions`, `books`, `book_issues`, `book_reservations`, `buses`, `routes`, `transport_assignments`, `transport_attendance`, `bus_tracking`, `notifications`, `announcements`, `circulars`

### 4. Start Backend

```bash
cd backend
npm run dev
# API running at http://localhost:5000
```

### 5. Start Mobile App

```bash
cd mobile
npm start        # Metro bundler
npm run android  # Android (requires Android Studio)
npm run ios      # iOS (requires Xcode, macOS only)
```

### 6. Run Tests

```bash
cd backend
npm test
# or with coverage
npm run test:coverage
```

---

## Configuration Reference (`school.config.json`)

```json
{
  "app": { "name": "...", "base_url": "https://api.schoolapp.com/api/v1" },
  "database": { "provider": "neon", "connection_string_env": "DATABASE_URL" },
  "auth": { "jwt_secret_env": "JWT_SECRET", "refresh_secret_env": "JWT_REFRESH_SECRET", ... },
  "payments": { "provider": "razorpay", "key_id_env": "RAZORPAY_KEY_ID", ... },
  "notifications": { "provider": "firebase", "credentials_env": "FIREBASE_SERVICE_ACCOUNT" },
  "storage": { "provider": "cloudinary", "cloud_name_env": "CLOUDINARY_CLOUD_NAME", ... },
  "modules": ["auth", "users", "students", ...]
}
```

**To swap Razorpay for Stripe:** change `payments.provider` to `"stripe"` and update the env var names — no code changes needed.

---

## API Overview

Base URL: `https://api.schoolapp.com/api/v1`

| Module | Prefix | Key Endpoints |
|--------|--------|---------------|
| Auth | `/auth` | login, register, refresh-token, forgot-password, verify-otp, reset-password |
| Users | `/users` | CRUD, avatar upload, role/status management |
| Students | `/students` | Enroll, promote, guardians, documents, ID card, export |
| Teachers | `/teachers` | CRUD, subject assignment, timetable, leaves, performance |
| Mentors | `/mentors` | CRUD, student assignment, session logs, reports |
| Classes | `/classes` | Classes, sections, subjects, academic years |
| Attendance | `/attendance` | Bulk mark, QR mark, summaries, leave requests, monthly report |
| Exams | `/exams` | Schedule, seating, marks entry, result computation, report cards |
| Fees | `/fees` | Structures, invoice generation, Razorpay/offline payment, dues, receipts |
| Timetable | `/timetable` | Weekly schedule, auto-generate, substitutions |
| Assignments | `/assignments` | Create, submit (file), grade, student view |
| Library | `/library` | Book catalog, issue/return, fines, reservations |
| Transport | `/transport` | Bus fleet, routes, GPS tracking, attendance |
| Notifications | `/notifications` | Push (FCM), announcements, circulars, bulk SMS/email |
| Reports | `/reports` | Dashboard KPIs, academic, financial, enrollment, export |

### Authentication

All protected endpoints require:
```
Authorization: Bearer <access_token>
```

### Standard Response Format

```json
{ "success": true, "data": { ... }, "message": "OK", "pagination": { "page": 1, "limit": 20, "total": 200 } }
```

### Error Format

```json
{ "success": false, "error": { "code": "VALIDATION_ERROR", "message": "Email is required", "field": "email" } }
```

---

## User Roles & Permissions

| Role | Access |
|------|--------|
| `admin` | Full system access |
| `teacher` | Students, attendance, exams, assignments in their classes |
| `student` | Own profile, attendance, exams, fees, assignments |
| `parent` | Child's profile, attendance, exams, fees |
| `mentor` | Assigned students, sessions, reports |
| `finance` | Fees, invoices, payments, financial reports |
| `driver` | Transport attendance |
| `librarian` | Book catalog, issue/return, fines |

---

## Mobile App Screens

| Module | Screens |
|--------|---------|
| Auth | Login, Forgot Password, OTP Verify, Reset Password |
| Dashboard | Admin KPI Dashboard, Student Dashboard, Teacher Dashboard |
| Students | List, Detail (5-tab), Create/Edit Form |
| Attendance | Mark (teacher) / Summary (student), Leave Request |
| Exams | List, Detail, Results |
| Fees | Invoice List, Invoice Detail, Pay Online |
| Timetable | Weekly view with day tabs |
| Assignments | List, Detail (submit/grade) |
| Library | Book search, My Books, Reserve |
| Transport | Bus tracking (map), Route stops |
| Notifications | Grouped list, Mark read |
| Reports | KPI grid, Collapsible analytics sections |
| Profile | Avatar upload, Change password, Logout |

---

## Deployment

### Backend (Railway / Render / Fly.io)

1. Set all environment variables from `.env.example` in your platform dashboard
2. Build command: `npm run build`
3. Start command: `node dist/server.js`

### Mobile (Production Build)

```bash
# Android
cd mobile/android && ./gradlew assembleRelease

# iOS
cd mobile/ios && xcodebuild -scheme SchoolApp -configuration Release
```

Update `school.config.json` → `app.base_url` to your production API URL before building.

---

## Development Notes

- **No hardcoded values anywhere** — all config flows from `school.config.json` → `src/config/index.ts` → feature modules
- **All secrets** are read via `process.env[config.*_env]` — never stored in source
- **Drizzle migrations** are version-controlled in `backend/drizzle/`
- **Token auto-refresh** is handled in the Axios interceptor — mobile clients never need to manually refresh
- **File uploads** go to Cloudinary temp → returned `secure_url` stored in DB
- **FCM push** requires `device_token` sent at login and stored on the `users` table
