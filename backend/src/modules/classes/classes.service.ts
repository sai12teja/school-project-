import { eq, and, ilike, sql, desc, count } from "drizzle-orm";
import { db } from "../../db/client";
import {
  classes,
  sections,
  subjects,
  class_subjects,
  academic_years,
  students,
  users,
} from "../../db/schema";
import type {
  CreateClassInput,
  UpdateClassInput,
  CreateSectionInput,
  CreateSubjectInput,
  CreateAcademicYearInput,
  AssignSubjectToClassInput,
} from "./classes.validation";

type ClassFilters = {
  academic_year_id?: string;
  search?: string;
  page: number;
  limit: number;
  offset: number;
};

type SubjectFilters = {
  search?: string;
  page: number;
  limit: number;
  offset: number;
};

export const listClasses = async (filters: ClassFilters) => {
  const { academic_year_id, search, limit, offset } = filters;

  const conditions: any[] = [];
  if (academic_year_id) conditions.push(eq(classes.academic_year_id, academic_year_id));
  if (search) conditions.push(ilike(classes.name, `%${search}%`));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: classes.id,
        name: classes.name,
        grade_level: classes.grade_level,
        academic_year_id: classes.academic_year_id,
        class_teacher_id: classes.class_teacher_id,
        capacity: classes.capacity,
        created_at: classes.created_at,
        updated_at: classes.updated_at,
        student_count: sql<number>`(
          select count(*) from students s where s.class_id = ${classes.id}
        )::int`,
      })
      .from(classes)
      .where(where)
      .orderBy(desc(classes.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(classes)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createClass = async (input: CreateClassInput) => {
  const [inserted] = await db
    .insert(classes)
    .values({
      name: input.name,
      grade_level: input.grade_level,
      academic_year_id: input.academic_year_id,
      class_teacher_id: input.class_teacher_id,
      capacity: input.capacity,
    })
    .returning();

  return inserted;
};

export const getClassById = async (id: string) => {
  const result = await db
    .select({
      id: classes.id,
      name: classes.name,
      grade_level: classes.grade_level,
      academic_year_id: classes.academic_year_id,
      class_teacher_id: classes.class_teacher_id,
      capacity: classes.capacity,
      created_at: classes.created_at,
      updated_at: classes.updated_at,
      student_count: sql<number>`(
        select count(*) from students s where s.class_id = ${classes.id}
      )::int`,
    })
    .from(classes)
    .where(eq(classes.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "CLASS_NOT_FOUND", message: "Class not found" };
  }

  return result[0];
};

export const updateClass = async (id: string, input: UpdateClassInput) => {
  const existing = await db
    .select({ id: classes.id })
    .from(classes)
    .where(eq(classes.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "CLASS_NOT_FOUND", message: "Class not found" };
  }

  const [updated] = await db
    .update(classes)
    .set({ ...input, updated_at: new Date() })
    .where(eq(classes.id, id))
    .returning();

  return updated;
};

export const deleteClass = async (id: string) => {
  const existing = await db
    .select({ id: classes.id })
    .from(classes)
    .where(eq(classes.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "CLASS_NOT_FOUND", message: "Class not found" };
  }

  await db.delete(classes).where(eq(classes.id, id));

  return { id };
};

export const listSections = async (classId: string) => {
  const result = await db
    .select()
    .from(sections)
    .where(eq(sections.class_id, classId))
    .orderBy(sections.name);

  return result;
};

export const addSection = async (classId: string, input: CreateSectionInput) => {
  const [inserted] = await db
    .insert(sections)
    .values({
      class_id: classId,
      name: input.name,
      capacity: input.capacity,
    })
    .returning();

  return inserted;
};

export const listClassSubjects = async (classId: string) => {
  const result = await db
    .select({
      id: class_subjects.id,
      class_id: class_subjects.class_id,
      subject_id: class_subjects.subject_id,
      teacher_id: class_subjects.teacher_id,
      created_at: class_subjects.created_at,
      subject_name: subjects.name,
      subject_code: subjects.code,
      subject_description: subjects.description,
    })
    .from(class_subjects)
    .innerJoin(subjects, eq(class_subjects.subject_id, subjects.id))
    .where(eq(class_subjects.class_id, classId))
    .orderBy(subjects.name);

  return result;
};

export const assignSubjectToClass = async (
  classId: string,
  subjectId: string,
  teacherId?: string
) => {
  const [inserted] = await db
    .insert(class_subjects)
    .values({
      class_id: classId,
      subject_id: subjectId,
      teacher_id: teacherId,
    })
    .returning();

  return inserted;
};

export const listAllSubjects = async (filters: SubjectFilters) => {
  const { search, limit, offset } = filters;

  const where = search ? ilike(subjects.name, `%${search}%`) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select()
      .from(subjects)
      .where(where)
      .orderBy(subjects.name)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(subjects)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createSubject = async (input: CreateSubjectInput) => {
  const [inserted] = await db
    .insert(subjects)
    .values({
      name: input.name,
      code: input.code,
      description: input.description,
    })
    .returning();

  return inserted;
};

export const listAcademicYears = async () => {
  const result = await db
    .select()
    .from(academic_years)
    .orderBy(desc(academic_years.created_at));

  return result;
};

export const createAcademicYear = async (input: CreateAcademicYearInput) => {
  const [inserted] = await db
    .insert(academic_years)
    .values({
      name: input.name,
      start_date: input.start_date,
      end_date: input.end_date,
    })
    .returning();

  return inserted;
};

export const setActiveAcademicYear = async (id: string) => {
  const existing = await db
    .select({ id: academic_years.id })
    .from(academic_years)
    .where(eq(academic_years.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ACADEMIC_YEAR_NOT_FOUND", message: "Academic year not found" };
  }

  await db
    .update(academic_years)
    .set({ is_active: "false" });

  const [updated] = await db
    .update(academic_years)
    .set({ is_active: "true" })
    .where(eq(academic_years.id, id))
    .returning();

  return updated;
};
