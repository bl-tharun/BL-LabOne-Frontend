import React from 'react';
import { AuthProvider } from '@/context/AuthProvider';
import { ThemeProvider } from '@/context/ThemeProvider';
import { ToastProvider } from '@/context/ToastProvider';
import { GoogleAuthProvider } from '@/features/auth/providers/GoogleAuthProvider';
import { AppRouter } from '@/routes/AppRouter';

export const App: React.FC = () => (
  <ThemeProvider>
    <ToastProvider>
      <AuthProvider>
        <GoogleAuthProvider>
          <AppRouter />
        </GoogleAuthProvider>
      </AuthProvider>
    </ToastProvider>
  </ThemeProvider>
);

export default App;