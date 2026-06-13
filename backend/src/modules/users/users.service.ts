import { eq, ilike, and, or, desc, sql } from "drizzle-orm";
import { db } from "../../db/client";
import { users } from "../../db/schema";
import { hashPassword } from "../../lib/hash";
import { uploadFile } from "../../lib/cloudinary";
import type { CreateUserInput, UpdateUserInput } from "./users.validation";

type UserFilters = {
  role?: string;
  status?: string;
  search?: string;
  page: number;
  limit: number;
  offset: number;
};

const safeUser = (user: typeof users.$inferSelect) => {
  const { password_hash, ...rest } = user;
  return rest;
};

export const listUsers = async (filters: UserFilters) => {
  const { role, status, search, limit, offset } = filters;

  const conditions: ReturnType<typeof eq>[] = [];

  if (role) {
    conditions.push(eq(users.role, role as any));
  }
  if (status) {
    conditions.push(eq(users.status, status as any));
  }
  if (search) {
    conditions.push(
      or(
        ilike(users.first_name, `%${search}%`),
        ilike(users.last_name, `%${search}%`),
        ilike(users.email, `%${search}%`)
      ) as any
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: users.id,
        first_name: users.first_name,
        last_name: users.last_name,
        email: users.email,
        phone: users.phone,
        role: users.role,
        status: users.status,
        avatar_url: users.avatar_url,
        email_verified: users.email_verified,
        phone_verified: users.phone_verified,
        created_at: users.created_at,
        updated_at: users.updated_at,
      })
      .from(users)
      .where(where)
      .orderBy(desc(users.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(users)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const getUserById = async (id: string) => {
  const result = await db
    .select()
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  return safeUser(result[0]);
};

export const createUser = async (input: CreateUserInput) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing[0]) {
    throw { status: 409, code: "EMAIL_TAKEN", message: "Email is already in use" };
  }

  const password_hash = await hashPassword(input.password);

  const [inserted] = await db
    .insert(users)
    .values({
      first_name: input.first_name,
      last_name: input.last_name,
      email: input.email,
      password_hash,
      phone: input.phone,
      role: input.role as any,
    })
    .returning();

  return safeUser(inserted);
};

export const updateUser = async (id: string, input: UpdateUserInput) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  if (input.email) {
    const emailCheck = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.email, input.email), sql`${users.id} != ${id}`))
      .limit(1);

    if (emailCheck[0]) {
      throw { status: 409, code: "EMAIL_TAKEN", message: "Email is already in use" };
    }
  }

  const [updated] = await db
    .update(users)
    .set({
      ...input,
      role: input.role as any,
      updated_at: new Date(),
    })
    .where(eq(users.id, id))
    .returning();

  return safeUser(updated);
};

export const deleteUser = async (id: string) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  await db
    .update(users)
    .set({ status: "inactive", updated_at: new Date() })
    .where(eq(users.id, id));

  return { id };
};

export const changeStatus = async (id: string, status: string) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  const [updated] = await db
    .update(users)
    .set({ status: status as any, updated_at: new Date() })
    .where(eq(users.id, id))
    .returning();

  return safeUser(updated);
};

export const changeRole = async (id: string, role: string) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  const [updated] = await db
    .update(users)
    .set({ role: role as any, updated_at: new Date() })
    .where(eq(users.id, id))
    .returning();

  return safeUser(updated);
};

export const uploadAvatar = async (id: string, filePath: string) => {
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  }

  const result = await uploadFile(filePath, "avatars", "image");

  const [updated] = await db
    .update(users)
    .set({ avatar_url: result.secure_url, updated_at: new Date() })
    .where(eq(users.id, id))
    .returning();

  return safeUser(updated);
};

export const getRoles = () => {
  return [
    "admin",
    "teacher",
    "student",
    "parent",
    "mentor",
    "finance",
    "driver",
    "librarian",
  ];
};
