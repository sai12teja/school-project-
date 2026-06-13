import { z } from "zod";

const roleValues = ["admin", "teacher", "student", "parent", "mentor", "finance", "driver", "librarian"] as const;
const statusValues = ["active", "inactive", "suspended"] as const;

export const createUserSchema = z.object({
  first_name: z.string().min(1, "First name is required"),
  last_name: z.string().min(1, "Last name is required"),
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  phone: z.string().optional(),
  role: z.enum(roleValues, { errorMap: () => ({ message: "Invalid role" }) }),
});

export const updateUserSchema = z.object({
  first_name: z.string().min(1).optional(),
  last_name: z.string().min(1).optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  role: z.enum(roleValues).optional(),
  avatar_url: z.string().url().optional(),
});

export const changeRoleSchema = z.object({
  role: z.enum(roleValues, { errorMap: () => ({ message: "Invalid role" }) }),
});

export const changeStatusSchema = z.object({
  status: z.enum(statusValues, { errorMap: () => ({ message: "Invalid status" }) }),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type ChangeRoleInput = z.infer<typeof changeRoleSchema>;
export type ChangeStatusInput = z.infer<typeof changeStatusSchema>;
