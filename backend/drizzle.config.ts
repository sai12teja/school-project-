import type { Config } from "drizzle-kit";
import * as dotenv from "dotenv";
dotenv.config();

export default {
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: {
    url: process.env[
      (
        JSON.parse(
          require("fs").readFileSync("../school.config.json", "utf-8")
        ) as { database: { connection_string_env: string } }
      ).database.connection_string_env
    ] as string,
  },
} satisfies Config;
