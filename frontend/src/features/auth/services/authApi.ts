import { http } from '../../../lib/http';
import type { AuthLoginResponse, LoginCredentials, User } from '../../../types';

interface ApiEnvelope<T> {
  success: boolean;
  data: T;
}

const AUTH_ME_PATH =
  typeof import.meta.env.VITE_AUTH_ME_PATH === 'string' &&
  import.meta.env.VITE_AUTH_ME_PATH.length > 0
    ? import.meta.env.VITE_AUTH_ME_PATH
    : '/auth/me';

/**
 * Solicita al backend la sesión actual usando el JWT en cabecera.
 */
export async function fetchCurrentUser(): Promise<User> {
  const { data } = await http.get<ApiEnvelope<User>>(AUTH_ME_PATH);
  return data.data;
}

/**
 * Autentica credenciales contra el API y devuelve usuario + tokens.
 */
export async function loginRequest(
  credentials: LoginCredentials,
): Promise<AuthLoginResponse> {
  const { data } = await http.post<ApiEnvelope<AuthLoginResponse>>('/auth/login', {
    email: credentials.email.trim(),
    password: credentials.password,
  });
  return data.data;
}

export interface ForgotPasswordResult {
  message: string;
  delivery: 'screen' | 'email';
  resetCode?: string;
  resetUrl?: string;
  expiresInMinutes: number;
}

export async function requestPasswordReset(identifier: string): Promise<ForgotPasswordResult> {
  const trimmed = identifier.trim();
  const body = trimmed.includes('@')
    ? { email: trimmed }
    : { username: trimmed };
  const { data } = await http.post<ApiEnvelope<ForgotPasswordResult>>(
    '/auth/forgot-password',
    body,
  );
  return data.data;
}

export async function resetPasswordWithCredential(body: {
  token?: string;
  code?: string;
  password: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  const { data } = await http.post<ApiEnvelope<{ message: string }>>(
    '/auth/reset-password',
    body,
  );
  return data.data;
}

export async function changePassword(body: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ message: string }> {
  const { data } = await http.post<ApiEnvelope<{ message: string }>>(
    '/auth/change-password',
    body,
  );
  return data.data;
}
