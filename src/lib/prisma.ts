// The single Prisma client the whole app uses to talk to the database.
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";

// In development, Next.js reloads files on every save. Without this trick each
// reload would create a NEW client (and new DB connections) until Neon runs out
// of connections. We keep one client on `globalThis`, which survives reloads.
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function createPrismaClient() {
  // Prisma 7: the client talks to Postgres through the `pg` driver via an adapter.
  // DATABASE_URL is the POOLED Neon URL (safe for many serverless instances).
  const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
  return new PrismaClient({ adapter });
}

export const prisma = globalForPrisma.prisma ?? createPrismaClient();

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
