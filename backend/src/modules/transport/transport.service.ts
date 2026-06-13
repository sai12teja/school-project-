import { eq, and, sql, desc } from "drizzle-orm";
import { db } from "../../db/client";
import {
  buses,
  routes,
  transport_assignments,
  transport_attendance,
  bus_tracking,
  students,
  users,
} from "../../db/schema";
import type {
  CreateBusInput,
  UpdateBusInput,
  CreateRouteInput,
  UpdateRouteInput,
  AssignStudentInput,
} from "./transport.validation";

type BusFilters = {
  status?: string;
};

type RouteFilters = {
  bus_id?: string;
};

type AssignmentFilters = {
  route_id?: string;
};

type AttendanceRecord = {
  student_id: string;
  boarded: boolean;
};

export const listBuses = async (filters: BusFilters) => {
  const conditions: any[] = [];
  if (filters.status) conditions.push(eq(buses.status, filters.status as any));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: buses.id,
      registration_no: buses.registration_no,
      model: buses.model,
      capacity: buses.capacity,
      driver_id: buses.driver_id,
      status: buses.status,
      gps_device_id: buses.gps_device_id,
      created_at: buses.created_at,
      updated_at: buses.updated_at,
      driver_first_name: users.first_name,
      driver_last_name: users.last_name,
      driver_phone: users.phone,
    })
    .from(buses)
    .leftJoin(users, eq(buses.driver_id, users.id))
    .where(where)
    .orderBy(buses.registration_no);

  return rows;
};

export const registerBus = async (input: CreateBusInput) => {
  const [inserted] = await db
    .insert(buses)
    .values({
      registration_no: input.registration_no,
      model: input.model,
      capacity: input.capacity,
      driver_id: input.driver_id,
      gps_device_id: input.gps_device_id,
      status: "active",
    })
    .returning();

  return inserted;
};

export const listRoutes = async (filters: RouteFilters) => {
  const conditions: any[] = [];
  if (filters.bus_id) conditions.push(eq(routes.bus_id, filters.bus_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: routes.id,
      name: routes.name,
      bus_id: routes.bus_id,
      stops: routes.stops,
      start_time: routes.start_time,
      end_time: routes.end_time,
      created_at: routes.created_at,
      updated_at: routes.updated_at,
      bus_registration: buses.registration_no,
      bus_model: buses.model,
      bus_capacity: buses.capacity,
    })
    .from(routes)
    .leftJoin(buses, eq(routes.bus_id, buses.id))
    .where(where)
    .orderBy(routes.name);

  return rows;
};

export const createRoute = async (input: CreateRouteInput) => {
  const [inserted] = await db
    .insert(routes)
    .values({
      name: input.name,
      bus_id: input.bus_id,
      stops: input.stops,
      start_time: input.start_time,
      end_time: input.end_time,
    })
    .returning();

  return inserted;
};

export const updateRoute = async (id: string, input: UpdateRouteInput) => {
  const existing = await db
    .select({ id: routes.id })
    .from(routes)
    .where(eq(routes.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ROUTE_NOT_FOUND", message: "Route not found" };
  }

  const [updated] = await db
    .update(routes)
    .set({ ...input, updated_at: new Date() })
    .where(eq(routes.id, id))
    .returning();

  return updated;
};

export const listTransportAssignments = async (filters: AssignmentFilters) => {
  const conditions: any[] = [];
  if (filters.route_id) conditions.push(eq(transport_assignments.route_id, filters.route_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: transport_assignments.id,
      student_id: transport_assignments.student_id,
      route_id: transport_assignments.route_id,
      pickup_stop: transport_assignments.pickup_stop,
      drop_stop: transport_assignments.drop_stop,
      created_at: transport_assignments.created_at,
      student_first_name: users.first_name,
      student_last_name: users.last_name,
      roll_number: students.roll_number,
      route_name: routes.name,
    })
    .from(transport_assignments)
    .innerJoin(students, eq(transport_assignments.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .innerJoin(routes, eq(transport_assignments.route_id, routes.id))
    .where(where)
    .orderBy(routes.name);

  return rows;
};

export const assignStudent = async (input: AssignStudentInput) => {
  // Check if student is already assigned to a route
  const existing = await db
    .select({ id: transport_assignments.id })
    .from(transport_assignments)
    .where(eq(transport_assignments.student_id, input.student_id))
    .limit(1);

  if (existing[0]) {
    // Update the existing assignment
    const [updated] = await db
      .update(transport_assignments)
      .set({
        route_id: input.route_id,
        pickup_stop: input.pickup_stop,
        drop_stop: input.drop_stop,
      })
      .where(eq(transport_assignments.id, existing[0].id))
      .returning();
    return updated;
  }

  const [inserted] = await db
    .insert(transport_assignments)
    .values({
      student_id: input.student_id,
      route_id: input.route_id,
      pickup_stop: input.pickup_stop,
      drop_stop: input.drop_stop,
    })
    .returning();

  return inserted;
};

export const getBusLocation = async (busId: string) => {
  const result = await db
    .select()
    .from(bus_tracking)
    .where(eq(bus_tracking.bus_id, busId))
    .orderBy(desc(bus_tracking.recorded_at))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "TRACKING_NOT_FOUND", message: "No tracking data found for this bus" };
  }

  return result[0];
};

export const getTransportAttendance = async (routeId: string, date?: string) => {
  const targetDate = date ?? new Date().toISOString().split("T")[0];

  const rows = await db
    .select({
      id: transport_attendance.id,
      route_id: transport_attendance.route_id,
      student_id: transport_attendance.student_id,
      date: transport_attendance.date,
      boarded: transport_attendance.boarded,
      marked_by: transport_attendance.marked_by,
      created_at: transport_attendance.created_at,
      student_first_name: users.first_name,
      student_last_name: users.last_name,
      roll_number: students.roll_number,
    })
    .from(transport_attendance)
    .innerJoin(students, eq(transport_attendance.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(
      and(
        eq(transport_attendance.route_id, routeId),
        eq(transport_attendance.date, targetDate)
      )
    )
    .orderBy(users.first_name);

  return rows;
};

export const markTransportAttendance = async (
  routeId: string,
  date: string,
  records: AttendanceRecord[],
  markedBy: string
) => {
  const results: any[] = [];

  for (const record of records) {
    const existing = await db
      .select({ id: transport_attendance.id })
      .from(transport_attendance)
      .where(
        and(
          eq(transport_attendance.route_id, routeId),
          eq(transport_attendance.student_id, record.student_id),
          eq(transport_attendance.date, date)
        )
      )
      .limit(1);

    if (existing[0]) {
      const [updated] = await db
        .update(transport_attendance)
        .set({
          boarded: record.boarded ? "true" : "false",
          marked_by: markedBy,
        })
        .where(eq(transport_attendance.id, existing[0].id))
        .returning();
      results.push(updated);
    } else {
      const [inserted] = await db
        .insert(transport_attendance)
        .values({
          route_id: routeId,
          student_id: record.student_id,
          date,
          boarded: record.boarded ? "true" : "false",
          marked_by: markedBy,
        })
        .returning();
      results.push(inserted);
    }
  }

  return { count: results.length, records: results };
};

export const updateBusTracking = async (
  busId: string,
  lat: number,
  lng: number,
  speed?: number
) => {
  const [inserted] = await db
    .insert(bus_tracking)
    .values({
      bus_id: busId,
      latitude: lat,
      longitude: lng,
      speed: speed,
    })
    .returning();

  return inserted;
};
