import { eq, and, sql, desc, gt, isNull, ilike, or } from "drizzle-orm";
import { db } from "../../db/client";
import {
  books,
  book_issues,
  book_reservations,
  users,
} from "../../db/schema";
import type {
  CreateBookInput,
  UpdateBookInput,
  IssueBookInput,
} from "./library.validation";

type BookFilters = {
  category?: string;
  search?: string;
  available_only?: boolean;
  page: number;
  limit: number;
  offset: number;
};

type PaginationFilters = {
  page: number;
  limit: number;
  offset: number;
};

type FineFilters = {
  paid?: string;
  page: number;
  limit: number;
  offset: number;
};

type ReservationFilters = {
  page?: number;
  limit?: number;
  offset?: number;
};

const FINE_PER_DAY = 5; // ₹5 per day

export const listBooks = async (filters: BookFilters) => {
  const { category, search, available_only, limit, offset } = filters;

  const conditions: any[] = [];
  if (category) conditions.push(eq(books.category, category));
  if (search)
    conditions.push(
      or(
        ilike(books.title, `%${search}%`),
        ilike(books.author, `%${search}%`),
        ilike(books.isbn, `%${search}%`)
      )
    );
  if (available_only) conditions.push(gt(books.available_copies, 0));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select()
      .from(books)
      .where(where)
      .orderBy(books.title)
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(books).where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const addBook = async (input: CreateBookInput) => {
  const [inserted] = await db
    .insert(books)
    .values({
      title: input.title,
      author: input.author,
      isbn: input.isbn,
      category: input.category,
      publisher: input.publisher,
      edition: input.edition,
      total_copies: input.total_copies,
      available_copies: input.total_copies,
      shelf_location: input.shelf_location,
    })
    .returning();

  return inserted;
};

export const getBookById = async (id: string) => {
  const result = await db
    .select()
    .from(books)
    .where(eq(books.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "BOOK_NOT_FOUND", message: "Book not found" };
  }

  return result[0];
};

export const updateBook = async (id: string, input: UpdateBookInput) => {
  await getBookById(id);

  const updateData: any = { ...input, updated_at: new Date() };

  const [updated] = await db
    .update(books)
    .set(updateData)
    .where(eq(books.id, id))
    .returning();

  return updated;
};

export const deleteBook = async (id: string) => {
  await getBookById(id);
  await db.delete(books).where(eq(books.id, id));
  return { id };
};

export const issueBook = async (input: IssueBookInput, issuedBy: string) => {
  const book = await getBookById(input.book_id);

  if (book.available_copies <= 0) {
    throw {
      status: 422,
      code: "NO_COPIES_AVAILABLE",
      message: "No copies of this book are currently available",
    };
  }

  const [issue] = await db
    .insert(book_issues)
    .values({
      book_id: input.book_id,
      member_id: input.member_id,
      issued_by: issuedBy,
      due_date: input.due_date,
      fine_amount: 0,
      fine_paid: "false",
    })
    .returning();

  // Decrement available copies
  await db
    .update(books)
    .set({
      available_copies: sql`${books.available_copies} - 1`,
      updated_at: new Date(),
    })
    .where(eq(books.id, input.book_id));

  return issue;
};

export const returnBook = async (issueId: string) => {
  const issueResult = await db
    .select()
    .from(book_issues)
    .where(eq(book_issues.id, issueId))
    .limit(1);

  if (!issueResult[0]) {
    throw { status: 404, code: "ISSUE_NOT_FOUND", message: "Book issue record not found" };
  }

  const issue = issueResult[0];

  if (issue.returned_at) {
    throw { status: 409, code: "ALREADY_RETURNED", message: "Book has already been returned" };
  }

  const now = new Date();
  const dueDate = new Date(issue.due_date);
  let fineAmount = 0;

  if (now > dueDate) {
    const daysOverdue = Math.floor(
      (now.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    fineAmount = daysOverdue * FINE_PER_DAY;
  }

  const [updated] = await db
    .update(book_issues)
    .set({
      returned_at: now,
      fine_amount: fineAmount,
    })
    .where(eq(book_issues.id, issueId))
    .returning();

  // Increment available copies
  await db
    .update(books)
    .set({
      available_copies: sql`${books.available_copies} + 1`,
      updated_at: new Date(),
    })
    .where(eq(books.id, issue.book_id));

  return updated;
};

export const listIssuedBooks = async (filters: PaginationFilters) => {
  const { limit, offset } = filters;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: book_issues.id,
        book_id: book_issues.book_id,
        member_id: book_issues.member_id,
        issued_by: book_issues.issued_by,
        issued_at: book_issues.issued_at,
        due_date: book_issues.due_date,
        returned_at: book_issues.returned_at,
        fine_amount: book_issues.fine_amount,
        fine_paid: book_issues.fine_paid,
        book_title: books.title,
        book_author: books.author,
        book_isbn: books.isbn,
        member_first_name: users.first_name,
        member_last_name: users.last_name,
        member_email: users.email,
      })
      .from(book_issues)
      .innerJoin(books, eq(book_issues.book_id, books.id))
      .innerJoin(users, eq(book_issues.member_id, users.id))
      .where(isNull(book_issues.returned_at))
      .orderBy(desc(book_issues.issued_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(book_issues)
      .where(isNull(book_issues.returned_at)),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const getMemberIssues = async (memberId: string) => {
  const result = await db
    .select({
      id: book_issues.id,
      book_id: book_issues.book_id,
      issued_at: book_issues.issued_at,
      due_date: book_issues.due_date,
      returned_at: book_issues.returned_at,
      fine_amount: book_issues.fine_amount,
      fine_paid: book_issues.fine_paid,
      book_title: books.title,
      book_author: books.author,
      book_isbn: books.isbn,
    })
    .from(book_issues)
    .innerJoin(books, eq(book_issues.book_id, books.id))
    .where(eq(book_issues.member_id, memberId))
    .orderBy(desc(book_issues.issued_at));

  return result;
};

export const listFines = async (filters: FineFilters) => {
  const { paid, limit, offset } = filters;

  const conditions: any[] = [gt(book_issues.fine_amount, 0)];
  if (paid !== undefined) conditions.push(eq(book_issues.fine_paid, paid));

  const where = and(...conditions);

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: book_issues.id,
        member_id: book_issues.member_id,
        book_id: book_issues.book_id,
        due_date: book_issues.due_date,
        returned_at: book_issues.returned_at,
        fine_amount: book_issues.fine_amount,
        fine_paid: book_issues.fine_paid,
        book_title: books.title,
        member_first_name: users.first_name,
        member_last_name: users.last_name,
        member_email: users.email,
      })
      .from(book_issues)
      .innerJoin(books, eq(book_issues.book_id, books.id))
      .innerJoin(users, eq(book_issues.member_id, users.id))
      .where(where)
      .orderBy(desc(book_issues.due_date))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(book_issues)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const payFine = async (issueId: string) => {
  const issueResult = await db
    .select({ id: book_issues.id, fine_amount: book_issues.fine_amount })
    .from(book_issues)
    .where(eq(book_issues.id, issueId))
    .limit(1);

  if (!issueResult[0]) {
    throw { status: 404, code: "ISSUE_NOT_FOUND", message: "Book issue record not found" };
  }

  if (!issueResult[0].fine_amount || issueResult[0].fine_amount <= 0) {
    throw { status: 422, code: "NO_FINE", message: "No fine associated with this issue" };
  }

  const [updated] = await db
    .update(book_issues)
    .set({ fine_paid: "true" })
    .where(eq(book_issues.id, issueId))
    .returning();

  return updated;
};

export const listReservations = async (filters: ReservationFilters) => {
  const limit = filters.limit ?? 20;
  const offset = filters.offset ?? 0;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: book_reservations.id,
        book_id: book_reservations.book_id,
        member_id: book_reservations.member_id,
        reserved_at: book_reservations.reserved_at,
        status: book_reservations.status,
        book_title: books.title,
        book_author: books.author,
        member_first_name: users.first_name,
        member_last_name: users.last_name,
        member_email: users.email,
      })
      .from(book_reservations)
      .innerJoin(books, eq(book_reservations.book_id, books.id))
      .innerJoin(users, eq(book_reservations.member_id, users.id))
      .where(eq(book_reservations.status, "active"))
      .orderBy(desc(book_reservations.reserved_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(book_reservations)
      .where(eq(book_reservations.status, "active")),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const reserveBook = async (bookId: string, memberId: string) => {
  await getBookById(bookId);

  // Check no active reservation already exists
  const existing = await db
    .select({ id: book_reservations.id })
    .from(book_reservations)
    .where(
      and(
        eq(book_reservations.book_id, bookId),
        eq(book_reservations.member_id, memberId),
        eq(book_reservations.status, "active")
      )
    )
    .limit(1);

  if (existing[0]) {
    throw {
      status: 409,
      code: "RESERVATION_EXISTS",
      message: "You already have an active reservation for this book",
    };
  }

  const [inserted] = await db
    .insert(book_reservations)
    .values({
      book_id: bookId,
      member_id: memberId,
      status: "active",
    })
    .returning();

  return inserted;
};
