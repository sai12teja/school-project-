import nodemailer from "nodemailer";
import { env } from "../config";

const transporter = nodemailer.createTransport({
  host: env.SMTP_HOST,
  port: env.SMTP_PORT,
  secure: env.SMTP_PORT === 465,
  auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
});

export const sendMail = (to: string, subject: string, html: string) =>
  transporter.sendMail({ from: env.SMTP_FROM, to, subject, html });

export const sendOTPEmail = (to: string, otp: string) =>
  sendMail(
    to,
    "Your OTP Code",
    `<p>Your verification code is: <strong>${otp}</strong></p><p>Expires in 10 minutes.</p>`
  );
