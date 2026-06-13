import { eq, and, sql, asc } from "drizzle-orm";
import { db } from "../../db/client";
import {
  timetable,
  periods,
  substitutions,
  subjects,
  teachers,
  classes,
  users,
  teacher_subjects,
} from "../../db/schema";
import type {
  CreateTimetableEntryInput,
  UpdateTimetableEntryInput,
  CreatePeriodInput,
  AddSubstitutionInput,
} from "./timetable.validation";

type TimetableFilters = {
  class_id?: string;
  academic_year_id?: string;
};

export const getMasterTimetable = async (filters: TimetableFilters) => {
  const conditions: any[] = [];
  if (filters.class_id) conditions.push(eq(timetable.class_id, filters.class_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const rows = await db
    .select({
      id: timetable.id,
      class_id: timetable.class_id,
      subject_id: timetable.subject_id,
      teacher_id: timetable.teacher_id,
      period_id: timetable.period_id,
      day: timetable.day,
      room: timetable.room,
      created_at: timetable.created_at,
      updated_at: timetable.updated_at,
      subject_name: subjects.name,
      subject_code: subjects.code,
      period_name: periods.name,
      period_start_time: periods.start_time,
      period_end_time: periods.end_time,
      period_order: periods.order_num,
      teacher_first_name: users.first_name,
      teacher_last_name: users.last_name,
      class_name: classes.name,
      grade_level: classes.grade_level,
    })
    .from(timetable)
    .innerJoin(subjects, eq(timetable.subject_id, subjects.id))
    .innerJoin(periods, eq(timetable.period_id, periods.id))
    .innerJoin(teachers, eq(timetable.teacher_id, teachers.id))
    .innerJoin(users, eq(teachers.user_id, users.id))
    .innerJoin(classes, eq(timetable.class_id, classes.id))
    .where(where)
    .orderBy(timetable.day, asc(periods.order_num));

  return rows;
};

export const createTimetableEntry = async (
  input: CreateTimetableEntryInput,
  createdBy: string
) => {
  // Check for conflict: same class + day + period
  const conflict = await db
    .select({ id: timetable.id })
    .from(timetable)
    .where(
      and(
        eq(timetable.class_id, input.class_id),
        eq(timetable.day, input.day),
        eq(timetable.period_id, input.period_id)
      )
    )
    .limit(1);

  if (conflict[0]) {
    throw {
      status: 409,
      code: "TIMETABLE_CONFLICT",
      message: "A timetable entry already exists for this class, day, and period",
    };
  }

  const [inserted] = await db
    .insert(timetable)
    .values({
      class_id: input.class_id,
      subject_id: input.subject_id,
      teacher_id: input.teacher_id,
      period_id: input.period_id,
      day: input.day,
      room: input.room,
    })
    .returning();

  return inserted;
};

export const getClassTimetable = async (classId: string) => {
  const rows = await db
    .select({
      id: timetable.id,
      day: timetable.day,
      room: timetable.room,
      subject_id: timetable.subject_id,
      teacher_id: timetable.teacher_id,
      period_id: timetable.period_id,
      subject_name: subjects.name,
      subject_code: subjects.code,
      period_name: periods.name,
      period_start_time: periods.start_time,
      period_end_time: periods.end_time,
      period_order: periods.order_num,
      teacher_first_name: users.first_name,
      teacher_last_name: users.last_name,
    })
    .from(timetable)
    .innerJoin(subjects, eq(timetable.subject_id, subjects.id))
    .innerJoin(periods, eq(timetable.period_id, periods.id))
    .innerJoin(teachers, eq(timetable.teacher_id, teachers.id))
    .innerJoin(users, eq(teachers.user_id, users.id))
    .where(eq(timetable.class_id, classId))
    .orderBy(timetable.day, asc(periods.order_num));

  // Group by day
  const grouped: Record<string, typeof rows> = {};
  const dayOrder = [
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  ];
  for (const day of dayOrder) {
    grouped[day] = rows.filter((r) => r.day === day);
  }

  return grouped;
};

export const getTeacherTimetable = async (teacherId: string) => {
  const rows = await db
    .select({
      id: timetable.id,
      day: timetable.day,
      room: timetable.room,
      subject_id: timetable.subject_id,
      class_id: timetable.class_id,
      period_id: timetable.period_id,
      subject_name: subjects.name,
      subject_code: subjects.code,
      period_name: periods.name,
      period_start_time: periods.start_time,
      period_end_time: periods.end_time,
      period_order: periods.order_num,
      class_name: classes.name,
      grade_level: classes.grade_level,
    })
    .from(timetable)
    .innerJoin(subjects, eq(timetable.subject_id, subjects.id))
    .innerJoin(periods, eq(timetable.period_id, periods.id))
    .innerJoin(classes, eq(timetable.class_id, classes.id))
    .where(eq(timetable.teacher_id, teacherId))
    .orderBy(timetable.day, asc(periods.order_num));

  // Group by day
  const grouped: Record<string, typeof rows> = {};
  const dayOrder = [
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
  ];
  for (const day of dayOrder) {
    grouped[day] = rows.filter((r) => r.day === day);
  }

  return grouped;
};

export const updateTimetableEntry = async (
  id: string,
  input: UpdateTimetableEntryInput
) => {
  const existing = await db
    .select({ id: timetable.id })
    .from(timetable)
    .where(eq(timetable.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "TIMETABLE_NOT_FOUND", message: "Timetable entry not found" };
  }

  // Check conflict if day/period/class is being changed
  if (input.class_id || input.day || input.period_id) {
    const current = await db
      .select()
      .from(timetable)
      .where(eq(timetable.id, id))
      .limit(1);

    const checkClass = input.class_id ?? current[0].class_id;
    const checkDay = input.day ?? current[0].day;
    const checkPeriod = input.period_id ?? current[0].period_id;

    const conflict = await db
      .select({ id: timetable.id })
      .from(timetable)
      .where(
        and(
          eq(timetable.class_id, checkClass),
          eq(timetable.day, checkDay),
          eq(timetable.period_id, checkPeriod),
          sql`${timetable.id} != ${id}`
        )
      )
      .limit(1);

    if (conflict[0]) {
      throw {
        status: 409,
        code: "TIMETABLE_CONFLICT",
        message: "A timetable entry already exists for this class, day, and period",
      };
    }
  }

  const [updated] = await db
    .update(timetable)
    .set({ ...input, updated_at: new Date() })
    .where(eq(timetable.id, id))
    .returning();

  return updated;
};

export const deleteTimetableEntry = async (id: string) => {
  const existing = await db
    .select({ id: timetable.id })
    .from(timetable)
    .where(eq(timetable.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "TIMETABLE_NOT_FOUND", message: "Timetable entry not found" };
  }

  await db.delete(timetable).where(eq(timetable.id, id));
  return { id };
};

export const autoGenerateTimetable = async (
  classIds: string[],
  academicYearId: string
) => {
  const allPeriods = await db
    .select()
    .from(periods)
    .orderBy(asc(periods.order_num));

  if (!allPeriods.length) {
    throw { status: 422, code: "NO_PERIODS", message: "No periods configured. Create periods first." };
  }

  const days: Array<
    "monday" | "tuesday" | "wednesday" | "thursday" | "friday"
  > = ["monday", "tuesday", "wednesday", "thursday", "friday"];

  const entries: Array<{
    class_id: string;
    subject_id: string;
    teacher_id: string;
    period_id: string;
    day: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
  }> = [];

  for (const classId of classIds) {
    // Get teacher_subjects for this class
    const teacherSubjectsForClass = await db
      .select({
        teacher_id: teacher_subjects.teacher_id,
        subject_id: teacher_subjects.subject_id,
      })
      .from(teacher_subjects)
      .where(eq(teacher_subjects.class_id, classId));

    if (!teacherSubjectsForClass.length) continue;

    // Remove any existing auto-generated entries for this class
    await db.delete(timetable).where(eq(timetable.class_id, classId));

    let slotIndex = 0;
    let tsIndex = 0;

    // Assign in round-robin: iterate day/period slots and assign teacher_subjects
    for (const day of days) {
      for (const period of allPeriods) {
        if (tsIndex >= teacherSubjectsForClass.length) tsIndex = 0;
        const ts = teacherSubjectsForClass[tsIndex];
        entries.push({
          class_id: classId,
          subject_id: ts.subject_id,
          teacher_id: ts.teacher_id,
          period_id: period.id,
          day,
        });
        tsIndex++;
        slotIndex++;
      }
    }
  }

  if (!entries.length) {
    return { generated: 0, message: "No teacher-subject assignments found for given classes" };
  }

  const inserted = await db.insert(timetable).values(entries).returning();
  return { generated: inserted.length };
};

export const listPeriods = async () => {
  const rows = await db
    .select()
    .from(periods)
    .orderBy(asc(periods.order_num));
  return rows;
};

export const createPeriod = async (input: CreatePeriodInput) => {
  const [inserted] = await db
    .insert(periods)
    .values({
      name: input.name,
      start_time: input.start_time,
      end_time: input.end_time,
      order_num: input.order_num,
    })
    .returning();

  return inserted;
};

export const addSubstitution = async (
  input: AddSubstitutionInput,
  createdBy: string
) => {
  const entry = await db
    .select({ id: timetable.id })
    .from(timetable)
    .where(eq(timetable.id, input.timetable_id))
    .limit(1);

  if (!entry[0]) {
    throw { status: 404, code: "TIMETABLE_NOT_FOUND", message: "Timetable entry not found" };
  }

  const [inserted] = await db
    .insert(substitutions)
    .values({
      timetable_id: input.timetable_id,
      original_teacher_id: input.original_teacher_id,
      substitute_teacher_id: input.substitute_teacher_id,
      date: input.date,
      reason: input.reason,
      created_by: createdBy,
    })
    .returning();

  return inserted;
};

export const listTodaySubstitutions = async () => {
  const today = new Date().toISOString().split("T")[0];

  const rows = await db
    .select({
      id: substitutions.id,
      timetable_id: substitutions.timetable_id,
      date: substitutions.date,
      reason: substitutions.reason,
      created_at: substitutions.created_at,
      original_teacher_id: substitutions.original_teacher_id,
      substitute_teacher_id: substitutions.substitute_teacher_id,
    })
    .from(substitutions)
    .where(eq(substitutions.date, today));

  return rows;
};
