import dotenv from "dotenv";
dotenv.config();

import { app } from "./app";
import { env } from "./config";

const PORT = env.PORT;

app.listen(PORT, () => {
  console.log(`[server] ${env.NODE_ENV} — listening on http://localhost:${PORT}`);
  console.log(`[server] API base: http://localhost:${PORT}/api/v1`);
});

process.on("unhandledRejection", (reason) => {
  console.error("[server] Unhandled Rejection:", reason);
  process.exit(1);
});

process.on("uncaughtException", (err) => {
  console.error("[server] Uncaught Exception:", err);
  process.exit(1);
});
