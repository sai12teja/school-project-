import { z } from "zod";

export const sendNotificationSchema = z.object({
  user_ids: z.array(z.string().uuid()).min(1),
  title: z.string().min(1).max(200),
  body: z.string().min(1),
  type: z.enum(["push", "sms", "email", "in_app"]),
  data: z.record(z.unknown()).optional(),
});

export const createAnnouncementSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
  target_roles: z.array(z.string()).optional(),
});

export const updateAnnouncementSchema = createAnnouncementSchema.partial();

export const issueCircularSchema = z.object({
  title: z.string().min(1).max(200),
  content: z.string().min(1),
});

export const bulkSMSSchema = z.object({
  phone_numbers: z.array(z.string().min(5)).min(1),
  message: z.string().min(1),
});

export const bulkEmailSchema = z.object({
  emails: z.array(z.string().email()).min(1),
  subject: z.string().min(1),
  html: z.string().min(1),
});

export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;
export type CreateAnnouncementInput = z.infer<typeof createAnnouncementSchema>;
export type UpdateAnnouncementInput = z.infer<typeof updateAnnouncementSchema>;
export type IssueCircularInput = z.infer<typeof issueCircularSchema>;
export type BulkSMSInput = z.infer<typeof bulkSMSSchema>;
export type BulkEmailInput = z.infer<typeof bulkEmailSchema>;
