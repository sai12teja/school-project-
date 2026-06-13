import { z } from "zod";

export const createBookSchema = z.object({
  title: z.string().min(1).max(300),
  author: z.string().min(1).max(200),
  isbn: z.string().max(20).optional(),
  category: z.string().max(100).optional(),
  publisher: z.string().max(200).optional(),
  edition: z.string().max(50).optional(),
  total_copies: z.number().int().min(1),
  shelf_location: z.string().max(50).optional(),
});

export const updateBookSchema = createBookSchema.partial();

export const issueBookSchema = z.object({
  book_id: z.string().uuid(),
  member_id: z.string().uuid(),
  due_date: z.string().min(1),
});

export const returnBookSchema = z.object({
  issue_id: z.string().uuid(),
});

export const payFineSchema = z.object({
  amount: z.number().min(0),
});

export const reserveBookSchema = z.object({
  book_id: z.string().uuid(),
});

export type CreateBookInput = z.infer<typeof createBookSchema>;
export type UpdateBookInput = z.infer<typeof updateBookSchema>;
export type IssueBookInput = z.infer<typeof issueBookSchema>;
export type ReturnBookInput = z.infer<typeof returnBookSchema>;
export type PayFineInput = z.infer<typeof payFineSchema>;
export type ReserveBookInput = z.infer<typeof reserveBookSchema>;
