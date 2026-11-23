import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { VaultUnlockGate } from './VaultUnlockGate';

export const ProtectedRoute: React.FC<{
  children: React.ReactNode;
  requireVaultUnlock?: boolean;
}> = ({ children, requireVaultUnlock = true }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-navy-950">
        <div className="flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
            Verifying session...
          </span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  const isPasswordProvider = user.providerData.some((p) => p.providerId === 'password');
  if (isPasswordProvider && !user.emailVerified) {
    return <Navigate to="/verify-email" replace />;
  }

  if (requireVaultUnlock) {
    return <VaultUnlockGate>{children}</VaultUnlockGate>;
  }

  return <>{children}</>;
};

