import { eq, ilike, and, or, desc, sql } from "drizzle-orm";
import { db } from "../../db/client";
import {
  mentors,
  users,
  mentor_students,
  mentor_sessions,
  students,
} from "../../db/schema";
import type {
  CreateMentorInput,
  UpdateMentorInput,
  AssignStudentInput,
  CreateSessionInput,
  UpdateSessionInput,
} from "./mentors.validation";

type MentorFilters = {
  search?: string;
  page: number;
  limit: number;
  offset: number;
};

export const listMentors = async (filters: MentorFilters) => {
  const { search, limit, offset } = filters;

  const conditions: any[] = [];

  if (search) {
    conditions.push(
      or(
        ilike(users.first_name, `%${search}%`),
        ilike(users.last_name, `%${search}%`),
        ilike(users.email, `%${search}%`)
      )
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: mentors.id,
        user_id: mentors.user_id,
        specialization: mentors.specialization,
        bio: mentors.bio,
        created_at: mentors.created_at,
        updated_at: mentors.updated_at,
        first_name: users.first_name,
        last_name: users.last_name,
        email: users.email,
        phone: users.phone,
        avatar_url: users.avatar_url,
        status: users.status,
      })
      .from(mentors)
      .innerJoin(users, eq(mentors.user_id, users.id))
      .where(where)
      .orderBy(desc(mentors.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(mentors)
      .innerJoin(users, eq(mentors.user_id, users.id))
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createMentor = async (input: CreateMentorInput) => {
  const [inserted] = await db
    .insert(mentors)
    .values({
      user_id: input.user_id,
      specialization: input.specialization,
      bio: input.bio,
    })
    .returning();

  return inserted;
};

export const getMentorById = async (id: string) => {
  const result = await db
    .select({
      id: mentors.id,
      user_id: mentors.user_id,
      specialization: mentors.specialization,
      bio: mentors.bio,
      created_at: mentors.created_at,
      updated_at: mentors.updated_at,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
      avatar_url: users.avatar_url,
      status: users.status,
    })
    .from(mentors)
    .innerJoin(users, eq(mentors.user_id, users.id))
    .where(eq(mentors.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "MENTOR_NOT_FOUND", message: "Mentor not found" };
  }

  return result[0];
};

export const updateMentor = async (id: string, input: UpdateMentorInput) => {
  const existing = await db
    .select({ id: mentors.id })
    .from(mentors)
    .where(eq(mentors.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "MENTOR_NOT_FOUND", message: "Mentor not found" };
  }

  const { user_id, ...updateData } = input;

  const [updated] = await db
    .update(mentors)
    .set({ ...updateData, updated_at: new Date() })
    .where(eq(mentors.id, id))
    .returning();

  return updated;
};

export const deleteMentor = async (id: string) => {
  const existing = await db
    .select({ id: mentors.id })
    .from(mentors)
    .where(eq(mentors.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "MENTOR_NOT_FOUND", message: "Mentor not found" };
  }

  await db.delete(mentors).where(eq(mentors.id, id));

  return { id };
};

export const getMentorStudents = async (mentorId: string) => {
  const result = await db
    .select({
      id: mentor_students.id,
      mentor_id: mentor_students.mentor_id,
      student_id: mentor_students.student_id,
      assigned_at: mentor_students.assigned_at,
      student_roll_number: students.roll_number,
      student_admission_no: students.admission_no,
      student_class_id: students.class_id,
      student_gender: students.gender,
      first_name: users.first_name,
      last_name: users.last_name,
      email: users.email,
      phone: users.phone,
      avatar_url: users.avatar_url,
    })
    .from(mentor_students)
    .innerJoin(students, eq(mentor_students.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .where(eq(mentor_students.mentor_id, mentorId))
    .orderBy(mentor_students.assigned_at);

  return result;
};

export const assignStudent = async (mentorId: string, input: AssignStudentInput) => {
  const existing = await db
    .select({ id: mentor_students.id })
    .from(mentor_students)
    .where(
      and(
        eq(mentor_students.mentor_id, mentorId),
        eq(mentor_students.student_id, input.student_id)
      )
    )
    .limit(1);

  if (existing[0]) {
    throw { status: 409, code: "ALREADY_ASSIGNED", message: "Student is already assigned to this mentor" };
  }

  const [inserted] = await db
    .insert(mentor_students)
    .values({
      mentor_id: mentorId,
      student_id: input.student_id,
    })
    .returning();

  return inserted;
};

export const removeStudent = async (mentorId: string, studentId: string) => {
  await db
    .delete(mentor_students)
    .where(
      and(
        eq(mentor_students.mentor_id, mentorId),
        eq(mentor_students.student_id, studentId)
      )
    );

  return { mentor_id: mentorId, student_id: studentId };
};

export const getMentorSessions = async (mentorId: string) => {
  const result = await db
    .select()
    .from(mentor_sessions)
    .where(eq(mentor_sessions.mentor_id, mentorId))
    .orderBy(desc(mentor_sessions.session_date));

  return result;
};

export const createSession = async (mentorId: string, input: CreateSessionInput) => {
  const actionItemsSerialized = input.action_items
    ? JSON.stringify(input.action_items)
    : null;

  const [inserted] = await db
    .insert(mentor_sessions)
    .values({
      mentor_id: mentorId,
      student_id: input.student_id,
      session_date: input.session_date,
      duration_min: input.duration_min,
      topic: input.topic,
      notes: input.notes,
      action_items: actionItemsSerialized,
      next_date: input.next_date,
    })
    .returning();

  return {
    ...inserted,
    action_items: inserted.action_items ? JSON.parse(inserted.action_items) : [],
  };
};

export const updateSession = async (sessionId: string, input: UpdateSessionInput) => {
  const existing = await db
    .select({ id: mentor_sessions.id })
    .from(mentor_sessions)
    .where(eq(mentor_sessions.id, sessionId))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "SESSION_NOT_FOUND", message: "Session not found" };
  }

  const updatePayload: Record<string, any> = { updated_at: new Date() };

  if (input.student_id !== undefined) updatePayload.student_id = input.student_id;
  if (input.session_date !== undefined) updatePayload.session_date = input.session_date;
  if (input.duration_min !== undefined) updatePayload.duration_min = input.duration_min;
  if (input.topic !== undefined) updatePayload.topic = input.topic;
  if (input.notes !== undefined) updatePayload.notes = input.notes;
  if (input.next_date !== undefined) updatePayload.next_date = input.next_date;
  if (input.action_items !== undefined) {
    updatePayload.action_items = JSON.stringify(input.action_items);
  }

  const [updated] = await db
    .update(mentor_sessions)
    .set(updatePayload)
    .where(eq(mentor_sessions.id, sessionId))
    .returning();

  return {
    ...updated,
    action_items: updated.action_items ? JSON.parse(updated.action_items) : [],
  };
};

export const getMentorReports = async (mentorId: string) => {
  const [aggregates] = await db
    .select({
      total_sessions: sql<number>`count(*)::int`,
      avg_duration: sql<number>`round(avg(${mentor_sessions.duration_min})::numeric, 2)`,
      total_students: sql<number>`count(distinct ${mentor_sessions.student_id})::int`,
    })
    .from(mentor_sessions)
    .where(eq(mentor_sessions.mentor_id, mentorId));

  const topicRows = await db
    .select({
      topic: mentor_sessions.topic,
      count: sql<number>`count(*)::int`,
    })
    .from(mentor_sessions)
    .where(eq(mentor_sessions.mentor_id, mentorId))
    .groupBy(mentor_sessions.topic)
    .orderBy(desc(sql`count(*)`))
    .limit(10);

  return {
    total_sessions: aggregates?.total_sessions ?? 0,
    avg_duration_min: aggregates?.avg_duration ?? 0,
    total_students_mentored: aggregates?.total_students ?? 0,
    top_topics: topicRows,
  };
};
