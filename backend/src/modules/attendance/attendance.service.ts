import { eq, and, gte, lte, sql, desc, inArray } from "drizzle-orm";
import { db } from "../../db/client";
import {
  attendance,
  leave_requests,
  students,
  users,
  classes,
} from "../../db/schema";
import type {
  UpdateAttendanceInput,
  LeaveRequestInput,
} from "./attendance.validation";

type AttendanceRecord = {
  student_id: string;
  status: "present" | "absent" | "late" | "od" | "leave";
  remarks?: string;
  check_in?: string;
  check_out?: string;
};

type AttendanceFilters = {
  class_id?: string;
  student_id?: string;
  from_date?: string;
  to_date?: string;
  page: number;
  limit: number;
  offset: number;
};

type LeaveFilters = {
  status?: string;
  page: number;
  limit: number;
  offset: number;
};

export const markBulkAttendance = async (
  classId: string,
  date: string,
  records: AttendanceRecord[],
  markedBy: string
) => {
  const results: any[] = [];

  for (const record of records) {
    // Check if record exists for this student/class/date
    const existing = await db
      .select({ id: attendance.id })
      .from(attendance)
      .where(
        and(
          eq(attendance.student_id, record.student_id),
          eq(attendance.class_id, classId),
          eq(attendance.date, date)
        )
      )
      .limit(1);

    if (existing[0]) {
      const [updated] = await db
        .update(attendance)
        .set({
          status: record.status as any,
          remarks: record.remarks,
          check_in: record.check_in as any,
          check_out: record.check_out as any,
          marked_by: markedBy,
        })
        .where(eq(attendance.id, existing[0].id))
        .returning();
      results.push(updated);
    } else {
      const [inserted] = await db
        .insert(attendance)
        .values({
          student_id: record.student_id,
          class_id: classId,
          date: date,
          status: record.status as any,
          marked_by: markedBy,
          remarks: record.remarks,
          check_in: record.check_in as any,
          check_out: record.check_out as any,
        })
        .returning();
      results.push(inserted);
    }
  }

  return results;
};

export const listAttendance = async (filters: AttendanceFilters) => {
  const { class_id, student_id, from_date, to_date, limit, offset } = filters;

  const conditions: any[] = [];
  if (class_id) conditions.push(eq(attendance.class_id, class_id));
  if (student_id) conditions.push(eq(attendance.student_id, student_id));
  if (from_date) conditions.push(gte(attendance.date, from_date));
  if (to_date) conditions.push(lte(attendance.date, to_date));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: attendance.id,
        student_id: attendance.student_id,
        class_id: attendance.class_id,
        date: attendance.date,
        status: attendance.status,
        marked_by: attendance.marked_by,
        remarks: attendance.remarks,
        check_in: attendance.check_in,
        check_out: attendance.check_out,
        created_at: attendance.created_at,
        first_name: users.first_name,
        last_name: users.last_name,
      })
      .from(attendance)
      .innerJoin(students, eq(attendance.student_id, students.id))
      .innerJoin(users, eq(students.user_id, users.id))
      .where(where)
      .orderBy(desc(attendance.date))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(attendance)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const getStudentAttendance = async (
  studentId: string,
  filters: Omit<AttendanceFilters, "student_id">
) => {
  return listAttendance({ ...filters, student_id: studentId });
};

