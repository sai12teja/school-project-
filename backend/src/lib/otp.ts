import { authenticator } from "otplib";
import crypto from "crypto";

authenticator.options = { digits: 6, step: 300 };

export const generateOTP = (): string =>
  String(Math.floor(100000 + Math.random() * 900000));

export const getOTPExpiry = (minutes = 10): Date => {
  const d = new Date();
  d.setMinutes(d.getMinutes() + minutes);
  return d;
};
