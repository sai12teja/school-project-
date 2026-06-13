import { eq, and, ne, gte, lte, sql, desc, inArray } from "drizzle-orm";
import { db } from "../../db/client";
import {
  fee_structures,
  fee_categories,
  fee_assignments,
  invoices,
  payments,
  students,
  users,
  classes,
} from "../../db/schema";
import { createOrder, verifyPaymentSignature } from "../../lib/razorpay";
import type {
  CreateFeeStructureInput,
  UpdateFeeStructureInput,
  CreateFeeCategoryInput,
  AssignFeeInput,
  GenerateInvoicesInput,
  RecordPaymentInput,
  ApplyDiscountInput,
} from "./fees.validation";

type FeeStructureFilters = {
  academic_year?: string;
  category_id?: string;
  page: number;
  limit: number;
  offset: number;
};

type InvoiceFilters = {
  student_id?: string;
  status?: string;
  page: number;
  limit: number;
  offset: number;
};

type PaymentFilters = {
  student_id?: string;
  method?: string;
  page: number;
  limit: number;
  offset: number;
};

type DuesFilters = {
  class_id?: string;
  academic_year?: string;
  page: number;
  limit: number;
  offset: number;
};

export const listFeeStructures = async (filters: FeeStructureFilters) => {
  const { academic_year, category_id, limit, offset } = filters;

  const conditions: any[] = [];
  if (academic_year) conditions.push(eq(fee_structures.academic_year, academic_year));
  if (category_id) conditions.push(eq(fee_structures.category_id, category_id));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: fee_structures.id,
        name: fee_structures.name,
        category_id: fee_structures.category_id,
        amount: fee_structures.amount,
        academic_year: fee_structures.academic_year,
        due_date: fee_structures.due_date,
        class_ids: fee_structures.class_ids,
        created_at: fee_structures.created_at,
        updated_at: fee_structures.updated_at,
        category_name: fee_categories.name,
        category_description: fee_categories.description,
      })
      .from(fee_structures)
      .innerJoin(fee_categories, eq(fee_structures.category_id, fee_categories.id))
      .where(where)
      .orderBy(desc(fee_structures.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(fee_structures)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createFeeStructure = async (input: CreateFeeStructureInput) => {
  const [inserted] = await db
    .insert(fee_structures)
    .values({
      name: input.name,
      category_id: input.category_id,
      amount: input.amount,
      academic_year: input.academic_year,
      due_date: input.due_date,
      class_ids: input.class_ids ? (input.class_ids as any) : null,
    })
    .returning();

  return inserted;
};

export const updateFeeStructure = async (id: string, input: UpdateFeeStructureInput) => {
  const existing = await db
    .select({ id: fee_structures.id })
    .from(fee_structures)
    .where(eq(fee_structures.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "FEE_STRUCTURE_NOT_FOUND", message: "Fee structure not found" };
  }

  const [updated] = await db
    .update(fee_structures)
    .set({
      ...input,
      class_ids: input.class_ids ? (input.class_ids as any) : undefined,
      updated_at: new Date(),
    })
    .where(eq(fee_structures.id, id))
    .returning();

  return updated;
};

export const deleteFeeStructure = async (id: string) => {
  const existing = await db
    .select({ id: fee_structures.id })
    .from(fee_structures)
    .where(eq(fee_structures.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "FEE_STRUCTURE_NOT_FOUND", message: "Fee structure not found" };
  }

  await db.delete(fee_structures).where(eq(fee_structures.id, id));

  return { id };
};

export const listFeeCategories = async () => {
  const result = await db
    .select()
    .from(fee_categories)
    .orderBy(fee_categories.name);

  return result;
};

export const createFeeCategory = async (input: CreateFeeCategoryInput) => {
  const [inserted] = await db
    .insert(fee_categories)
    .values({ name: input.name, description: input.description })
    .returning();

  return inserted;
};

export const assignFees = async (input: AssignFeeInput) => {
  const assignValues: any[] = [];

  if (input.class_id) {
    assignValues.push({
      fee_structure_id: input.fee_structure_id,
      class_id: input.class_id,
    });
  }

  if (input.student_ids?.length) {
    for (const studentId of input.student_ids) {
      assignValues.push({
        fee_structure_id: input.fee_structure_id,
        student_id: studentId,
      });
    }
  }

  if (!assignValues.length) {
    throw {
      status: 400,
      code: "NO_TARGETS",
      message: "Provide student_ids or class_id",
    };
  }

  const inserted = await db.insert(fee_assignments).values(assignValues).returning();

  return inserted;
};

export const listInvoices = async (filters: InvoiceFilters) => {
  const { student_id, status, limit, offset } = filters;

  const conditions: any[] = [];
  if (student_id) conditions.push(eq(invoices.student_id, student_id));
  if (status) conditions.push(eq(invoices.status, status));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: invoices.id,
        student_id: invoices.student_id,
        fee_structure_id: invoices.fee_structure_id,
        amount: invoices.amount,
        due_date: invoices.due_date,
        status: invoices.status,
        concession_amount: invoices.concession_amount,
        concession_reason: invoices.concession_reason,
        created_at: invoices.created_at,
        updated_at: invoices.updated_at,
        first_name: users.first_name,
        last_name: users.last_name,
        roll_number: students.roll_number,
        admission_no: students.admission_no,
      })
      .from(invoices)
      .innerJoin(students, eq(invoices.student_id, students.id))
      .innerJoin(users, eq(students.user_id, users.id))
      .where(where)
      .orderBy(desc(invoices.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(invoices)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const generateInvoices = async (input: GenerateInvoicesInput) => {
  // Get fee structure
  const feeStructure = await db
    .select()
    .from(fee_structures)
    .where(eq(fee_structures.id, input.fee_structure_id))
    .limit(1);

  if (!feeStructure[0]) {
    throw { status: 404, code: "FEE_STRUCTURE_NOT_FOUND", message: "Fee structure not found" };
  }

  const fs = feeStructure[0];
  let studentIds: string[] = input.student_ids ?? [];

  // If class_id provided, get all students in that class
  if (input.class_id && !studentIds.length) {
    const classStudents = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.class_id, input.class_id));
    studentIds = classStudents.map((s) => s.id);
  }

  if (!studentIds.length) {
    throw { status: 400, code: "NO_STUDENTS", message: "No students found to generate invoices" };
  }

  const dueDate = fs.due_date ?? new Date().toISOString().split("T")[0];

  const invoiceValues = studentIds.map((studentId) => ({
    student_id: studentId,
    fee_structure_id: fs.id,
    amount: fs.amount,
    due_date: dueDate,
    status: "unpaid",
  }));

  const inserted = await db.insert(invoices).values(invoiceValues).returning();

  return inserted;
};

export const getInvoiceById = async (id: string) => {
  const result = await db
    .select({
      id: invoices.id,
      student_id: invoices.student_id,
      fee_structure_id: invoices.fee_structure_id,
      amount: invoices.amount,
      due_date: invoices.due_date,
      status: invoices.status,
      concession_amount: invoices.concession_amount,
      concession_reason: invoices.concession_reason,
      created_at: invoices.created_at,
      updated_at: invoices.updated_at,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
      fee_structure_name: fee_structures.name,
      fee_structure_amount: fee_structures.amount,
      academic_year: fee_structures.academic_year,
    })
    .from(invoices)
    .innerJoin(students, eq(invoices.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .where(eq(invoices.id, id))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "INVOICE_NOT_FOUND", message: "Invoice not found" };
  }

  return result[0];
};

export const getStudentInvoices = async (studentId: string) => {
  const result = await db
    .select({
      id: invoices.id,
      fee_structure_id: invoices.fee_structure_id,
      amount: invoices.amount,
      due_date: invoices.due_date,
      status: invoices.status,
      concession_amount: invoices.concession_amount,
      created_at: invoices.created_at,
      fee_structure_name: fee_structures.name,
      academic_year: fee_structures.academic_year,
    })
    .from(invoices)
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .where(eq(invoices.student_id, studentId))
    .orderBy(desc(invoices.created_at));

  return result;
};

export const recordPayment = async (input: RecordPaymentInput, receivedBy: string) => {
  const invoice = await getInvoiceById(input.invoice_id);

  const [payment] = await db
    .insert(payments)
    .values({
      invoice_id: input.invoice_id,
      student_id: invoice.student_id,
      amount: input.amount,
      method: input.method as any,
      status: "success" as any,
      received_by: input.received_by ?? receivedBy,
      remarks: input.remarks,
    })
    .returning();

  // Update invoice status
  await db
    .update(invoices)
    .set({ status: "paid", updated_at: new Date() })
    .where(eq(invoices.id, input.invoice_id));

  return payment;
};

export const initiateOnlinePayment = async (invoiceId: string, amount: number) => {
  const invoice = await getInvoiceById(invoiceId);

  const order = await createOrder(amount, "INR", `inv_${invoiceId.slice(0, 8)}`);

  return {
    order_id: (order as any).id,
    amount: (order as any).amount,
    currency: (order as any).currency,
    invoice_id: invoiceId,
    student_name: `${invoice.first_name} ${invoice.last_name}`,
  };
};

export const verifyOnlinePayment = async (
  orderId: string,
  paymentId: string,
  signature: string,
  invoiceId: string
) => {
  const isValid = verifyPaymentSignature(orderId, paymentId, signature);

  if (!isValid) {
    throw { status: 400, code: "INVALID_SIGNATURE", message: "Payment signature verification failed" };
  }

  const invoice = await getInvoiceById(invoiceId);

  const [payment] = await db
    .insert(payments)
    .values({
      invoice_id: invoiceId,
      student_id: invoice.student_id,
      amount: invoice.amount,
      method: "online" as any,
      gateway: "razorpay",
      gateway_txn_id: paymentId,
      status: "success" as any,
    })
    .returning();

  await db
    .update(invoices)
    .set({ status: "paid", updated_at: new Date() })
    .where(eq(invoices.id, invoiceId));

  return payment;
};

export const listPayments = async (filters: PaymentFilters) => {
  const { student_id, method, limit, offset } = filters;

  const conditions: any[] = [];
  if (student_id) conditions.push(eq(payments.student_id, student_id));
  if (method) conditions.push(eq(payments.method, method as any));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: payments.id,
        invoice_id: payments.invoice_id,
        student_id: payments.student_id,
        amount: payments.amount,
        payment_date: payments.payment_date,
        method: payments.method,
        gateway: payments.gateway,
        gateway_txn_id: payments.gateway_txn_id,
        status: payments.status,
        received_by: payments.received_by,
        remarks: payments.remarks,
        created_at: payments.created_at,
        first_name: users.first_name,
        last_name: users.last_name,
        roll_number: students.roll_number,
      })
      .from(payments)
      .innerJoin(students, eq(payments.student_id, students.id))
      .innerJoin(users, eq(students.user_id, users.id))
      .where(where)
      .orderBy(desc(payments.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(payments)
      .where(where),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const getPaymentReceipt = async (paymentId: string) => {
  const result = await db
    .select({
      id: payments.id,
      invoice_id: payments.invoice_id,
      student_id: payments.student_id,
      amount: payments.amount,
      payment_date: payments.payment_date,
      method: payments.method,
      gateway: payments.gateway,
      gateway_txn_id: payments.gateway_txn_id,
      status: payments.status,
      remarks: payments.remarks,
      created_at: payments.created_at,
      first_name: users.first_name,
      last_name: users.last_name,
      roll_number: students.roll_number,
      admission_no: students.admission_no,
      invoice_amount: invoices.amount,
      due_date: invoices.due_date,
      invoice_status: invoices.status,
      fee_structure_name: fee_structures.name,
      academic_year: fee_structures.academic_year,
    })
    .from(payments)
    .innerJoin(students, eq(payments.student_id, students.id))
    .innerJoin(users, eq(students.user_id, users.id))
    .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .where(eq(payments.id, paymentId))
    .limit(1);

  if (!result[0]) {
    throw { status: 404, code: "PAYMENT_NOT_FOUND", message: "Payment not found" };
  }

  return result[0];
};

export const listDues = async (filters: DuesFilters) => {
  const { class_id, academic_year, limit, offset } = filters;

  const conditions: any[] = [ne(invoices.status, "paid")];
  if (academic_year) conditions.push(eq(fee_structures.academic_year, academic_year));
  if (class_id) conditions.push(eq(students.class_id, class_id));

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: invoices.id,
        student_id: invoices.student_id,
        fee_structure_id: invoices.fee_structure_id,
        amount: invoices.amount,
        due_date: invoices.due_date,
        status: invoices.status,
        concession_amount: invoices.concession_amount,
        created_at: invoices.created_at,
        first_name: users.first_name,
        last_name: users.last_name,
        roll_number: students.roll_number,
        fee_structure_name: fee_structures.name,
        academic_year: fee_structures.academic_year,
      })
      .from(invoices)
      .innerJoin(students, eq(invoices.student_id, students.id))
      .innerJoin(users, eq(students.user_id, users.id))
      .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
      .where(and(...conditions))
      .orderBy(invoices.due_date)
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(invoices)
      .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
      .innerJoin(students, eq(invoices.student_id, students.id))
      .where(and(...conditions)),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const sendFeeReminders = async (filters: Partial<DuesFilters>) => {
  // Stub: get due students, enqueue notifications
  const dues = await listDues({
    class_id: filters.class_id,
    academic_year: filters.academic_year,
    page: 1,
    limit: 1000,
    offset: 0,
  });

  // In production this would call a notification service
  return {
    reminder_count: dues.total,
    message: "Reminders queued for all due students",
  };
};

export const applyDiscount = async (input: ApplyDiscountInput) => {
  const existing = await db
    .select({ id: invoices.id })
    .from(invoices)
    .where(eq(invoices.id, input.invoice_id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "INVOICE_NOT_FOUND", message: "Invoice not found" };
  }

  const [updated] = await db
    .update(invoices)
    .set({
      concession_amount: input.concession_amount,
      concession_reason: input.concession_reason,
      updated_at: new Date(),
    })
    .where(eq(invoices.id, input.invoice_id))
    .returning();

  return updated;
};

export const getFinancialReport = async (academicYear?: string) => {
  const conditions: any[] = [];
  if (academicYear) conditions.push(eq(fee_structures.academic_year, academicYear));

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  // Total collected
  const collectedResult = await db
    .select({ total: sql<number>`coalesce(sum(${payments.amount}), 0)::real` })
    .from(payments)
    .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .where(and(eq(payments.status, "success" as any), where));

  // Total dues
  const duesResult = await db
    .select({ total: sql<number>`coalesce(sum(${invoices.amount} - coalesce(${invoices.concession_amount}, 0)), 0)::real` })
    .from(invoices)
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .where(and(ne(invoices.status, "paid"), where));

  // Breakdown by category
  const breakdown = await db
    .select({
      category_name: fee_categories.name,
      total_collected: sql<number>`coalesce(sum(${payments.amount}), 0)::real`,
      invoice_count: sql<number>`count(distinct ${invoices.id})::int`,
    })
    .from(payments)
    .innerJoin(invoices, eq(payments.invoice_id, invoices.id))
    .innerJoin(fee_structures, eq(invoices.fee_structure_id, fee_structures.id))
    .innerJoin(fee_categories, eq(fee_structures.category_id, fee_categories.id))
    .where(and(eq(payments.status, "success" as any), where))
    .groupBy(fee_categories.name);

  return {
    total_collected: collectedResult[0]?.total ?? 0,
    total_dues: duesResult[0]?.total ?? 0,
    breakdown,
  };
};

export const getCollectionReport = async (from: string, to: string) => {
  const result = await db
    .select({
      date: sql<string>`date(${payments.payment_date})`,
      total: sql<number>`coalesce(sum(${payments.amount}), 0)::real`,
      count: sql<number>`count(*)::int`,
    })
    .from(payments)
    .where(
      and(
        eq(payments.status, "success" as any),
        gte(payments.payment_date, new Date(from)),
        lte(payments.payment_date, new Date(to))
      )
    )
    .groupBy(sql`date(${payments.payment_date})`)
    .orderBy(sql`date(${payments.payment_date})`);

  return result;
};
