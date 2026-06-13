import {
  pgTable, uuid, varchar, text, timestamp, integer, pgEnum, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { classes, subjects } from "./classes";
import { teachers } from "./teachers";

export const dayEnum = pgEnum("day_of_week", [
  "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
]);

export const periods = pgTable("periods", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 50 }).notNull(),
  start_time: text("start_time").notNull(),
  end_time: text("end_time").notNull(),
  order_num: integer("order_num").notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const timetable = pgTable("timetable", {
  id: uuid("id").primaryKey().defaultRandom(),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  subject_id: uuid("subject_id").notNull().references(() => subjects.id),
  teacher_id: uuid("teacher_id").notNull().references(() => teachers.id),
  period_id: uuid("period_id").notNull().references(() => periods.id),
  day: dayEnum("day").notNull(),
  room: varchar("room", { length: 50 }),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  classWeekIdx: index("timetable_class_day_idx").on(t.class_id, t.day),
}));

export const substitutions = pgTable("substitutions", {
  id: uuid("id").primaryKey().defaultRandom(),
  timetable_id: uuid("timetable_id").notNull().references(() => timetable.id),
  original_teacher_id: uuid("original_teacher_id").notNull().references(() => teachers.id),
  substitute_teacher_id: uuid("substitute_teacher_id").notNull().references(() => teachers.id),
  date: text("date").notNull(),
  reason: text("reason"),
  created_by: uuid("created_by").notNull().references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
