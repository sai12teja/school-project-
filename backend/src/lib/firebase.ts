import admin from "firebase-admin";
import { env } from "../config";

if (!admin.apps.length) {
  const serviceAccount = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT || "{}");
  admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
}

export const sendPushNotification = async (
  deviceToken: string,
  title: string,
  body: string,
  data?: Record<string, string>
) => {
  return admin.messaging().send({
    token: deviceToken,
    notification: { title, body },
    data: data ?? {},
    android: { priority: "high" },
    apns: { payload: { aps: { sound: "default" } } },
  });
};

export const sendMulticastPush = async (
  tokens: string[],
  title: string,
  body: string,
  data?: Record<string, string>
) => {
  if (!tokens.length) return;
  return admin.messaging().sendEachForMulticast({
    tokens,
    notification: { title, body },
    data: data ?? {},
  });
};

export default admin;
