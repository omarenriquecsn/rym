import { useAuthContext, type AuthContextValue } from '../context/AuthContext';

/**
 * Hook de conveniencia para leer sesión, iniciar o cerrar sesión.
 */
export function useAuth(): AuthContextValue {
  return useAuthContext();
}
