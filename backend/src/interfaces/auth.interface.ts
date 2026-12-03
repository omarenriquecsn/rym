export interface LoginCredentials {
  usernameOrEmail: string;
  password: string;
}

export interface AuthTokenPayload {
  sub: string;
  username: string;
}

/** Contenido del JWT tras verificación (sin uso de `any`). */
export interface JwtUserPayload {
  sub: string;
  username: string;
  iat?: number;
  exp?: number;
}

export interface LoginSuccessResponse {
  user: {
    id: string;
    email: string;
    fullName: string;
    role: "admin" | "seller" | "warehouse";
    createdAt: string;
  };
  tokens: {
    accessToken: string;
    tokenType: "Bearer";
    expiresIn: string;
  };
}
