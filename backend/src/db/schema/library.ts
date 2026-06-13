import {
  pgTable, uuid, varchar, text, timestamp, integer, real, pgEnum, date, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";

export const reservationStatusEnum = pgEnum("reservation_status", [
  "active", "fulfilled", "cancelled",
]);

export const books = pgTable("books", {
  id: uuid("id").primaryKey().defaultRandom(),
  title: varchar("title", { length: 300 }).notNull(),
  author: varchar("author", { length: 200 }).notNull(),
  isbn: varchar("isbn", { length: 20 }).unique(),
  category: varchar("category", { length: 100 }),
  publisher: varchar("publisher", { length: 200 }),
  edition: varchar("edition", { length: 50 }),
  total_copies: integer("total_copies").notNull().default(1),
  available_copies: integer("available_copies").notNull().default(1),
  shelf_location: varchar("shelf_location", { length: 50 }),
  cover_url: text("cover_url"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
}, (t) => ({
  isbnIdx: index("books_isbn_idx").on(t.isbn),
  titleIdx: index("books_title_idx").on(t.title),
}));

export const book_issues = pgTable("book_issues", {
  id: uuid("id").primaryKey().defaultRandom(),
  book_id: uuid("book_id").notNull().references(() => books.id),
  member_id: uuid("member_id").notNull().references(() => users.id),
  issued_by: uuid("issued_by").notNull().references(() => users.id),
  issued_at: timestamp("issued_at").defaultNow().notNull(),
  due_date: date("due_date").notNull(),
  returned_at: timestamp("returned_at"),
  fine_amount: real("fine_amount").default(0),
  fine_paid: text("fine_paid").default("false"),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  memberIdx: index("book_issues_member_idx").on(t.member_id),
}));

export const book_reservations = pgTable("book_reservations", {
  id: uuid("id").primaryKey().defaultRandom(),
  book_id: uuid("book_id").notNull().references(() => books.id),
  member_id: uuid("member_id").notNull().references(() => users.id),
  reserved_at: timestamp("reserved_at").defaultNow().notNull(),
  status: reservationStatusEnum("status").notNull().default("active"),
  created_at: timestamp("created_at").defaultNow().notNull(),
});
