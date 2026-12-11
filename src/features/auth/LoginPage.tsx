import React, { useEffect } from 'react';
import { env } from '@/config/env';
import { DevSignInPanel } from './components/DevSignInPanel';
import { GoogleSignInButton } from './components/GoogleSignInButton';

export const LoginPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Sign in · Bridgelabz LabOne';
  }, []);

  return (
    <div className="login">
      <section className="login-side">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            BL
          </span>
          <span>Bridgelabz LabOne</span>
        </div>
        <h1>From the Director&apos;s desk to every mentor&apos;s day.</h1>
        <p>
          People, projects and tasks for every engineer, across every location and CoE lab.
        </p>
        <ul>
          <li>A dedicated view for leadership, CoE labs and delivery teams</li>
          <li>Assign work across labs by skill and capacity, not just down a reporting line</li>
          <li>Track timesheets, approvals and audit history in one place</li>
        </ul>
      </section>

      <section className="login-main">
        <div>
          <h2>Sign in</h2>
          <p className="sub" style={{ marginTop: 4 }}>
            Use your @bridgelabz.com Google account.
          </p>
        </div>

        <GoogleSignInButton />

        {env.devSignInEnabled && <DevSignInPanel />}
      </section>
    </div>
  );
};