import {
  pgTable, uuid, varchar, text, timestamp, real, pgEnum, date, jsonb, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";
import { classes } from "./classes";

export const paymentMethodEnum = pgEnum("payment_method", [
  "cash", "card", "upi", "bank_transfer", "online",
]);

export const paymentStatusEnum = pgEnum("payment_status", [
  "pending", "success", "failed", "refunded",
]);

export const fee_categories = pgTable("fee_categories", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  description: text("description"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const fee_structures = pgTable("fee_structures", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 200 }).notNull(),
  category_id: uuid("category_id").notNull().references(() => fee_categories.id),
  amount: real("amount").notNull(),
  academic_year: varchar("academic_year", { length: 20 }).notNull(),
  due_date: date("due_date"),
  class_ids: jsonb("class_ids"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const fee_assignments = pgTable("fee_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  fee_structure_id: uuid("fee_structure_id").notNull().references(() => fee_structures.id),
  student_id: uuid("student_id").references(() => students.id),
  class_id: uuid("class_id").references(() => classes.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const invoices = pgTable("invoices", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  fee_structure_id: uuid("fee_structure_id").notNull().references(() => fee_structures.id),
  amount: real("amount").notNull(),
  due_date: date("due_date").notNull(),
  status: varchar("status", { length: 20 }).notNull().default("unpaid"),
  concession_amount: real("concession_amount").default(0),
  concession_reason: text("concession_reason"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  studentIdx: index("invoices_student_idx").on(t.student_id),
}));

export const payments = pgTable("payments", {
  id: uuid("id").primaryKey().defaultRandom(),
  invoice_id: uuid("invoice_id").notNull().references(() => invoices.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  amount: real("amount").notNull(),
  payment_date: timestamp("payment_date").defaultNow().notNull(),
  method: paymentMethodEnum("method").notNull(),
  gateway: varchar("gateway", { length: 30 }),
  gateway_txn_id: varchar("gateway_txn_id", { length: 200 }),
  status: paymentStatusEnum("status").notNull().default("pending"),
  received_by: uuid("received_by").references(() => users.id),
  remarks: text("remarks"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  invoiceIdx: index("payments_invoice_idx").on(t.invoice_id),
}));
