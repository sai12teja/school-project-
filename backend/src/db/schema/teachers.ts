import {
  pgTable, uuid, varchar, text, timestamp, integer, real, date, pgEnum, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { classes, subjects } from "./classes";

export const leaveStatusEnum = pgEnum("leave_status", ["pending", "approved", "rejected"]);

export const teachers = pgTable("teachers", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  employee_id: varchar("employee_id", { length: 50 }).notNull().unique(),
  qualification: varchar("qualification", { length: 200 }).notNull(),
  specialization: varchar("specialization", { length: 200 }),
  experience_years: integer("experience_years"),
  joining_date: date("joining_date").notNull(),
  department: varchar("department", { length: 100 }),
  class_teacher_of: uuid("class_teacher_of").references(() => classes.id),
  salary: real("salary"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  empIdx: index("teachers_emp_idx").on(t.employee_id),
}));

export const teacher_subjects = pgTable("teacher_subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  teacher_id: uuid("teacher_id").notNull().references(() => teachers.id, { onDelete: "cascade" }),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  class_id: uuid("class_id").references(() => classes.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const teacher_leaves = pgTable("teacher_leaves", {
  id: uuid("id").primaryKey().defaultRandom(),
  teacher_id: uuid("teacher_id").notNull().references(() => teachers.id),
  leave_type: varchar("leave_type", { length: 50 }).notNull(),
  from_date: date("from_date").notNull(),
  to_date: date("to_date").notNull(),
  reason: text("reason").notNull(),
  status: leaveStatusEnum("status").notNull().default("pending"),
  approved_by: uuid("approved_by").references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const teacher_performance = pgTable("teacher_performance", {
  id: uuid("id").primaryKey().defaultRandom(),
  teacher_id: uuid("teacher_id").notNull().references(() => teachers.id),
  reviewed_by: uuid("reviewed_by").notNull().references(() => users.id),
  period: varchar("period", { length: 30 }).notNull(),
  rating: integer("rating").notNull(),
  remarks: text("remarks"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
