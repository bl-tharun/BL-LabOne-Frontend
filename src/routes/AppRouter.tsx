import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { LoginPage } from '@/features/auth/LoginPage';
import { Button } from '@/components/ui/Button';

export const AppRouter: React.FC = () => {
  const { currentUser, logout } = useAuth();

  return (
    <BrowserRouter>
      <Routes>
        {!currentUser ? (
          <Route path="*" element={<LoginPage />} />
        ) : (
          <>
            <Route
              path="/"
              element={
                <div style={{ padding: 32 }}>
                  <h1>Welcome, {currentUser.name}</h1>
                  <p className="sub">{currentUser.email}</p>
                  <Button onClick={logout} style={{ marginTop: 16 }}>
                    Sign out
                  </Button>
                </div>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </>
        )}
      </Routes>
    </BrowserRouter>
  );
};