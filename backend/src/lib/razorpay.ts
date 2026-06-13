import Razorpay from "razorpay";
import { env } from "../config";
import crypto from "crypto";

export const razorpay = new Razorpay({
  key_id: env.RAZORPAY_KEY_ID,
  key_secret: env.RAZORPAY_KEY_SECRET,
});

export const createOrder = (amount: number, currency = "INR", receipt?: string) =>
  razorpay.orders.create({ amount: Math.round(amount * 100), currency, receipt });

export const verifyPaymentSignature = (
  orderId: string,
  paymentId: string,
  signature: string
): boolean => {
  const body = `${orderId}|${paymentId}`;
  const expected = crypto
    .createHmac("sha256", env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest("hex");
  return expected === signature;
};
