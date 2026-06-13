import {
  pgTable, uuid, varchar, text, timestamp, pgEnum, date, integer, jsonb, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { classes, sections } from "./classes";

export const genderEnum = pgEnum("gender", ["male", "female", "other"]);
export const studentStatusEnum = pgEnum("student_status", [
  "active", "graduated", "transferred", "archived",
]);

export const students = pgTable("students", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  roll_number: varchar("roll_number", { length: 20 }).notNull(),
  admission_no: varchar("admission_no", { length: 50 }).notNull().unique(),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  section_id: uuid("section_id").references(() => sections.id),
  date_of_birth: date("date_of_birth").notNull(),
  gender: genderEnum("gender").notNull(),
  blood_group: varchar("blood_group", { length: 5 }),
  address: jsonb("address"),
  admission_date: date("admission_date").notNull(),
  status: studentStatusEnum("status").notNull().default("active"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  classIdx: index("students_class_idx").on(t.class_id),
  rollIdx: index("students_roll_idx").on(t.roll_number),
}));

export const guardians = pgTable("guardians", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  user_id: uuid("user_id").references(() => users.id),
  name: varchar("name", { length: 200 }).notNull(),
  relation: varchar("relation", { length: 50 }).notNull(),
  phone: varchar("phone", { length: 20 }).notNull(),
  email: varchar("email", { length: 255 }),
  occupation: varchar("occupation", { length: 100 }),
  is_primary: text("is_primary").default("false"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const student_documents = pgTable("student_documents", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id, { onDelete: "cascade" }),
  doc_type: varchar("doc_type", { length: 50 }).notNull(),
  doc_name: varchar("doc_name", { length: 200 }).notNull(),
  file_url: text("file_url").notNull(),
  uploaded_by: uuid("uploaded_by").notNull().references(() => users.id),
  uploaded_at: timestamp("uploaded_at").defaultNow().notNull(),
});

export const academic_history = pgTable("academic_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  academic_year: varchar("academic_year", { length: 20 }).notNull(),
  gpa: text("gpa"),
  rank: integer("rank"),
  promoted: text("promoted"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
