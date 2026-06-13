import { eq, sql, desc } from "drizzle-orm";
import { db } from "../../db/client";
import {
  notifications,
  announcements,
  circulars,
  users,
} from "../../db/schema";
import { sendPushNotification } from "../../lib/firebase";
import { uploadFile } from "../../lib/cloudinary";
import { sendMail } from "../../lib/mailer";
import type {
  SendNotificationInput,
  CreateAnnouncementInput,
  UpdateAnnouncementInput,
  IssueCircularInput,
} from "./notifications.validation";

type PaginationFilters = {
  page: number;
  limit: number;
  offset: number;
};

export const getUserNotifications = async (
  userId: string,
  filters: PaginationFilters
) => {
  const { limit, offset } = filters;

  const [data, countResult] = await Promise.all([
    db
      .select()
      .from(notifications)
      .where(eq(notifications.user_id, userId))
      .orderBy(desc(notifications.created_at))
      .limit(limit)
      .offset(offset),
    db
      .select({ count: sql<number>`count(*)::int` })
      .from(notifications)
      .where(eq(notifications.user_id, userId)),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const markRead = async (notifId: string, userId: string) => {
  const existing = await db
    .select({ id: notifications.id })
    .from(notifications)
    .where(eq(notifications.id, notifId))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "NOTIFICATION_NOT_FOUND", message: "Notification not found" };
  }

  const [updated] = await db
    .update(notifications)
    .set({ read: "true" })
    .where(eq(notifications.id, notifId))
    .returning();

  return updated;
};

export const markAllRead = async (userId: string) => {
  const result = await db
    .update(notifications)
    .set({ read: "true" })
    .where(eq(notifications.user_id, userId))
    .returning({ id: notifications.id });

  return { updated: result.length };
};

export const sendNotification = async (
  input: SendNotificationInput,
  senderId: string
) => {
  let sentCount = 0;

  for (const userId of input.user_ids) {
    // Always insert in_app notification
    await db.insert(notifications).values({
      user_id: userId,
      title: input.title,
      body: input.body,
      type: input.type,
      data: input.data as any ?? null,
      read: "false",
    });

    // If push type, look up device token and send
    if (input.type === "push") {
      const userRecord = await db
        .select({ device_token: users.device_token })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      const token = userRecord[0]?.device_token;
      if (token) {
        try {
          const stringData: Record<string, string> = {};
          if (input.data) {
            for (const [k, v] of Object.entries(input.data)) {
              stringData[k] = String(v);
            }
          }
          await sendPushNotification(token, input.title, input.body, stringData);
        } catch {
          // Silently continue if push fails for one user
        }
      }
    }

    sentCount++;
  }

  return { sent: sentCount };
};

export const listAnnouncements = async (filters: PaginationFilters) => {
  const { limit, offset } = filters;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: announcements.id,
        title: announcements.title,
        content: announcements.content,
        target_roles: announcements.target_roles,
        created_by: announcements.created_by,
        created_at: announcements.created_at,
        updated_at: announcements.updated_at,
        author_first_name: users.first_name,
        author_last_name: users.last_name,
      })
      .from(announcements)
      .innerJoin(users, eq(announcements.created_by, users.id))
      .orderBy(desc(announcements.created_at))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(announcements),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const createAnnouncement = async (
  input: CreateAnnouncementInput,
  createdBy: string
) => {
  const [inserted] = await db
    .insert(announcements)
    .values({
      title: input.title,
      content: input.content,
      target_roles: input.target_roles ? (input.target_roles as any) : null,
      created_by: createdBy,
    })
    .returning();

  return inserted;
};

export const updateAnnouncement = async (
  id: string,
  input: UpdateAnnouncementInput
) => {
  const existing = await db
    .select({ id: announcements.id })
    .from(announcements)
    .where(eq(announcements.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ANNOUNCEMENT_NOT_FOUND", message: "Announcement not found" };
  }

  const updateData: any = { ...input, updated_at: new Date() };
  if (input.target_roles !== undefined) {
    updateData.target_roles = input.target_roles as any;
  }

  const [updated] = await db
    .update(announcements)
    .set(updateData)
    .where(eq(announcements.id, id))
    .returning();

  return updated;
};

export const deleteAnnouncement = async (id: string) => {
  const existing = await db
    .select({ id: announcements.id })
    .from(announcements)
    .where(eq(announcements.id, id))
    .limit(1);

  if (!existing[0]) {
    throw { status: 404, code: "ANNOUNCEMENT_NOT_FOUND", message: "Announcement not found" };
  }

  await db.delete(announcements).where(eq(announcements.id, id));
  return { id };
};

export const issueCircular = async (
  input: IssueCircularInput,
  issuedBy: string,
  filePath?: string
) => {
  let pdfUrl: string | undefined;

  if (filePath) {
    const result = await uploadFile(filePath, "circulars", "raw");
    pdfUrl = result.secure_url;
  }

  const [inserted] = await db
    .insert(circulars)
    .values({
      title: input.title,
      content: input.content,
      pdf_url: pdfUrl,
      issued_by: issuedBy,
      issued_at: new Date(),
    })
    .returning();

  return inserted;
};

export const listCirculars = async (filters: PaginationFilters) => {
  const { limit, offset } = filters;

  const [data, countResult] = await Promise.all([
    db
      .select({
        id: circulars.id,
        title: circulars.title,
        content: circulars.content,
        pdf_url: circulars.pdf_url,
        issued_by: circulars.issued_by,
        issued_at: circulars.issued_at,
        created_at: circulars.created_at,
        issuer_first_name: users.first_name,
        issuer_last_name: users.last_name,
      })
      .from(circulars)
      .innerJoin(users, eq(circulars.issued_by, users.id))
      .orderBy(desc(circulars.issued_at))
      .limit(limit)
      .offset(offset),
    db.select({ count: sql<number>`count(*)::int` }).from(circulars),
  ]);

  return { data, total: countResult[0]?.count ?? 0 };
};

export const sendBulkSMS = async (
  phones: string[],
  message: string
): Promise<{ count: number; message: string }> => {
  // Twilio integration point — log and return count
  console.log(`[BulkSMS] Sending to ${phones.length} numbers: "${message}"`);
  return { count: phones.length, message: "SMS queued for delivery (Twilio integration pending)" };
};

export const sendBulkEmail = async (
  emails: string[],
  subject: string,
  html: string
): Promise<{ sent: number; failed: number }> => {
  let sent = 0;
  let failed = 0;

  for (const email of emails) {
    try {
      await sendMail(email, subject, html);
      sent++;
    } catch (err) {
      console.error(`[BulkEmail] Failed to send to ${email}:`, err);
      failed++;
    }
  }

  return { sent, failed };
};
