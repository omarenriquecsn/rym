import { Prisma } from "@prisma/client";
import { AppError } from "../interfaces/errors";

/**
 * Convierte errores de Prisma en respuestas HTTP legibles (p. ej. migraciones pendientes).
 */
export function toAppErrorFromPrisma(error: unknown, context: string): AppError {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2021") {
      return new AppError(
        `${context}: falta una tabla en la base de datos. Ejecuta las migraciones de Prisma en el servidor.`,
        503
      );
    }
    if (error.code === "P2022") {
      return new AppError(
        `${context}: falta una columna en la base de datos. Ejecuta las migraciones de Prisma en el servidor.`,
        503
      );
    }
  }
  if (error instanceof Error) {
    return new AppError(`${context}: ${error.message}`, 500);
  }
  return new AppError(context, 500);
}
