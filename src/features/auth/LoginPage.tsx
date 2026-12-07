import React, { useEffect } from 'react';
import { GoogleSignInButton } from './components/GoogleSignInButton';

export const LoginPage: React.FC = () => {
  useEffect(() => {
    document.title = 'Sign in · Bridgelabz LabzOne';
  }, []);

  return (
    <div className="login">
      <section className="login-side">
        <div className="brand">
          <span className="logo" aria-hidden="true">
            BL
          </span>
          <span>Bridgelabz LabzOne</span>
        </div>
        <h1>From the Director&apos;s desk to every mentor&apos;s day.</h1>
        <p>
          Classes, projects and responsibilities for every engineer, across every location and CoE
          lab.
        </p>
        <ul>
          <li>A dedicated view for the Director, COO, CTO and each lab</li>
          <li>Assign work across labs by skill and free hours, not just down a reporting line</li>
          <li>Daily logs and work summaries written for you</li>
        </ul>
      </section>

      <section className="login-main">
        <div>
          <h2>Sign in</h2>
          <p className="sub" style={{ marginTop: 4 }}>
            Use your @company.com Google account.
          </p>
        </div>

        <GoogleSignInButton />
      </section>
    </div>
  );
};