import {
  pgTable, uuid, varchar, text, timestamp, date, time, pgEnum, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";
import { classes } from "./classes";

export const attendanceStatusEnum = pgEnum("attendance_status", [
  "present", "absent", "late", "od", "leave",
]);

export const leaveRequestStatusEnum = pgEnum("leave_request_status", [
  "pending", "approved", "rejected",
]);

export const attendance = pgTable("attendance", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  class_id: uuid("class_id").notNull().references(() => classes.id),
  date: date("date").notNull(),
  status: attendanceStatusEnum("status").notNull(),
  marked_by: uuid("marked_by").notNull().references(() => users.id),
  remarks: text("remarks"),
  check_in: time("check_in"),
  check_out: time("check_out"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  dateClassIdx: index("attendance_date_class_idx").on(t.date, t.class_id),
  studentDateIdx: index("attendance_student_date_idx").on(t.student_id, t.date),
}));

export const leave_requests = pgTable("leave_requests", {
  id: uuid("id").primaryKey().defaultRandom(),
  requester_id: uuid("requester_id").notNull().references(() => users.id),
  requester_type: varchar("requester_type", { length: 20 }).notNull(),
  from_date: date("from_date").notNull(),
  to_date: date("to_date").notNull(),
  reason: text("reason").notNull(),
  status: leaveRequestStatusEnum("status").notNull().default("pending"),
  reviewed_by: uuid("reviewed_by").references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});
