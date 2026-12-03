import type { AuthTokenPayload } from "./auth.interface";

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
    }
  }
}

export {};
