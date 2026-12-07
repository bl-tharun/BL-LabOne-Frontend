import React from 'react';
import { AuthProvider } from '@/context/AuthContext';
import { GoogleAuthProvider } from '@/features/auth/providers/GoogleAuthProvider';
import { AppRouter } from '@/routes/AppRouter';

export const App: React.FC = () => (
  <AuthProvider>
    <GoogleAuthProvider>
      <AppRouter />
    </GoogleAuthProvider>
  </AuthProvider>
);

export default App;