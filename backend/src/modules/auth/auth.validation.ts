import { z } from "zod";

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  device_token: z.string().optional(),
  platform: z.enum(["android", "ios", "web"]).optional(),
});

export const registerSchema = z.object({
  first_name: z.string().min(1).max(100),
  last_name: z.string().min(1).max(100),
  email: z.string().email(),
  password: z.string().min(8).max(128),
  phone: z.string().optional(),
  role: z.enum(["admin", "teacher", "student", "parent", "mentor", "finance", "driver", "librarian"]),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const verifyOTPSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  purpose: z.string(),
});

export const resetPasswordSchema = z.object({
  email: z.string().email(),
  code: z.string().length(6),
  new_password: z.string().min(8).max(128),
});

export const changePasswordSchema = z.object({
  current_password: z.string().min(8),
  new_password: z.string().min(8).max(128),
});

export const sendOTPSchema = z.object({
  email: z.string().email(),
  purpose: z.string().min(1),
});

export const verifyMobileSchema = z.object({
  phone: z.string().min(7),
  code: z.string().length(6),
});

export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
