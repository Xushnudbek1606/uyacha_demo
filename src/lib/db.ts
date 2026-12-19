import { PrismaClient } from "@prisma/client";
import fs from "fs";
import path from "path";

function getRuntimeDatabaseUrl(): string | undefined {
  if (process.platform === "win32") {
    return undefined;
  }

  const candidatePaths = [
    path.join(process.cwd(), "prisma", "dev.db"),
    path.resolve("prisma", "dev.db"),
  ];
  const bundledDb = candidatePaths.find((p) => fs.existsSync(p));
  if (!bundledDb) {
    return undefined;
  }

  // Check if the database directory is writable (true during build/VPS, false in Netlify Serverless /var/task)
  let isWritable = false;
  try {
    fs.accessSync(path.dirname(bundledDb), fs.constants.W_OK);
    fs.accessSync(bundledDb, fs.constants.W_OK);
    isWritable = true;
  } catch {
    isWritable = false;
  }

  if (!isWritable && fs.existsSync("/tmp")) {
    const tmpDb = "/tmp/uyacha_demo.db";
    try {
      if (!fs.existsSync(tmpDb)) {
        fs.copyFileSync(bundledDb, tmpDb);
      }
      return `file:${tmpDb}`;
    } catch {
      // Fallback to bundledDb below
    }
  }

  return `file:${bundledDb}`;
}

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

const runtimeUrl = getRuntimeDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    ...(runtimeUrl ? { datasources: { db: { url: runtimeUrl } } } : {}),
    log: ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;
