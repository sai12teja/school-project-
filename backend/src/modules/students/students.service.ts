import { eq, ilike, and, or, desc, sql } from "drizzle-orm";
import { db } from "../../db/client";
import {
  students,
  users,
  guardians,
  student_documents,
  academic_history,
} from "../../db/schema";
import { uploadFile } from "../../lib/cloudinary";
import type { CreateStudentInput, UpdateStudentInput, AddGuardianInput, PromoteInput } from "./students.validation";

type StudentFilters = {
  class_id?: string;
  status?: string;
  search?: string;
  page: number;
  limit: number;
  offset: number;
};

export const listStudents = async (filters: StudentFilters) => {
  const { class_id, status, search, limit, offset } = filters;

  const conditions: any[] = [];

  if (class_id) {
    conditions.push(eq(students.class_id, class_id));
  }
  if (status) {
    conditions.push(eq(students.status, status as any));
  }
  if (search) {
    conditions.push(
      or(
        ilike(students.roll_number, `%${search}%`),
        ilike(users.first_name, `%${search}%`),
        ilike(users.last_name, `%${search}%`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: students.id,
        user_id: students.user_id,
        roll_number: students.roll_number,
        admission_no: students.admission_no,
        class_id: students.class_id,
        section_id: students.section_id,
        date_of_birth: students.date_of_birth,
        gender: students.gender,
        blood_group: students.blood_group,
        address: students.address,
        admission_date: students.admission_date,
        status: students.status,
        created_at: students.created_at,
        updated_at: students.updated_at,
        first_name: users.first_name,
        last_name: users.last_name,
        email: users.email,
        phone: users.phone,
        avatar_url: users.avatar_url,
      })
      .from(students)
      .innerJoin(users, eq(students.user_id, users.id))
      .where(where)
      .orderBy(desc(students.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(students)
      .innerJoin(users, eq(students.user_id, users.id))
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createStudent = async (userId: string, input: CreateStudentInput) => {
  const [inserted] = await db
    .insert(students)
    .values({
      user_id: userId,
      roll_number: input.roll_number,
      admission_no: input.admission_no,
      class_id: input.class_id,
      section_id: input.section_id,
      date_of_birth: input.date_of_birth,
      gender: input.gender as any,
      blood_group: input.blood_group,
      address: input.address as any,
      admission_date: input.admission_date,
    })
    .returning();

  return inserted;
};

export const getStudentById = async (id: string) => {
  const result = await db
    .select({
      id: students.id,
      user_id: students.user_id,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
      class_id: students.class_id,
      section_id: students.section_id,
      date_of_birth: students.date_of_birth,
      gender: students.gender,
      blood_group: students.blood_group,
      address: students.address,
      admission_date: students.admission_date,
      status: students.status,
      created_at: students.created_at,
      updated_at: students.updated_at,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
      avatar_url: users.avatar_url,
    })
    .from(students)
    .innerJoin(users, eq(students.user_id, users.id))
    .where(eq(students.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  return result[0];
};

export const updateStudent = async (id: string, input: UpdateStudentInput) => {
  const existing = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  const [updated] = await db
    .update(students)
    .set({
      ...input,
      gender: input.gender as any,
      address: input.address as any,
      updated_at: new Date(),
    })
    .where(eq(students.id, id))
    .returning();

  return updated;
};

export const deleteStudent = async (id: string) => {
  const existing = await db
    .select({ id: students.id })
    .from(students)
    .where(eq(students.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  await db
    .update(students)
    .set({ status: "archived" as any, updated_at: new Date() })
    .where(eq(students.id, id));

  return { id };
};

export const getAcademicHistory = async (studentId: string) => {
  const result = await db
    .select()
    .from(academic_history)
    .where(eq(academic_history.student_id, studentId))
    .orderBy(desc(academic_history.created_at));

  return result;
};

export const listDocuments = async (studentId: string) => {
  const result = await db
    .select()
    .from(student_documents)
    .where(eq(student_documents.student_id, studentId))
    .orderBy(desc(student_documents.uploaded_at));

  return result;
};

export const uploadDocument = async (
  studentId: string,
  uploaderId: string,
  docType: string,
  filePath: string
) => {
  const uploadResult = await uploadFile(filePath, "student-documents", "raw");

  const [inserted] = await db
    .insert(student_documents)
    .values({
      student_id: studentId,
      doc_type: docType,
      doc_name: docType,
      file_url: uploadResult.secure_url,
      uploaded_by: uploaderId,
    })
    .returning();

  return inserted;
};

export const promoteStudent = async (
  studentId: string,
  newClassId: string,
  academicYear: string,
  adminId: string
) => {
  const existing = await db
    .select({ id: students.id, class_id: students.class_id })
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  const [historyRecord] = await db
    .insert(academic_history)
    .values({
      student_id: studentId,
      class_id: existing[0].class_id,
      academic_year: academicYear,
      promoted: "true",
    })
    .returning();

  await db
    .update(students)
    .set({ class_id: newClassId, updated_at: new Date() })
    .where(eq(students.id, studentId));

  return { history: historyRecord, new_class_id: newClassId };
};

export const getGuardians = async (studentId: string) => {
  const result = await db
    .select()
    .from(guardians)
    .where(eq(guardians.student_id, studentId))
    .orderBy(guardians.created_at);

  return result;
};

export const addGuardian = async (studentId: string, input: AddGuardianInput) => {
  const [inserted] = await db
    .insert(guardians)
    .values({
      student_id: studentId,
      name: input.name,
      relation: input.relation,
      phone: input.phone,
      email: input.email,
      occupation: input.occupation,
      is_primary: input.is_primary ? "true" : "false",
    })
    .returning();

  return inserted;
};

export const exportStudents = async (filters: Omit<StudentFilters, "page" | "limit" | "offset">) => {
  const { class_id, status, search } = filters;

  const conditions: any[] = [];

  if (class_id) conditions.push(eq(students.class_id, class_id));
  if (status) conditions.push(eq(students.status, status as any));
  if (search) {
    conditions.push(
      or(
        ilike(students.roll_number, `%${search}%`),
        ilike(users.first_name, `%${search}%`),
        ilike(users.last_name, `%${search}%`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const data = await db
    .select({
      id: students.id,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
      class_id: students.class_id,
      section_id: students.section_id,
      date_of_birth: students.date_of_birth,
      gender: students.gender,
      blood_group: students.blood_group,
      admission_date: students.admission_date,
      status: students.status,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
    })
    .from(students)
    .innerJoin(users, eq(students.user_id, users.id))
    .where(where)
    .orderBy(desc(students.created_at));

  return data;
};

export const generateIdCard = async (studentId: string) => {
  const result = await db
    .select({
      id: students.id,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
      class_id: students.class_id,
      section_id: students.section_id,
      date_of_birth: students.date_of_birth,
      gender: students.gender,
      blood_group: students.blood_group,
      admission_date: students.admission_date,
      status: students.status,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
      avatar_url: users.avatar_url,
    })
    .from(students)
    .innerJoin(users, eq(students.user_id, users.id))
    .where(eq(students.id, studentId))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  return result[0];
};
