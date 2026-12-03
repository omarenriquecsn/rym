import React, {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { isApiBaseUrlConfigured } from '../../../lib/apiBaseUrl';
import { decodeJwtPayload, isJwtExpired } from '../../../lib/jwt';
import { ACCESS_TOKEN_STORAGE_KEY } from '../../../lib/token-storage';
import type { LoginCredentials, User, UserRole } from '../../../types';
import { fetchCurrentUser, loginRequest } from '../services/authApi';

/**
 * Props del proveedor de autenticación.
 */
export interface AuthProviderProps {
  /** Contenido de la aplicación envuelto por el contexto. */
  children: React.ReactNode;
}

export interface AuthContextValue {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function parseUserRole(value: string | undefined): UserRole {
  if (value === 'admin' || value === 'seller' || value === 'warehouse') {
    return value;
  }
  return 'seller';
}

function userFromClaimsFallback(claims: {
  sub: string;
  email?: string;
  name?: string;
  role?: string;
}): User {
  return {
    id: claims.sub,
    email: claims.email ?? 'operador@taller.local',
    fullName: claims.name ?? 'Operador',
    role: parseUserRole(claims.role),
    createdAt: new Date().toISOString(),
  };
}

/**
 * Provee estado de sesión, login y logout a toda la app.
 */
export function AuthProvider(props: AuthProviderProps): React.ReactElement {
  const { children } = props;
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState(true);

  const logout = useCallback(() => {
    localStorage.removeItem(ACCESS_TOKEN_STORAGE_KEY);
    setUser(null);
    setToken(null);
  }, []);

  const bootstrap = useCallback(async () => {
    const stored = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
    if (!stored) {
      setIsBootstrapping(false);
      return;
    }
    const claims = decodeJwtPayload(stored);
    if (claims?.exp !== undefined && isJwtExpired(claims.exp)) {
      logout();
      setIsBootstrapping(false);
      return;
    }
    setToken(stored);
    if (isApiBaseUrlConfigured()) {
      try {
        const me = await fetchCurrentUser();
        setUser(me);
      } catch {
        const stillPresent = localStorage.getItem(ACCESS_TOKEN_STORAGE_KEY);
        const fallback =
          claims && stillPresent ? userFromClaimsFallback(claims) : null;
        if (fallback) {
          setUser(fallback);
        } else {
          logout();
        }
      }
    } else {
      logout();
    }
    setIsBootstrapping(false);
  }, [logout]);

  useEffect(() => {
    void bootstrap();
  }, [bootstrap]);

  useEffect(() => {
    const handler = (): void => {
      logout();
    };
    window.addEventListener('inventario_rym:auth:unauthorized', handler);
    return () => {
      window.removeEventListener('inventario_rym:auth:unauthorized', handler);
    };
  }, [logout]);

  const login = useCallback(async (credentials: LoginCredentials) => {
    if (!isApiBaseUrlConfigured()) {
      throw new Error('Configura VITE_API_BASE_URL para iniciar sesión.');
    }
    const response = await loginRequest(credentials);
    localStorage.setItem(ACCESS_TOKEN_STORAGE_KEY, response.tokens.accessToken);
    setToken(response.tokens.accessToken);
    setUser(response.user);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      token,
      isAuthenticated: Boolean(token && user),
      isBootstrapping,
      login,
      logout,
    }),
    [user, token, isBootstrapping, login],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

/**
 * Acceso tipado al contexto de autenticación.
 */
export function useAuthContext(): AuthContextValue {
  const ctx = React.useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuthContext debe usarse dentro de AuthProvider');
  }
  return ctx;
}
