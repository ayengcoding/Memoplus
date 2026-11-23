import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { VaultProvider } from '@/contexts/VaultContext';
import { ProtectedRoute } from '@/components/auth/ProtectedRoute';
import { AppLayout } from '@/components/layout/AppLayout';
import { LandingPage } from '@/pages/Landing/LandingPage';
import { LoginPage } from '@/pages/Auth/LoginPage';
import { RegisterPage } from '@/pages/Auth/RegisterPage';
import { ForgotPasswordPage } from '@/pages/Auth/ForgotPasswordPage';
import { VerifyEmailPage } from '@/pages/Auth/VerifyEmailPage';
import { DashboardPage } from '@/pages/Dashboard/DashboardPage';
import { VaultPage } from '@/pages/Vault/VaultPage';
import { NotesPage } from '@/pages/Notes/NotesPage';
import { DocumentsPage } from '@/pages/Documents/DocumentsPage';
import { FavoritesPage } from '@/pages/Favorites/FavoritesPage';
import { CategoriesPage } from '@/pages/Categories/CategoriesPage';
import { GeneratorPage } from '@/pages/Generator/GeneratorPage';
import { SecurityPage } from '@/pages/Security/SecurityPage';
import { TrashPage } from '@/pages/Trash/TrashPage';
import { SettingsPage } from '@/pages/Settings/SettingsPage';
import { IdsPage } from '@/pages/Ids/IdsPage';

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <VaultProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/verify-email" element={<VerifyEmailPage />} />

              <Route
                element={
                  <ProtectedRoute>
                    <AppLayout />
                  </ProtectedRoute>
                }
              >
                <Route path="/dashboard" element={<DashboardPage />} />
                <Route path="/vault" element={<VaultPage />} />
                <Route path="/ids" element={<IdsPage />} />
                <Route path="/notes" element={<NotesPage />} />
                <Route path="/documents" element={<DocumentsPage />} />
                <Route path="/favorites" element={<FavoritesPage />} />
                <Route path="/categories" element={<CategoriesPage />} />
                <Route path="/generator" element={<GeneratorPage />} />
                <Route path="/security" element={<SecurityPage />} />
                <Route path="/trash" element={<TrashPage />} />
                <Route path="/settings" element={<SettingsPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </VaultProvider>
      </AuthProvider>
    </ThemeProvider>
  );
};

export default App;

