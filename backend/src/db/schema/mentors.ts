import {
  pgTable, uuid, varchar, text, timestamp, integer, date, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";

export const mentors = pgTable("mentors", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  specialization: varchar("specialization", { length: 200 }),
  bio: text("bio"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const mentor_students = pgTable("mentor_students", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentor_id: uuid("mentor_id").notNull().references(() => mentors.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  assigned_at: timestamp("assigned_at").defaultNow().notNull(),
}, (t) => ({
  mentorStudentIdx: index("mentor_students_idx").on(t.mentor_id, t.student_id),
}));

export const mentor_sessions = pgTable("mentor_sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  mentor_id: uuid("mentor_id").notNull().references(() => mentors.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  session_date: date("session_date").notNull(),
  duration_min: integer("duration_min").notNull(),
  topic: varchar("topic", { length: 200 }).notNull(),
  notes: text("notes"),
  action_items: text("action_items"),
  next_date: date("next_date"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});
