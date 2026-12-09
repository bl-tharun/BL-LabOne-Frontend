import React from 'react';
import { AuthProvider } from '@/context/AuthProvider';
import { ThemeProvider } from '@/context/ThemeProvider';
import { GoogleAuthProvider } from '@/features/auth/providers/GoogleAuthProvider';
import { AppRouter } from '@/routes/AppRouter';

export const App: React.FC = () => (
  <ThemeProvider>
    <AuthProvider>
      <GoogleAuthProvider>
        <AppRouter />
      </GoogleAuthProvider>
    </AuthProvider>
  </ThemeProvider>
);

export default App;