import {
  pgTable, uuid, varchar, text, timestamp, integer, real, pgEnum, date, index,
} from "drizzle-orm/pg-core";
import { users } from "./users";
import { students } from "./students";

export const busStatusEnum = pgEnum("bus_status", ["active", "inactive", "maintenance"]);

export const buses = pgTable("buses", {
  id: uuid("id").primaryKey().defaultRandom(),
  registration_no: varchar("registration_no", { length: 20 }).notNull().unique(),
  model: varchar("model", { length: 100 }),
  capacity: integer("capacity").notNull(),
  driver_id: uuid("driver_id").references(() => users.id),
  status: busStatusEnum("status").notNull().default("active"),
  gps_device_id: varchar("gps_device_id", { length: 100 }),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const routes = pgTable("routes", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 100 }).notNull(),
  bus_id: uuid("bus_id").references(() => buses.id),
  stops: text("stops").notNull(),
  start_time: text("start_time"),
  end_time: text("end_time"),
  created_at: timestamp("created_at").defaultNow().notNull(),
  updated_at: timestamp("updated_at").defaultNow().notNull(),
});

export const transport_assignments = pgTable("transport_assignments", {
  id: uuid("id").primaryKey().defaultRandom(),
  student_id: uuid("student_id").notNull().references(() => students.id),
  route_id: uuid("route_id").notNull().references(() => routes.id),
  pickup_stop: varchar("pickup_stop", { length: 100 }),
  drop_stop: varchar("drop_stop", { length: 100 }),
  created_at: timestamp("created_at").defaultNow().notNull(),
}, (t) => ({
  studentRouteIdx: index("transport_assign_student_idx").on(t.student_id),
}));

export const transport_attendance = pgTable("transport_attendance", {
  id: uuid("id").primaryKey().defaultRandom(),
  route_id: uuid("route_id").notNull().references(() => routes.id),
  student_id: uuid("student_id").notNull().references(() => students.id),
  date: date("date").notNull(),
  boarded: text("boarded").default("false"),
  marked_by: uuid("marked_by").references(() => users.id),
  created_at: timestamp("created_at").defaultNow().notNull(),
});

export const bus_tracking = pgTable("bus_tracking", {
  id: uuid("id").primaryKey().defaultRandom(),
  bus_id: uuid("bus_id").notNull().references(() => buses.id),
  latitude: real("latitude").notNull(),
  longitude: real("longitude").notNull(),
  speed: real("speed"),
  recorded_at: timestamp("recorded_at").defaultNow().notNull(),
}, (t) => ({
  busTimeIdx: index("bus_tracking_bus_time_idx").on(t.bus_id, t.recorded_at),
}));
