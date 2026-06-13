import "express-async-errors";
import express from "express";
import helmet from "helmet";
import cors from "cors";
import compression from "compression";
import morgan from "morgan";
import rateLimit from "express-rate-limit";

import { errorHandler, notFound } from "./middleware/error.middleware";

// ── Routers ────────────────────────────────────────────────────────────────────
import authRouter from "./modules/auth/auth.routes";
import usersRouter from "./modules/users/users.routes";
import studentsRouter from "./modules/students/students.routes";
import teachersRouter from "./modules/teachers/teachers.routes";
import mentorsRouter from "./modules/mentors/mentors.routes";
import classesRouter from "./modules/classes/classes.routes";
import attendanceRouter from "./modules/attendance/attendance.routes";
import examsRouter from "./modules/exams/exams.routes";
import feesRouter from "./modules/fees/fees.routes";
import timetableRouter from "./modules/timetable/timetable.routes";
import assignmentsRouter from "./modules/assignments/assignments.routes";
import libraryRouter from "./modules/library/library.routes";
import transportRouter from "./modules/transport/transport.routes";
import notificationsRouter from "./modules/notifications/notifications.routes";
import reportsRouter from "./modules/reports/reports.routes";

export const app = express();

// ── Security & parsing ─────────────────────────────────────────────────────────
app.use(helmet());
app.use(
  cors({
    origin: process.env.CORS_ORIGIN ?? "*",
    credentials: true,
  })
);
app.use(compression());
app.use(morgan(process.env.NODE_ENV === "production" ? "combined" : "dev"));
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true, limit: "5mb" }));

// ── Rate limiting ──────────────────────────────────────────────────────────────
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 500,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, error: { code: "TOO_MANY_REQUESTS", message: "Too many requests" } },
});
app.use("/api/", limiter);

// ── Health check ───────────────────────────────────────────────────────────────
app.get("/health", (_req, res) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// ── API routes ─────────────────────────────────────────────────────────────────
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/users", usersRouter);
app.use("/api/v1/students", studentsRouter);
app.use("/api/v1/teachers", teachersRouter);
app.use("/api/v1/mentors", mentorsRouter);

// classesRouter handles /classes, /subjects, /academic-years
app.use("/api/v1/classes", classesRouter);

app.use("/api/v1/attendance", attendanceRouter);

// examsRouter handles /exams, /results, /grade-schemes
app.use("/api/v1/exams", examsRouter);

app.use("/api/v1/fees", feesRouter);

// timetableRouter also surfaces /periods via its own sub-routes
app.use("/api/v1/timetable", timetableRouter);

app.use("/api/v1/assignments", assignmentsRouter);
app.use("/api/v1/library", libraryRouter);
app.use("/api/v1/transport", transportRouter);

// notificationsRouter handles notifications, announcements, and circulars
app.use("/api/v1/notifications", notificationsRouter);
app.use("/api/v1/announcements", notificationsRouter);
app.use("/api/v1/circulars", notificationsRouter);

app.use("/api/v1/reports", reportsRouter);

// ── Error handling ─────────────────────────────────────────────────────────────
app.use(notFound);
app.use(errorHandler);
