import dotenv from "dotenv";
dotenv.config();
import fs from "fs";
import path from "path";

const configPath = path.resolve(__dirname, "../../../school.config.json");
const raw = fs.readFileSync(configPath, "utf-8");
export const appConfig = JSON.parse(raw) as AppConfig;

export interface AppConfig {
  app: { name: string; base_url: string };
  database: { provider: string; connection_string_env: string };
  auth: {
    jwt_secret_env: string;
    refresh_secret_env: string;
    access_token_expiry: string;
    refresh_token_expiry: string;
  };
  payments: { provider: string; key_id_env: string; key_secret_env: string };
  notifications: { provider: string; credentials_env: string };
  storage: {
    provider: string;
    cloud_name_env: string;
    api_key_env: string;
    api_secret_env: string;
  };
  email: {
    provider: string;
    host_env: string;
    port_env: string;
    user_env: string;
    pass_env: string;
    from_env: string;
  };
  sms: {
    provider: string;
    account_sid_env: string;
    auth_token_env: string;
    phone_env: string;
  };
  modules: string[];
}

export const env = {
  DATABASE_URL: process.env[appConfig.database.connection_string_env]!,
  JWT_SECRET: process.env[appConfig.auth.jwt_secret_env]!,
  JWT_REFRESH_SECRET: process.env[appConfig.auth.refresh_secret_env]!,
  ACCESS_TOKEN_EXPIRY: appConfig.auth.access_token_expiry,
  REFRESH_TOKEN_EXPIRY: appConfig.auth.refresh_token_expiry,
  RAZORPAY_KEY_ID: process.env[appConfig.payments.key_id_env]!,
  RAZORPAY_KEY_SECRET: process.env[appConfig.payments.key_secret_env]!,
  FIREBASE_SERVICE_ACCOUNT: process.env[appConfig.notifications.credentials_env]!,
  CLOUDINARY_CLOUD_NAME: process.env[appConfig.storage.cloud_name_env]!,
  CLOUDINARY_API_KEY: process.env[appConfig.storage.api_key_env]!,
  CLOUDINARY_API_SECRET: process.env[appConfig.storage.api_secret_env]!,
  SMTP_HOST: process.env[appConfig.email.host_env]!,
  SMTP_PORT: parseInt(process.env[appConfig.email.port_env] ?? "587"),
  SMTP_USER: process.env[appConfig.email.user_env]!,
  SMTP_PASS: process.env[appConfig.email.pass_env]!,
  SMTP_FROM: process.env[appConfig.email.from_env]!,
  TWILIO_ACCOUNT_SID: process.env[appConfig.sms.account_sid_env]!,
  TWILIO_AUTH_TOKEN: process.env[appConfig.sms.auth_token_env]!,
  TWILIO_PHONE: process.env[appConfig.sms.phone_env]!,
  PORT: parseInt(process.env.PORT ?? "5000"),
  NODE_ENV: process.env.NODE_ENV ?? "development",
};
