import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from '../components/layout/AppLayout';
import { CatalogPage } from '../features/catalog';
import { ClientsPage } from '../features/clients';
import { SuppliersPage } from '../features/suppliers';
import { DashboardPage } from '../features/dashboard';
import {
  AccountPage,
  ForgotPasswordPage,
  LoginPage,
  ProtectedRoute,
  ResetPasswordPage,
  useAuth,
} from '../features/auth';
import { InventoryPage } from '../features/inventory';
import { PurchasesPage } from '../features/purchases';
import { SalesPage } from '../features/sales';

/**
 * Redirige la raíz según el estado de autenticación actual.
 */
function RootRedirect(): React.ReactElement {
  const { isAuthenticated, isBootstrapping } = useAuth();
  if (isBootstrapping) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-950 text-sm text-slate-300">
        Cargando aplicación…
      </div>
    );
  }
  return <Navigate to={isAuthenticated ? '/dashboard' : '/catalog'} replace />;
}

/**
 * Mapa de rutas públicas y privadas del sistema.
 */
export function AppRoutes(): React.ReactElement {
  return (
    <Routes>
      <Route path="/" element={<RootRedirect />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/reset-password" element={<ResetPasswordPage />} />
      <Route path="/catalog" element={<CatalogPage />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/purchases" element={<PurchasesPage />} />
          <Route path="/sales" element={<SalesPage />} />
          <Route path="/clients" element={<ClientsPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
          <Route path="/account" element={<AccountPage />} />
        </Route>
      </Route>
      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
