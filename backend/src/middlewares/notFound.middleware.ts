import type { NextFunction, Request, Response } from "express";
import { AppError } from "../interfaces/errors";

export function notFoundMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.path}`, 404));
}
