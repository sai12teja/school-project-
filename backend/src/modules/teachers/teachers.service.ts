import { eq, ilike, and, or, desc, sql } from "drizzle-orm";
import { db } from "../../db/client";
import {
  teachers,
  users,
  teacher_subjects,
  teacher_leaves,
  teacher_performance,
  subjects,
  classes,
  timetable,
  periods,
} from "../../db/schema";
import type {
  CreateTeacherInput,
  UpdateTeacherInput,
  AssignSubjectInput,
  AddLeaveInput,
} from "./teachers.validation";

type TeacherFilters = {
  search?: string;
  department?: string;
  page: number;
  limit: number;
  offset: number;
};

export const listTeachers = async (filters: TeacherFilters) => {
  const { search, department, limit, offset } = filters;

  const conditions: any[] = [];

  if (department) {
    conditions.push(eq(teachers.department, department));
  }
  if (search) {
    conditions.push(
      or(
        ilike(users.first_name, `%${search}%`),
        ilike(users.last_name, `%${search}%`),
        ilike(teachers.employee_id, `%${search}%`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: teachers.id,
        user_id: teachers.user_id,
        employee_id: teachers.employee_id,
        qualification: teachers.qualification,
        specialization: teachers.specialization,
        experience_years: teachers.experience_years,
        joining_date: teachers.joining_date,
        department: teachers.department,
        salary: teachers.salary,
        created_at: teachers.created_at,
        updated_at: teachers.updated_at,
        first_name: users.first_name,
        last_name: users.last_name,
        email: users.email,
        phone: users.phone,
        avatar_url: users.avatar_url,
        status: users.status,
      })
      .from(teachers)
      .innerJoin(users, eq(teachers.user_id, users.id))
      .where(where)
      .orderBy(desc(teachers.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(teachers)
      .innerJoin(users, eq(teachers.user_id, users.id))
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createTeacher = async (input: CreateTeacherInput) => {
  const [inserted] = await db
    .insert(teachers)
    .values({
      user_id: input.user_id,
      employee_id: input.employee_id,
      qualification: input.qualification,
      specialization: input.specialization,
      experience_years: input.experience_years,
      joining_date: input.joining_date,
      department: input.department,
      salary: input.salary,
    })
    .returning();

  return inserted;
};

export const getTeacherById = async (id: string) => {
  const result = await db
    .select({
      id: teachers.id,
      user_id: teachers.user_id,
      employee_id: teachers.employee_id,
      qualification: teachers.qualification,
      specialization: teachers.specialization,
      experience_years: teachers.experience_years,
      joining_date: teachers.joining_date,
      department: teachers.department,
      salary: teachers.salary,
      created_at: teachers.created_at,
      updated_at: teachers.updated_at,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
      avatar_url: users.avatar_url,
      status: users.status,
    })
    .from(teachers)
    .innerJoin(users, eq(teachers.user_id, users.id))
    .where(eq(teachers.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "TEACHER_NOT_FOUND", message: "Teacher not found" };
  }

  return result[0];
};

export const updateTeacher = async (id: string, input: UpdateTeacherInput) => {
  const existing = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(eq(teachers.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "TEACHER_NOT_FOUND", message: "Teacher not found" };
  }

  const { user_id, ...updateData } = input;

  const [updated] = await db
    .update(teachers)
    .set({ ...updateData, updated_at: new Date() })
    .where(eq(teachers.id, id))
    .returning();

  return updated;
};

export const deleteTeacher = async (id: string) => {
  const existing = await db
    .select({ id: teachers.id })
    .from(teachers)
    .where(eq(teachers.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "TEACHER_NOT_FOUND", message: "Teacher not found" };
  }

  await db.delete(teachers).where(eq(teachers.id, id));

  return { id };
};

export const getTeacherSubjects = async (teacherId: string) => {
  const result = await db
    .select({
      id: teacher_subjects.id,
      teacher_id: teacher_subjects.teacher_id,
      subject_id: teacher_subjects.subject_id,
      class_id: teacher_subjects.class_id,
      created_at: teacher_subjects.created_at,
      subject_name: subjects.name,
      subject_code: subjects.code,
      subject_description: subjects.description,
    })
    .from(teacher_subjects)
    .innerJoin(subjects, eq(teacher_subjects.subject_id, subjects.id))
    .where(eq(teacher_subjects.teacher_id, teacherId))
    .orderBy(subjects.name);

  return result;
};

export const assignSubject = async (
  teacherId: string,
  input: AssignSubjectInput
) => {
  const [inserted] = await db
    .insert(teacher_subjects)
    .values({
      teacher_id: teacherId,
      subject_id: input.subject_id,
      class_id: input.class_id,
    })
    .returning();

  return inserted;
};

export const removeSubject = async (teacherId: string, subjectId: string) => {
  await db
    .delete(teacher_subjects)
    .where(
      and(
        eq(teacher_subjects.teacher_id, teacherId),
        eq(teacher_subjects.subject_id, subjectId)
      )
    );

  return { teacher_id: teacherId, subject_id: subjectId };
};

export const getTeacherTimetable = async (teacherId: string) => {
  const result = await db
    .select({
      id: timetable.id,
      class_id: timetable.class_id,
      subject_id: timetable.subject_id,
      teacher_id: timetable.teacher_id,
      period_id: timetable.period_id,
      day: timetable.day,
      room: timetable.room,
      period_name: periods.name,
      period_start: periods.start_time,
      period_end: periods.end_time,
      period_order: periods.order_num,
      subject_name: subjects.name,
      subject_code: subjects.code,
      class_name: classes.name,
    })
    .from(timetable)
    .innerJoin(periods, eq(timetable.period_id, periods.id))
    .innerJoin(subjects, eq(timetable.subject_id, subjects.id))
    .innerJoin(classes, eq(timetable.class_id, classes.id))
    .where(eq(timetable.teacher_id, teacherId))
    .orderBy(timetable.day, periods.order_num);

  return result;
};

export const getTeacherLeaves = async (teacherId: string) => {
  const result = await db
    .select()
    .from(teacher_leaves)
    .where(eq(teacher_leaves.teacher_id, teacherId))
    .orderBy(desc(teacher_leaves.created_at));

  return result;
};

export const requestLeave = async (teacherId: string, input: AddLeaveInput) => {
  const [inserted] = await db
    .insert(teacher_leaves)
    .values({
      teacher_id: teacherId,
      leave_type: input.leave_type,
      from_date: input.from_date,
      to_date: input.to_date,
      reason: input.reason,
    })
    .returning();

  return inserted;
};

export const getTeacherPerformance = async (teacherId: string) => {
  const result = await db
    .select()
    .from(teacher_performance)
    .where(eq(teacher_performance.teacher_id, teacherId))
    .orderBy(desc(teacher_performance.created_at));

  return result;
};
