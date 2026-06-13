import bcrypt from "bcryptjs";

const ROUNDS = 12;

export const hashPassword = (plain: string) => bcrypt.hash(plain, ROUNDS);
export const comparePassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);
export const hashToken = (token: string) => bcrypt.hash(token, 10);
export const compareToken = (token: string, hash: string) => bcrypt.compare(token, hash);
