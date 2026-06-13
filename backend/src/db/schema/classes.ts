import {
  pgTable, uuid, varchar, text, timestamp, integer, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const academic_years = pgTable("academic_years", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 30 }).notNull().unique(),
  start_date: text("start_date").notNull(),
  end_date: text("end_date").notNull(),
  is_active: text("is_active").default("false"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const classes = pgTable("classes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  grade_level: integer("grade_level").notNull(),
  academic_year_id: uuid("academic_year_id").notNull().references(() => academic_years.id),
  class_teacher_id: uuid("class_teacher_id").references(() => users.id),
  capacity: integer("capacity"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  yearIdx: index("classes_year_idx").on(t.academic_year_id),
}));

export const sections = pgTable("sections", {
  id: uuid("id").primaryKey().defaultRandom(),
  class_id: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 10 }).notNull(),
  capacity: integer("capacity"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const subjects = pgTable("subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  code: varchar("code", { length: 20 }).notNull().unique(),
  description: text("description"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const class_subjects = pgTable("class_subjects", {
  id: uuid("id").primaryKey().defaultRandom(),
  class_id: uuid("class_id").notNull().references(() => classes.id, { onDelete: "cascade" }),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  teacher_id: uuid("teacher_id").references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
