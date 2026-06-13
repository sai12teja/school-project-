import { eq, and } from "drizzle-orm";
import { db } from "../../db/client";
import { users, refresh_tokens, otps } from "../../db/schema";
import { hashPassword, comparePassword, hashToken, compareToken } from "../../lib/hash";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../../lib/jwt";
import { generateOTP, getOTPExpiry } from "../../lib/otp";
import { sendOTPEmail } from "../../lib/mailer";
import type { LoginInput, RegisterInput } from "./auth.validation";

export const register = async (input: RegisterInput) => {
  const existing = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (existing) throw { status: 409, code: "EMAIL_EXISTS", message: "Email already registered" };

  const password_hash = await hashPassword(input.password);
  const [user] = await db.insert(users).values({ ...input, password_hash }).returning({
    id: users.id, first_name: users.first_name, last_name: users.last_name,
    email: users.email, role: users.role, status: users.status, created_at: users.created_at,
  });
  return user;
};

export const login = async (input: LoginInput) => {
  const user = await db.query.users.findFirst({ where: eq(users.email, input.email) });
  if (!user) throw { status: 401, code: "INVALID_CREDENTIALS", message: "Invalid email or password" };
  if (user.status !== "active") throw { status: 403, code: "ACCOUNT_SUSPENDED", message: "Account is suspended" };

  const valid = await comparePassword(input.password, user.password_hash);
  if (!valid) throw { status: 401, code: "INVALID_CREDENTIALS", message: "Invalid email or password" };

  if (input.device_token) {
    await db.update(users)
      .set({ device_token: input.device_token, platform: input.platform ?? null })
      .where(eq(users.id, user.id));
  }

  const payload = { sub: user.id, role: user.role, email: user.email };
  const accessToken = signAccessToken(payload);
  const refreshToken = signRefreshToken(payload);
  const tokenHash = await hashToken(refreshToken);

  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + 7);
  await db.insert(refresh_tokens).values({ user_id: user.id, token_hash: tokenHash, expires_at: expiresAt });

  const { password_hash: _, ...safeUser } = user;
  return { user: safeUser, accessToken, refreshToken };
};

export const logout = async (userId: string, refreshToken: string) => {
  const tokens = await db.query.refresh_tokens.findMany({
    where: and(eq(refresh_tokens.user_id, userId), eq(refresh_tokens.revoked, false)),
  });
  for (const t of tokens) {
    if (await compareToken(refreshToken, t.token_hash)) {
      await db.update(refresh_tokens).set({ revoked: true }).where(eq(refresh_tokens.id, t.id));
      return;
    }
  }
};

export const refreshAccessToken = async (token: string) => {
  let payload;
  try { payload = verifyRefreshToken(token); } catch { throw { status: 401, code: "INVALID_TOKEN", message: "Invalid refresh token" }; }

  const tokens = await db.query.refresh_tokens.findMany({
    where: and(eq(refresh_tokens.user_id, payload.sub), eq(refresh_tokens.revoked, false)),
  });
  let found = false;
  for (const t of tokens) {
    if (await compareToken(token, t.token_hash)) { found = true; break; }
  }
  if (!found) throw { status: 401, code: "INVALID_TOKEN", message: "Refresh token not found or revoked" };

  const user = await db.query.users.findFirst({ where: eq(users.id, payload.sub) });
  if (!user || user.status !== "active") throw { status: 403, code: "ACCOUNT_INACTIVE", message: "Account inactive" };

  return signAccessToken({ sub: user.id, role: user.role, email: user.email });
};

export const forgotPassword = async (email: string) => {
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) return;

  const code = generateOTP();
  await db.insert(otps).values({
    user_id: user.id, code, purpose: "password_reset", expires_at: getOTPExpiry(10),
  });
  await sendOTPEmail(email, code);
};

export const verifyOTP = async (email: string, code: string, purpose: string) => {
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };

  const otp = await db.query.otps.findFirst({
    where: and(eq(otps.user_id, user.id), eq(otps.code, code), eq(otps.purpose, purpose), eq(otps.used, false)),
  });
  if (!otp || otp.expires_at < new Date()) {
    throw { status: 422, code: "INVALID_OTP", message: "OTP is invalid or expired" };
  }
  await db.update(otps).set({ used: true }).where(eq(otps.id, otp.id));
  return true;
};

export const resetPassword = async (email: string, code: string, newPassword: string) => {
  await verifyOTP(email, code, "password_reset");
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  const password_hash = await hashPassword(newPassword);
  await db.update(users).set({ password_hash, updated_at: new Date() }).where(eq(users.id, user.id));
};

export const changePassword = async (userId: string, currentPassword: string, newPassword: string) => {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  const valid = await comparePassword(currentPassword, user.password_hash);
  if (!valid) throw { status: 401, code: "INVALID_CREDENTIALS", message: "Current password is incorrect" };
  const password_hash = await hashPassword(newPassword);
  await db.update(users).set({ password_hash, updated_at: new Date() }).where(eq(users.id, user.id));
};

export const getMe = async (userId: string) => {
  const user = await db.query.users.findFirst({ where: eq(users.id, userId) });
  if (!user) throw { status: 404, code: "USER_NOT_FOUND", message: "User not found" };
  const { password_hash, ...safe } = user;
  return safe;
};
