import {
  pgTable, uuid, varchar, text, timestamp, pgEnum, boolean, index,
} from "drizzle-orm/pg-core";

export const roleEnum = pgEnum("role", [
  "admin", "teacher", "student", "parent", "mentor", "finance", "driver", "librarian",
]);

export const statusEnum = pgEnum("user_status", [
  "active", "inactive", "suspended",
]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  first_name: varchar("first_name", { length: 100 }).notNull(),
  last_name: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  phone: varchar("phone", { length: 20 }),
  password_hash: text("password_hash").notNull(),
  role: roleEnum("role").notNull(),
  status: statusEnum("status").notNull().default("active"),
  avatar_url: text("avatar_url"),
  device_token: text("device_token"),
  platform: varchar("platform", { length: 10 }),
  email_verified: boolean("email_verified").default(false),
  phone_verified: boolean("phone_verified").default(false),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  emailIdx: index("users_email_idx").on(t.email),
  roleIdx: index("users_role_idx").on(t.role),
}));

export const refresh_tokens = pgTable("refresh_tokens", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token_hash: text("token_hash").notNull(),
  expires_at: timestamp("expires_at").notNull(),
  revoked: boolean("revoked").default(false),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const otps = pgTable("otps", {
  id: uuid("id").primaryKey().defaultRandom(),
  user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  code: varchar("code", { length: 6 }).notNull(),
  purpose: varchar("purpose", { length: 30 }).notNull(),
  expires_at: timestamp("expires_at").notNull(),
  used: boolean("used").default(false),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
