import {
  pgTable, uuid, varchar, text, timestamp, integer, date, pgEnum, jsonb, real, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";
import { classes, subjects } from "./classes";
import { academic_years } from "./classes";

export const examTypeEnum = pgEnum("exam_type", [
  "unit_test", "mid_term", "final", "internal", "external",
]);

export const examStatusEnum = pgEnum("exam_status", [
  "scheduled", "ongoing", "completed", "cancelled",
]);

export const grade_schemes = pgTable("grade_schemes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  rules: jsonb("rules").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const exams = pgTable("exams", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 200 }).notNull(),
  type: examTypeEnum("type").notNull(),
  academic_year_id: uuid("academic_year_id").notNull().references(() => academic_years.id),
  class_ids: jsonb("class_ids").notNull(),
  start_date: date("start_date").notNull(),
  end_date: date("end_date").notNull(),
  max_marks: integer("max_marks").notNull(),
  pass_marks: integer("pass_marks").notNull(),
  grade_scheme_id: uuid("grade_scheme_id").references(() => grade_schemes.id),
  status: examStatusEnum("status").notNull().default("scheduled"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const exam_timetable = pgTable("exam_timetable", {
  id: uuid("id").primaryKey().defaultRandom(),
  exam_id: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  exam_date: date("exam_date").notNull(),
  start_time: text("start_time").notNull(),
  end_time: text("end_time").notNull(),
  venue: varchar("venue", { length: 100 }),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const exam_seating = pgTable("exam_seating", {
  id: uuid("id").primaryKey().defaultRandom(),
  exam_id: uuid("exam_id").notNull().references(() => exams.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  hall: varchar("hall", { length: 50 }),
  seat_number: varchar("seat_number", { length: 20 }),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const marks = pgTable("marks", {
  id: uuid("id").primaryKey().defaultRandom(),
  exam_id: uuid("exam_id").notNull().references(() => exams.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  marks_obtained: real("marks_obtained").notNull(),
  grade: varchar("grade", { length: 5 }),
  remarks: text("remarks"),
  entered_by: uuid("entered_by").notNull().references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  examStudentIdx: index("marks_exam_student_idx").on(t.exam_id, t.student_id),
}));

export const results = pgTable("results", {
  id: uuid("id").primaryKey().defaultRandom(),
  exam_id: uuid("exam_id").notNull().references(() => exams.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  total_marks: real("total_marks").notNull(),
  percentage: real("percentage").notNull(),
  grade: varchar("grade", { length: 5 }),
  rank: integer("rank"),
  passed: text("passed"),
  computed_at: timestamp("computed_at").defaultNow().notNull(),
}, (t) => ({
  examStudentResIdx: index("results_exam_student_idx").on(t.exam_id, t.student_id),
}));