export const updateAttendance = async (
  id: string,
  input: UpdateAttendanceInput,
  updatedBy: string
) => {
  const existing = await db
    .select({ id: attendance.id })
    .from(attendance)
    .where(eq(attendance.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ATTENDANCE_NOT_FOUND", message: "Attendance record not found" };
  }

  const [updated] = await db
    .update(attendance)
    .set({
      ...(input.status && { status: input.status as any }),
      ...(input.remarks !== undefined && { remarks: input.remarks }),
      ...(input.check_in !== undefined && { check_in: input.check_in as any }),
      ...(input.check_out !== undefined && { check_out: input.check_out as any }),
      marked_by: updatedBy,
    })
    .where(eq(attendance.id, id))
    .returning();

  return updated;
};

export const getDailySheet = async (classId: string, date: string) => {
  const result = await db
    .select({
      id: attendance.id,
      student_id: attendance.student_id,
      class_id: attendance.class_id,
      date: attendance.date,
      status: attendance.status,
      remarks: attendance.remarks,
      check_in: attendance.check_in,
      check_out: attendance.check_out,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
    })
    .from(attendance)
    .innerJoin(students, eq(attendance.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(and(eq(attendance.class_id, classId), eq(attendance.date, date)))
    .orderBy(students.roll_number);

  return result;
};

export const getAttendanceSummary = async (studentId: string) => {
  const result = await db
    .select({
      status: attendance.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .where(eq(attendance.student_id, studentId))
    .groupBy(attendance.status);

  const summary: Record<string, number> = {
    present: 0,
    absent: 0,
    late: 0,
    od: 0,
    leave: 0,
  };

  for (const row of result) {
    summary[row.status] = row.count;
  }

  const total = Object.values(summary).reduce((a, b) => a + b, 0);
  const percentage = total > 0 ? ((summary.present + summary.late) / total) * 100 : 0;

  return { ...summary, total, percentage: Math.round(percentage * 100) / 100 };
};

export const bulkUpload = async (records: any[]) => {
  const inserted = await db
    .insert(attendance)
    .values(
      records.map((r) => ({
        student_id: r.student_id,
        class_id: r.class_id,
        date: r.date,
        status: r.status as any,
        marked_by: r.marked_by,
        remarks: r.remarks,
        check_in: r.check_in,
        check_out: r.check_out,
      }))
    )
    .returning();

  return inserted;
};

export const getAttendanceReport = async (
  classId: string,
  fromDate: string,
  toDate: string
) => {
  const result = await db
    .select({
      date: attendance.date,
      status: attendance.status,
      count: sql<number>`count(*)::int`,
    })
    .from(attendance)
    .where(
      and(
        eq(attendance.class_id, classId),
        gte(attendance.date, fromDate),
        lte(attendance.date, toDate)
      )
    )
    .groupBy(attendance.date, attendance.status)
    .orderBy(attendance.date);

  // Transform to date-keyed object
  const report: Record<string, Record<string, number>> = {};
  for (const row of result) {
    if (!report[row.date]) {
      report[row.date] = { present: 0, absent: 0, late: 0, od: 0, leave: 0 };
    }
    report[row.date][row.status] = row.count;
  }

  return report;
};

export const createLeaveRequest = async (
  requesterId: string,
  requesterType: string,
  input: LeaveRequestInput
) => {
  const [inserted] = await db
    .insert(leave_requests)
    .values({
      requester_id: requesterId,
      requester_type: requesterType,
      from_date: input.from_date,
      to_date: input.to_date,
      reason: input.reason,
    })
    .returning();

  return inserted;
};

export const listLeaveRequests = async (filters: LeaveFilters) => {
  const { status, limit, offset } = filters;

  const where = status ? eq(leave_requests.status, status as any) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select()
      .from(leave_requests)
      .where(where)
      .orderBy(desc(leave_requests.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(leave_requests)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const approveLeaveRequest = async (
  id: string,
  reviewerId: string,
  status: "approved" | "rejected"
) => {
  const existing = await db
    .select({ id: leave_requests.id })
    .from(leave_requests)
    .where(eq(leave_requests.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "LEAVE_REQUEST_NOT_FOUND", message: "Leave request not found" };
  }

  const [updated] = await db
    .update(leave_requests)
    .set({
      status: status as any,
      reviewed_by: reviewerId,
      updated_at: new Date(),
    })
    .where(eq(leave_requests.id, id))
    .returning();

  return updated;
};

export const markQRAttendance = async (
  classId: string,
  date: string,
  studentId: string,
  markedBy: string
) => {
  const existing = await db
    .select({ id: attendance.id })
    .from(attendance)
    .where(
      and(
        eq(attendance.student_id, studentId),
        eq(attendance.class_id, classId),
        eq(attendance.date, date)
      )
    )
    .limit(1);

  if (existing[0]) {
    const [updated] = await db
      .update(attendance)
      .set({
        status: "present" as any,
        marked_by: markedBy,
      })
      .where(eq(attendance.id, existing[0].id))
      .returning();
    return updated;
  }

  const [inserted] = await db
    .insert(attendance)
    .values({
      student_id: studentId,
      class_id: classId,
      date: date,
      status: "present" as any,
      marked_by: markedBy,
    })
    .returning();

  return inserted;
};

export const getMonthlyReport = async (
  classId: string,
  month: number,
  year: number
) => {
  const startDate = `${year}-${String(month).padStart(2, "0")}-01`;
  const lastDay = new Date(year, month, 0).getDate();
  const endDate = `${year}-${String(month).padStart(2, "0")}-${String(lastDay).padStart(2, "0")}`;

  const result = await db
    .select({
      student_id: attendance.student_id,
      status: attendance.status,
      count: sql<number>`count(*)::int`,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
    })
    .from(attendance)
    .innerJoin(students, eq(attendance.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(
      and(
        eq(attendance.class_id, classId),
        gte(attendance.date, startDate),
        lte(attendance.date, endDate)
      )
    )
    .groupBy(
      attendance.student_id,
      attendance.status,
      users.first_name,
      users.last_name,
      students.roll_number
    )
    .orderBy(students.roll_number);

  // Aggregate by student
  const studentMap: Record<
    string,
    {
      student_id: string;
      first_name: string;
      last_name: string;
      roll_number: string;
      present: number;
      absent: number;
      late: number;
      od: number;
      leave: number;
      total: number;
      percentage: number;
    }
  > = {};

  for (const row of result) {
    if (!studentMap[row.student_id]) {
      studentMap[row.student_id] = {
        student_id: row.student_id,
        first_name: row.first_name,
        last_name: row.last_name,
        roll_number: row.roll_number,
        present: 0,
        absent: 0,
        late: 0,
        od: 0,
        leave: 0,
        total: 0,
        percentage: 0,
      };
    }
    (studentMap[row.student_id] as any)[row.status] = row.count;
  }

  // Calculate totals and percentages
  for (const entry of Object.values(studentMap)) {
    entry.total = entry.present + entry.absent + entry.late + entry.od + entry.leave;
    entry.percentage =
      entry.total > 0
        ? Math.round(((entry.present + entry.late) / entry.total) * 10000) / 100
        : 0;
  }

  return Object.values(studentMap);
};
