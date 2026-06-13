import {
  pgTable, uuid, varchar, text, timestamp, integer, real, pgEnum, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";
import { classes, subjects } from "./classes";
import { teachers } from "./teachers";

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending", "submitted", "late", "graded",
]);

export const assignments = pgTable("assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 200 }).notNull(),
  description: text("description"),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  teacher_id: uuid("teacher_id").notNull().references(() => teachers.id),
  due_date: timestamp("due_date").notNull(),
  max_marks: integer("max_marks"),
  file_url: text("file_url"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  classAssignIdx: index("assignments_class_idx").on(t.class_id),
}));

export const submissions = pgTable("submissions", {
  id: uuid("id").primaryKey().defaultRandom(),
  assignment_id: uuid("assignment_id").notNull().references(() => assignments.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  file_url: text("file_url"),
  notes: text("notes"),
  submitted_at: timestamp("submitted_at").defaultNow().notNull(),
  status: submissionStatusEnum("status").notNull().default("submitted"),
  marks: real("marks"),
  grade: varchar("grade", { length: 5 }),
  feedback: text("feedback"),
  graded_by: uuid("graded_by").references(() => users.id),
  graded_at: timestamp("graded_at"),
}, (t) => ({
  assignmentStudentIdx: index("submissions_assignment_student_idx").on(t.assignment_id, t.student_id),
}));
