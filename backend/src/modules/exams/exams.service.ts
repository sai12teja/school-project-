import { eq, and, sql, desc, inArray } from "drizzle-orm";
import { db } from "../../db/client";
import {
  exams,
  exam_timetable,
  exam_seating,
  marks,
  results,
  grade_schemes,
  students,
  users,
  subjects,
  classes,
} from "../../db/schema";
import type {
  CreateExamInput,
  UpdateExamInput,
  SetTimetableInput,
  EnterMarksInput,
  UpdateMarkInput,
  CreateGradeSchemeInput,
} from "./exams.validation";

type ExamFilters = {
  type?: string;
  status?: string;
  academic_year_id?: string;
  page: number;
  limit: number;
  offset: number;
};

type MarksFilters = {
  class_id?: string;
  subject_id?: string;
};

export const listExams = async (filters: ExamFilters) => {
  const { type, status, academic_year_id, limit, offset } = filters;

  const conditions: any[] = [];
  if (type) conditions.push(eq(exams.type, type as any));
  if (status) conditions.push(eq(exams.status, status as any));
  if (academic_year_id) conditions.push(eq(exams.academic_year_id, academic_year_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db.select().from(exams).where(where).orderBy(desc(exams.created_at)).limit(limit).offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(exams).where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createExam = async (input: CreateExamInput) => {
  const [inserted] = await db
    .insert(exams)
    .values({
      name: input.name,
      type: input.type as any,
      academic_year_id: input.academic_year_id,
      class_ids: input.class_ids as any,
      start_date: input.start_date,
      end_date: input.end_date,
      max_marks: input.max_marks,
      pass_marks: input.pass_marks,
      grade_scheme_id: input.grade_scheme_id,
    })
    .returning();

  return inserted;
};

export const getExamById = async (id: string) => {
  const result = await db.select().from(exams).where(eq(exams.id, id)).limit(1);

  if (!result[0]) {
    throw { status: 404, code: "EXAM_NOT_FOUND", message: "Exam not found" };
  }

  return result[0];
};

export const updateExam = async (id: string, input: UpdateExamInput) => {
  const existing = await db.select({ id: exams.id }).from(exams).where(eq(exams.id, id)).limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "EXAM_NOT_FOUND", message: "Exam not found" };
  }

  const [updated] = await db
    .update(exams)
    .set({
      ...input,
      type: input.type as any,
      class_ids: input.class_ids ? (input.class_ids as any) : undefined,
      updated_at: new Date(),
    })
    .where(eq(exams.id, id))
    .returning();

  return updated;
};

export const deleteExam = async (id: string) => {
  const existing = await db.select({ id: exams.id }).from(exams).where(eq(exams.id, id)).limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "EXAM_NOT_FOUND", message: "Exam not found" };
  }

  const [updated] = await db
    .update(exams)
    .set({ status: "cancelled" as any, updated_at: new Date() })
    .where(eq(exams.id, id))
    .returning();

  return updated;
};

export const getExamTimetable = async (examId: string) => {
  const result = await db
    .select({
      id: exam_timetable.id,
      exam_id: exam_timetable.exam_id,
      subject_id: exam_timetable.subject_id,
      class_id: exam_timetable.class_id,
      exam_date: exam_timetable.exam_date,
      start_time: exam_timetable.start_time,
      end_time: exam_timetable.end_time,
      venue: exam_timetable.venue,
      subject_name: subjects.name,
      subject_code: subjects.code,
      class_name: classes.name,
    })
    .from(exam_timetable)
    .innerJoin(subjects, eq(exam_timetable.subject_id, subjects.id))
    .innerJoin(classes, eq(exam_timetable.class_id, classes.id))
    .where(eq(exam_timetable.exam_id, examId))
    .orderBy(exam_timetable.exam_date);

  return result;
};

export const setExamTimetable = async (examId: string, input: SetTimetableInput) => {
  // Delete existing timetable entries
  await db.delete(exam_timetable).where(eq(exam_timetable.exam_id, examId));

  // Insert new entries
  const inserted = await db
    .insert(exam_timetable)
    .values(
      input.entries.map((entry) => ({
        exam_id: examId,
        subject_id: entry.subject_id,
        class_id: entry.class_id,
        exam_date: entry.exam_date,
        start_time: entry.start_time,
        end_time: entry.end_time,
        venue: entry.venue,
      }))
    )
    .returning();

  return inserted;
};

