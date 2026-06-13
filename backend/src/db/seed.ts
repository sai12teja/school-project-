import dotenv from "dotenv";
dotenv.config();

import { db } from "./client";
import { users } from "./schema/users";
import { hashPassword } from "../lib/hash";

async function seed() {
  const password = "Admin@123";
  const hash = await hashPassword(password);

  await db.insert(users).values({
    first_name: "Admin",
    last_name: "User",
    email: "admin@school.com",
    password_hash: hash,
    role: "admin",
    status: "active",
    email_verified: true,
  }).onConflictDoNothing();

  console.log("Admin seeded — email: admin@school.com / password: Admin@123");
  process.exit(0);
}

seed().catch((err) => { console.error(err); process.exit(1); });
