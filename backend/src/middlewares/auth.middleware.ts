import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../interfaces/errors";
import type { JwtUserPayload } from "../interfaces/auth.interface";

function extractBearerToken(authorization: string | undefined): string | null {
  if (!authorization || !authorization.startsWith("Bearer ")) return null;
  return authorization.slice("Bearer ".length).trim() || null;
}

export function authMiddleware(
  req: Request,
  _res: Response,
  next: NextFunction
): void {
  try {
    const token = extractBearerToken(req.headers.authorization);
    if (!token) {
      next(new AppError("Token requerido", 401));
      return;
    }

    const decoded = jwt.verify(token, env.JWT_SECRET) as unknown as JwtUserPayload;
    if (!decoded.sub || !decoded.username) {
      next(new AppError("Token inválido", 401));
      return;
    }

    req.user = { sub: decoded.sub, username: decoded.username };
    next();
  } catch (err: unknown) {
    if (err instanceof jwt.JsonWebTokenError) {
      next(new AppError("Token inválido o expirado", 401));
      return;
    }
    next(err);
  }
}
