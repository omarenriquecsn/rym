import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { isAppError } from "../interfaces/errors";
import * as logRepository from "../repositories/log.repository";

function getStatusCode(error: unknown): number {
  if (isAppError(error)) return error.statusCode;
  return 500;
}

function getMessage(error: unknown): string {
  if (isAppError(error)) return error.message;
  if (error instanceof Error) return error.message;
  return "Error interno del servidor";
}

function getClientDetails(error: unknown): string | undefined {
  if (isAppError(error)) {
    return error.statusCode >= 500 ? undefined : error.message;
  }
  if (process.env.NODE_ENV === "development" && error instanceof Error) {
    return error.message;
  }
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === "P2021" || error.code === "P2022") {
      return "Base de datos desactualizada: en el servidor ejecuta «npx prisma migrate deploy» o el script apply-password-reset-schema.sql.";
    }
  }
  return undefined;
}

export function errorMiddleware(
  error: unknown,
  req: Request,
  res: Response,
  _next: NextFunction
): void {
  const statusCode = getStatusCode(error);
  const message = getMessage(error);
  const stack = error instanceof Error ? error.stack ?? null : null;

  void logRepository
    .createErrorLog({
      message,
      stack,
      path: req.path,
      method: req.method,
      statusCode,
      userId: req.user?.sub ?? null,
    })
    .catch((dbErr: unknown) => {
      console.error("No se pudo persistir el log de error:", dbErr);
    });

  const details = getClientDetails(error);
  const publicMessage =
    statusCode === 500 && !isAppError(error)
      ? "Error interno del servidor"
      : message;

  const body: { success: false; message: string; details?: string } = {
    success: false,
    message: publicMessage,
  };

  if (details) {
    body.details = details;
  } else if (process.env.NODE_ENV === "development" && error instanceof Error) {
    body.details = error.message;
  }

  if (statusCode >= 500) {
    console.error(`[${req.method} ${req.path}]`, error);
  }

  res.status(statusCode).json(body);
}
