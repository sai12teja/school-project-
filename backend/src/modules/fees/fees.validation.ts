import { z } from "zod";

export const createFeeStructureSchema = z.object({
  name: z.string().min(1),
  category_id: z.string().uuid(),
  amount: z.number().positive(),
  academic_year: z.string().min(1),
  due_date: z.string().optional(),
  class_ids: z.array(z.string().uuid()).optional(),
});

export const updateFeeStructureSchema = createFeeStructureSchema.partial();

export const createFeeCategorySchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
});

export const assignFeeSchema = z.object({
  fee_structure_id: z.string().uuid(),
  student_ids: z.array(z.string().uuid()).optional(),
  class_id: z.string().uuid().optional(),
});

export const generateInvoicesSchema = z.object({
  fee_structure_id: z.string().uuid(),
  student_ids: z.array(z.string().uuid()).optional(),
  class_id: z.string().uuid().optional(),
});

export const recordPaymentSchema = z.object({
  invoice_id: z.string().uuid(),
  amount: z.number().positive(),
  method: z.enum(["cash", "card", "upi", "bank_transfer", "online"]),
  remarks: z.string().optional(),
  received_by: z.string().uuid().optional(),
});

export const onlinePaymentSchema = z.object({
  invoice_id: z.string().uuid(),
  amount: z.number().positive(),
});

export const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
  invoice_id: z.string().uuid(),
});

export const applyDiscountSchema = z.object({
  invoice_id: z.string().uuid(),
  concession_amount: z.number().min(0),
  concession_reason: z.string().optional(),
});

export type CreateFeeStructureInput = z.infer<typeof createFeeStructureSchema>;
export type UpdateFeeStructureInput = z.infer<typeof updateFeeStructureSchema>;
export type CreateFeeCategoryInput = z.infer<typeof createFeeCategorySchema>;
export type AssignFeeInput = z.infer<typeof assignFeeSchema>;
export type GenerateInvoicesInput = z.infer<typeof generateInvoicesSchema>;
export type RecordPaymentInput = z.infer<typeof recordPaymentSchema>;
export type OnlinePaymentInput = z.infer<typeof onlinePaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type ApplyDiscountInput = z.infer<typeof applyDiscountSchema>;