export const getSeating = async (examId: string) => {
  const result = await db
    .select({
      id: exam_seating.id,
      exam_id: exam_seating.exam_id,
      student_id: exam_seating.student_id,
      hall: exam_seating.hall,
      seat_number: exam_seating.seat_number,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
    })
    .from(exam_seating)
    .innerJoin(students, eq(exam_seating.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(eq(exam_seating.exam_id, examId))
    .orderBy(exam_seating.hall, exam_seating.seat_number);

  return result;
};

export const generateSeating = async (examId: string, hallCapacity = 30) => {
  const exam = await getExamById(examId);
  const classIds = (exam.class_ids as string[]) ?? [];

  if (!classIds.length) {
    throw { status: 400, code: "NO_CLASSES", message: "Exam has no associated classes" };
  }

  // Get all students in these classes
  const enrolledStudents = await db
    .select({ id: students.id })
    .from(students)
    .where(inArray(students.class_id, classIds))
    .orderBy(students.roll_number);

  // Delete existing seating
  await db.delete(exam_seating).where(eq(exam_seating.exam_id, examId));

  // Generate seating assignments
  const seatingValues = enrolledStudents.map((student, index) => {
    const hallNumber = Math.floor(index / hallCapacity) + 1;
    const seatNumber = (index % hallCapacity) + 1;
    return {
      exam_id: examId,
      student_id: student.id,
      hall: `Hall ${hallNumber}`,
      seat_number: `${hallNumber}-${String(seatNumber).padStart(3, "0")}`,
    };
  });

  if (!seatingValues.length) {
    return [];
  }

  const inserted = await db.insert(exam_seating).values(seatingValues).returning();

  return inserted;
};

export const enterMarks = async (
  examId: string,
  input: EnterMarksInput,
  enteredBy: string
) => {
  const results: any[] = [];

  for (const entry of input.entries) {
    const existing = await db
      .select({ id: marks.id })
      .from(marks)
      .where(
        and(
          eq(marks.exam_id, examId),
          eq(marks.student_id, entry.student_id),
          eq(marks.subject_id, entry.subject_id)
        )
      )
      .limit(1);

    if (existing[0]) {
      const [updated] = await db
        .update(marks)
        .set({
          marks_obtained: entry.marks_obtained,
          remarks: entry.remarks,
          entered_by: enteredBy,
          updated_at: new Date(),
        })
        .where(eq(marks.id, existing[0].id))
        .returning();
      results.push(updated);
    } else {
      const [inserted] = await db
        .insert(marks)
        .values({
          exam_id: examId,
          student_id: entry.student_id,
          subject_id: entry.subject_id,
          marks_obtained: entry.marks_obtained,
          remarks: entry.remarks,
          entered_by: enteredBy,
        })
        .returning();
      results.push(inserted);
    }
  }

  return results;
};

export const getMarks = async (examId: string, filters: MarksFilters) => {
  const { class_id, subject_id } = filters;

  const conditions: any[] = [eq(marks.exam_id, examId)];
  if (subject_id) conditions.push(eq(marks.subject_id, subject_id));
  if (class_id) conditions.push(eq(students.class_id, class_id));

  const result = await db
    .select({
      id: marks.id,
      exam_id: marks.exam_id,
      student_id: marks.student_id,
      subject_id: marks.subject_id,
      marks_obtained: marks.marks_obtained,
      grade: marks.grade,
      remarks: marks.remarks,
      created_at: marks.created_at,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
      subject_name: subjects.name,
    })
    .from(marks)
    .innerJoin(students, eq(marks.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .innerJoin(subjects, eq(marks.subject_id, subjects.id))
    .where(and(...conditions))
    .orderBy(students.roll_number);

  return result;
};

export const updateMark = async (markId: string, input: UpdateMarkInput, updatedBy: string) => {
  const existing = await db.select({ id: marks.id }).from(marks).where(eq(marks.id, markId)).limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "MARK_NOT_FOUND", message: "Mark record not found" };
  }

  const [updated] = await db
    .update(marks)
    .set({
      marks_obtained: input.marks_obtained,
      remarks: input.remarks,
      entered_by: updatedBy,
      updated_at: new Date(),
    })
    .where(eq(marks.id, markId))
    .returning();

  return updated;
};

export const computeResults = async (examId: string) => {
  const exam = await getExamById(examId);

  // Get grade scheme if linked
  let gradeRules: Array<{ min: number; max: number; grade: string; points: number }> = [];
  if (exam.grade_scheme_id) {
    const schemeResult = await db
      .select()
      .from(grade_schemes)
      .where(eq(grade_schemes.id, exam.grade_scheme_id))
      .limit(1);
    if (schemeResult[0]) {
      gradeRules = (schemeResult[0].rules as any) ?? [];
    }
  }

  // Aggregate marks per student
  const studentMarks = await db
    .select({
      student_id: marks.student_id,
      total: sql<number>`sum(${marks.marks_obtained})::real`,
      subject_count: sql<number>`count(distinct ${marks.subject_id})::int`,
    })
    .from(marks)
    .where(eq(marks.exam_id, examId))
    .groupBy(marks.student_id);

  const resultValues = studentMarks.map((sm) => {
    const percentage = exam.max_marks > 0 ? (sm.total / exam.max_marks) * 100 : 0;
    const passed = sm.total >= exam.pass_marks ? "true" : "false";

    let grade = "";
    if (gradeRules.length) {
      const rule = gradeRules.find((r) => percentage >= r.min && percentage <= r.max);
      grade = rule?.grade ?? "";
    }

    return {
      exam_id: examId,
      student_id: sm.student_id,
      total_marks: sm.total,
      percentage: Math.round(percentage * 100) / 100,
      grade,
      passed,
    };
  });

  if (!resultValues.length) {
    return [];
  }

  // Delete old results for this exam
  await db.delete(results).where(eq(results.exam_id, examId));

  // Insert computed results
  const inserted = await db.insert(results).values(resultValues).returning();

  // Assign ranks
  const sorted = [...inserted].sort((a, b) => b.total_marks - a.total_marks);
  for (let i = 0; i < sorted.length; i++) {
    await db
      .update(results)
      .set({ rank: i + 1 })
      .where(eq(results.id, sorted[i].id));
  }

  // Update exam status to completed
  await db
    .update(exams)
    .set({ status: "completed" as any, updated_at: new Date() })
    .where(eq(exams.id, examId));

  return inserted;
};

export const getStudentResults = async (studentId: string) => {
  const result = await db
    .select({
      id: results.id,
      exam_id: results.exam_id,
      student_id: results.student_id,
      total_marks: results.total_marks,
      percentage: results.percentage,
      grade: results.grade,
      rank: results.rank,
      passed: results.passed,
      computed_at: results.computed_at,
      exam_name: exams.name,
      exam_type: exams.type,
      exam_status: exams.status,
    })
    .from(results)
    .innerJoin(exams, eq(results.exam_id, exams.id))
    .where(eq(results.student_id, studentId))
    .orderBy(desc(results.computed_at));

  return result;
};

export const getResultReportCard = async (resultId: string) => {
  const resultRow = await db
    .select({
      id: results.id,
      exam_id: results.exam_id,
      student_id: results.student_id,
      total_marks: results.total_marks,
      percentage: results.percentage,
      grade: results.grade,
      rank: results.rank,
      passed: results.passed,
      computed_at: results.computed_at,
      exam_name: exams.name,
      exam_type: exams.type,
      max_marks: exams.max_marks,
      pass_marks: exams.pass_marks,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
    })
    .from(results)
    .innerJoin(exams, eq(results.exam_id, exams.id))
    .innerJoin(students, eq(results.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(eq(results.id, resultId))
    .limit(1);

  if (!resultRow[0]) {
    throw { status: 404, code: "RESULT_NOT_FOUND", message: "Result not found" };
  }

  // Get subject-wise marks
  const subjectMarks = await db
    .select({
      subject_name: subjects.name,
      subject_code: subjects.code,
      marks_obtained: marks.marks_obtained,
      grade: marks.grade,
      remarks: marks.remarks,
    })
    .from(marks)
    .innerJoin(subjects, eq(marks.subject_id, subjects.id))
    .where(
      and(
        eq(marks.exam_id, resultRow[0].exam_id),
        eq(marks.student_id, resultRow[0].student_id)
      )
    )
    .orderBy(subjects.name);

  return { ...resultRow[0], subject_marks: subjectMarks };
};

export const getClassResults = async (classId: string, examId?: string) => {
  const conditions: any[] = [eq(students.class_id, classId)];
  if (examId) conditions.push(eq(results.exam_id, examId));

  const result = await db
    .select({
      id: results.id,
      exam_id: results.exam_id,
      student_id: results.student_id,
      total_marks: results.total_marks,
      percentage: results.percentage,
      grade: results.grade,
      rank: results.rank,
      passed: results.passed,
      exam_name: exams.name,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
    })
    .from(results)
    .innerJoin(exams, eq(results.exam_id, exams.id))
    .innerJoin(students, eq(results.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(and(...conditions))
    .orderBy(results.rank);

  return result;
};

export const listGradeSchemes = async () => {
  const result = await db.select().from(grade_schemes).orderBy(desc(grade_schemes.created_at));
  return result;
};

export const createGradeScheme = async (input: CreateGradeSchemeInput) => {
  const [inserted] = await db
    .insert(grade_schemes)
    .values({
      name: input.name,
      rules: input.rules as any,
    })
    .returning();

  return inserted;
};
