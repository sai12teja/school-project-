import jwt from "jsonwebtoken";
import { env } from "../config";

export interface JWTPayload {
  sub: string;
  role: string;
  email: string;
  iat?: number;
  exp?: number;
}

export const signAccessToken = (payload: Omit<JWTPayload, "iat" | "exp">) =>
  jwt.sign(payload, env.JWT_SECRET, { expiresIn: env.ACCESS_TOKEN_EXPIRY as jwt.SignOptions["expiresIn"] });

export const signRefreshToken = (payload: Omit<JWTPayload, "iat" | "exp">) =>
  jwt.sign(payload, env.JWT_REFRESH_SECRET, { expiresIn: env.REFRESH_TOKEN_EXPIRY as jwt.SignOptions["expiresIn"] });

export const verifyAccessToken = (token: string): JWTPayload =>
  jwt.verify(token, env.JWT_SECRET) as JWTPayload;

export const verifyRefreshToken = (token: string): JWTPayload =>
  jwt.verify(token, env.JWT_REFRESH_SECRET) as JWTPayload;
