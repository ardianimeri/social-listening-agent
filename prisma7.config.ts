// Prisma CLI configuration (used by `prisma migrate`, `prisma generate`, `prisma studio`).
// It is NOT used by the running app - the app connects in src/lib/prisma.ts.
import "dotenv/config"; // loads variables from .env into process.env
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    // Migrations use the DIRECT (non-pooled) Neon connection,
    // because they rely on database locks that don't work through a pooler.
    url: process.env["DIRECT_URL"],
  },
});
