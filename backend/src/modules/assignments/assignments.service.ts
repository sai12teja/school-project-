import { eq, and, sql, desc } from "drizzle-orm";
import { db } from "../../db/client";
import {
  assignments,
  submissions,
  subjects,
  teachers,
  classes,
  students,
  users,
} from "../../db/schema";
import { uploadFile } from "../../lib/cloudinary";
import type {
  CreateAssignmentInput,
  UpdateAssignmentInput,
  GradeSubmissionInput,
} from "./assignments.validation";

type AssignmentFilters = {
  class_id?: string;
  subject_id?: string;
  teacher_id?: string;
  page: number;
  limit: number;
  offset: number;
};

type SubmissionFilters = {
  page: number;
  limit: number;
  offset: number;
};

export const listAssignments = async (filters: AssignmentFilters) => {
  const { class_id, subject_id, teacher_id, limit, offset } = filters;

  const conditions: any[] = [];
  if (class_id) conditions.push(eq(assignments.class_id, class_id));
  if (subject_id) conditions.push(eq(assignments.subject_id, subject_id));
  if (teacher_id) conditions.push(eq(assignments.teacher_id, teacher_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: assignments.id,
        title: assignments.title,
        description: assignments.description,
        class_id: assignments.class_id,
        subject_id: assignments.subject_id,
        teacher_id: assignments.teacher_id,
        due_date: assignments.due_date,
        max_marks: assignments.max_marks,
        file_url: assignments.file_url,
        created_at: assignments.created_at,
        updated_at: assignments.updated_at,
        subject_name: subjects.name,
        subject_code: subjects.code,
        teacher_first_name: users.first_name,
        teacher_last_name: users.last_name,
        class_name: classes.name,
        grade_level: classes.grade_level,
      })
      .from(assignments)
      .innerJoin(subjects, eq(assignments.subject_id, subjects.id))
      .innerJoin(teachers, eq(assignments.teacher_id, teachers.id))
      .innerJoin(users, eq(teachers.user_id, users.id))
      .innerJoin(classes, eq(assignments.class_id, classes.id))
      .where(where)
      .orderBy(desc(assignments.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(assignments)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createAssignment = async (input: CreateAssignmentInput) => {
  const [inserted] = await db
    .insert(assignments)
    .values({
      title: input.title,
      description: input.description,
      class_id: input.class_id,
      subject_id: input.subject_id,
      teacher_id: input.teacher_id,
      due_date: new Date(input.due_date),
      max_marks: input.max_marks,
      file_url: input.file_url,
    })
    .returning();

  return inserted;
};

export const getAssignmentById = async (id: string) => {
  const result = await db
    .select({
      id: assignments.id,
      title: assignments.title,
      description: assignments.description,
      class_id: assignments.class_id,
      subject_id: assignments.subject_id,
      teacher_id: assignments.teacher_id,
      due_date: assignments.due_date,
      max_marks: assignments.max_marks,
      file_url: assignments.file_url,
      created_at: assignments.created_at,
      updated_at: assignments.updated_at,
      subject_name: subjects.name,
      subject_code: subjects.code,
      teacher_first_name: users.first_name,
      teacher_last_name: users.last_name,
      class_name: classes.name,
      grade_level: classes.grade_level,
    })
    .from(assignments)
    .innerJoin(subjects, eq(assignments.subject_id, subjects.id))
    .innerJoin(teachers, eq(assignments.teacher_id, teachers.id))
    .innerJoin(users, eq(teachers.user_id, users.id))
    .innerJoin(classes, eq(assignments.class_id, classes.id))
    .where(eq(assignments.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "ASSIGNMENT_NOT_FOUND", message: "Assignment not found" };
  }

  return result[0];
};

export const updateAssignment = async (
  id: string,
  input: UpdateAssignmentInput
) => {
  const existing = await db
    .select({ id: assignments.id })
    .from(assignments)
    .where(eq(assignments.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ASSIGNMENT_NOT_FOUND", message: "Assignment not found" };
  }

  const updateData: any = { ...input, updated_at: new Date() };
  if (input.due_date) updateData.due_date = new Date(input.due_date);

  const [updated] = await db
    .update(assignments)
    .set(updateData)
    .where(eq(assignments.id, id))
    .returning();

  return updated;
};

export const deleteAssignment = async (id: string) => {
  const existing = await db
    .select({ id: assignments.id })
    .from(assignments)
    .where(eq(assignments.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ASSIGNMENT_NOT_FOUND", message: "Assignment not found" };
  }

  await db.delete(assignments).where(eq(assignments.id, id));
  return { id };
};

export const submitAssignment = async (
  assignmentId: string,
  studentId: string,
  filePath?: string,
  notes?: string
) => {
  const assignment = await db
    .select({ id: assignments.id, due_date: assignments.due_date })
    .from(assignments)
    .where(eq(assignments.id, assignmentId))
    .limit(1);

  if (!assignment[0]) {
    throw { status: 404, code: "ASSIGNMENT_NOT_FOUND", message: "Assignment not found" };
  }

  let fileUrl: string | undefined;
  if (filePath) {
    const result = await uploadFile(filePath, "assignments", "auto");
    fileUrl = result.secure_url;
  }

  const now = new Date();
  const isLate = now > assignment[0].due_date;
  const status = isLate ? "late" : "submitted";

  // Check for existing submission
  const existing = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(
      and(
        eq(submissions.assignment_id, assignmentId),
        eq(submissions.student_id, studentId)
      )
    )
    .limit(1);

  if (existing[0]) {
    const [updated] = await db
      .update(submissions)
      .set({
        file_url: fileUrl ?? undefined,
        notes,
        submitted_at: now,
        status: status as any,
      })
      .where(eq(submissions.id, existing[0].id))
      .returning();
    return updated;
  }

  const [inserted] = await db
    .insert(submissions)
    .values({
      assignment_id: assignmentId,
      student_id: studentId,
      file_url: fileUrl,
      notes,
      submitted_at: now,
      status: status as any,
    })
    .returning();

  return inserted;
};

export const listSubmissions = async (
  assignmentId: string,
  filters: SubmissionFilters
) => {
  const { limit, offset } = filters;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: submissions.id,
        assignment_id: submissions.assignment_id,
        student_id: submissions.student_id,
        file_url: submissions.file_url,
        notes: submissions.notes,
        submitted_at: submissions.submitted_at,
        status: submissions.status,
        marks: submissions.marks,
        grade: submissions.grade,
        feedback: submissions.feedback,
        graded_by: submissions.graded_by,
        graded_at: submissions.graded_at,
        student_first_name: users.first_name,
        student_last_name: users.last_name,
        roll_number: students.roll_number,
        admission_no: students.admission_no,
      })
      .from(submissions)
      .innerJoin(students, eq(submissions.student_id, students.id))
      .innerJoin(users, eq(students.user_id, users.id))
      .where(eq(submissions.assignment_id, assignmentId))
      .orderBy(desc(submissions.submitted_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(submissions)
      .where(eq(submissions.assignment_id, assignmentId)),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const gradeSubmission = async (
  submissionId: string,
  input: GradeSubmissionInput,
  gradedBy: string
) => {
  const existing = await db
    .select({ id: submissions.id })
    .from(submissions)
    .where(eq(submissions.id, submissionId))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "SUBMISSION_NOT_FOUND", message: "Submission not found" };
  }

  const [updated] = await db
    .update(submissions)
    .set({
      marks: input.marks,
      grade: input.grade,
      feedback: input.feedback,
      status: "graded" as any,
      graded_by: gradedBy,
      graded_at: new Date(),
    })
    .where(eq(submissions.id, submissionId))
    .returning();

  return updated;
};

export const getStudentAssignments = async (
  studentId: string,
  filters: { page: number; limit: number; offset: number }
) => {
  const { limit, offset } = filters;

  // Get student's class
  const student = await db
    .select({ class_id: students.class_id })
    .from(students)
    .where(eq(students.id, studentId))
    .limit(1);

  if (!student[0]) {
    throw { status: 404, code: "STUDENT_NOT_FOUND", message: "Student not found" };
  }

  const classId = student[0].class_id;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: assignments.id,
        title: assignments.title,
        description: assignments.description,
        due_date: assignments.due_date,
        max_marks: assignments.max_marks,
        file_url: assignments.file_url,
        created_at: assignments.created_at,
        subject_name: subjects.name,
        subject_code: subjects.code,
        teacher_first_name: users.first_name,
        teacher_last_name: users.last_name,
        submission_id: submissions.id,
        submission_status: submissions.status,
        submission_marks: submissions.marks,
        submission_grade: submissions.grade,
        submitted_at: submissions.submitted_at,
      })
      .from(assignments)
      .innerJoin(subjects, eq(assignments.subject_id, subjects.id))
      .innerJoin(teachers, eq(assignments.teacher_id, teachers.id))
      .innerJoin(users, eq(teachers.user_id, users.id))
      .leftJoin(
        submissions,
        and(
          eq(submissions.assignment_id, assignments.id),
          eq(submissions.student_id, studentId)
        )
      )
      .where(eq(assignments.class_id, classId))
      .orderBy(desc(assignments.due_date))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(assignments)
      .where(eq(assignments.class_id, classId)),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};
