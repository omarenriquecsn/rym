import type { JwtClaims } from '../types';

/**
 * Decodifica la carga útil del JWT sin verificar firma (solo UI / arranque).
 *
 * @param token - Cadena JWT estándar con tres segmentos.
 * @returns Claims tipados o `null` si el formato es inválido.
 */
export function decodeJwtPayload(token: string): JwtClaims | null {
  const segments = token.split('.');
  if (segments.length < 2) {
    return null;
  }
  try {
    const payloadSegment = segments[1];
    const normalized = payloadSegment.replace(/-/g, '+').replace(/_/g, '/');
    const padded = normalized.padEnd(
      normalized.length + ((4 - (normalized.length % 4)) % 4),
      '=',
    );
    const json = atob(padded);
    const parsed: unknown = JSON.parse(json);
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    const record = parsed as Record<string, unknown>;
    const sub =
      typeof record.sub === 'string'
        ? record.sub
        : typeof record.userId === 'string'
          ? record.userId
          : undefined;
    if (!sub) {
      return null;
    }
    return {
      sub,
      exp: typeof record.exp === 'number' ? record.exp : undefined,
      iat: typeof record.iat === 'number' ? record.iat : undefined,
      email: typeof record.email === 'string' ? record.email : undefined,
      name:
        typeof record.name === 'string'
          ? record.name
          : typeof record.fullName === 'string'
            ? record.fullName
            : undefined,
      role: typeof record.role === 'string' ? record.role : undefined,
    };
  } catch {
    return null;
  }
}

/**
 * @param expSeconds - Claim `exp` en segundos desde epoch UNIX.
 */
export function isJwtExpired(expSeconds: number | undefined): boolean {
  if (expSeconds === undefined) {
    return false;
  }
  const now = Math.floor(Date.now() / 1000);
  return expSeconds <= now;
}
