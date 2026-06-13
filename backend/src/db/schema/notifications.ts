import {
  pgTable, uuid, varchar, text, timestamp, pgEnum, jsonb, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const notificationTypeEnum = pgEnum("notification_type", [
  "push", "sms", "email", "in_app",
]);

export const notifications = pgTable("notifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  title: varchar("title", { length: 200 }).notNull(),
  body: text("body").notNull(),
  type: notificationTypeEnum("type").notNull().default("in_app"),
  data: jsonb("data"),
  read: text("read").default("false"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  userNotifIdx: index("notifications_user_idx").on(t.user_id, t.created_at),
}));

export const announcements = pgTable("announcements", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  target_roles: jsonb("target_roles"),
  created_by: uuid("created_by").notNull().references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const circulars = pgTable("circulars", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 200 }).notNull(),
  content: text("content").notNull(),
  pdf_url: text("pdf_url"),
  issued_by: uuid("issued_by").notNull().references(() => users.id),
  issued_at: timestamp("issued_at").defaultNow().notNull(),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
