import type { User } from './user';

/**
 * Credenciales enviadas al endpoint de inicio de sesión.
 */
export interface LoginCredentials {
  email: string;
  password: string;
}

/**
 * Respuesta típica del backend tras autenticación exitosa.
 */
export interface AuthTokens {
  accessToken: string;
  refreshToken?: string;
  expiresIn?: number;
}

/**
 * Carga útil mínima decodificada del JWT (sin verificar firma en cliente).
 */
export interface JwtClaims {
  sub: string;
  exp?: number;
  iat?: number;
  email?: string;
  name?: string;
  role?: string;
}

/**
 * Respuesta de login alineada con `User` y token de acceso.
 */
export interface AuthLoginResponse {
  user: User;
  tokens: AuthTokens;
}

/**
 * Estado de sesión manejado por `AuthContext`.
 */
export interface AuthSessionState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
}
