import { prisma } from "../config/database";
import type { PersistedErrorLogInput } from "../interfaces/log.interface";

export async function createErrorLog(
  input: PersistedErrorLogInput
): Promise<void> {
  await prisma.log.create({
    data: {
      message: input.message,
      stack: input.stack,
      path: input.path ?? null,
      method: input.method ?? null,
      statusCode: input.statusCode,
      userId: input.userId,
    },
  });
}
