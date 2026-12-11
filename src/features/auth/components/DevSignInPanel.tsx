import React, { useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router';
import { env } from '@/config/env';
import { useAuth } from '@/context/auth';
import type { ApiError } from '@/types/auth';
import {
  getAccountInitials,
  isValidDevEmail,
  loadSavedTestAccounts,
  normalizeDevEmail,
  removeSavedTestAccount,
  saveTestAccount,
  type SavedTestAccount,
} from '../utils/devTestAccounts';
import { resolvePostLoginPath } from '../utils/postLoginRedirect';

export const DevSignInPanel: React.FC = () => {
  const { signInWithDevAccount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [accounts, setAccounts] = useState<SavedTestAccount[]>(() => loadSavedTestAccounts());
  const [email, setEmail] = useState('');
  const [secretInput, setSecretInput] = useState('');
  const [activeEmail, setActiveEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const secretRef = useRef<HTMLInputElement>(null);
  const hasEnvSecret = Boolean(env.devSignInSecretKey);
  const resolvedSecret = hasEnvSecret ? env.devSignInSecretKey : secretInput.trim();
  const isSubmitting = activeEmail !== null;

  const submitSignIn = async (targetEmail: string) => {
    const normalized = normalizeDevEmail(targetEmail);
    if (!isValidDevEmail(normalized)) {
      setError('Enter a valid @bl.test test account email.');
      return;
    }

    if (!resolvedSecret) {
      setEmail(normalized);
      setError('Enter the test sign-in secret to continue.');
      secretRef.current?.focus();
      return;
    }

    setError(null);
    setActiveEmail(normalized);
    try {
      const user = await signInWithDevAccount(normalized, resolvedSecret);
      setAccounts(saveTestAccount(normalized));
      navigate(resolvePostLoginPath(location, user), { replace: true });
    } catch (err) {
      const apiErr = err as ApiError;
      setError(apiErr?.message || 'Test sign-in failed. Please check the email and secret.');
    } finally {
      setActiveEmail(null);
    }
  };

  const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitSignIn(email);
  };

  const handleRemoveAccount = (targetEmail: string) => {
    setAccounts(removeSavedTestAccount(targetEmail));
  };

  return (
    <div className="dev-signin">
      <div className="divider">or sign in as a test user</div>

      <p className="note" style={{ margin: 0 }}>
        Staging only · <code>@bl.test</code> accounts.
        {hasEnvSecret
          ? ' Secret loaded from local env.'
          : ' Enter the staging secret below (never stored).'}
      </p>

      <div>
        <div className="grp" style={{ marginTop: 0 }}>
          Saved test accounts
        </div>
        <div className="acct-grid">
          {accounts.map((acct) => {
            const isLoadingThis = activeEmail === acct.email;
            return (
              <div key={acct.email} className="acct-wrap">
                <button
                  type="button"
                  className="acct"
                  disabled={isSubmitting}
                  aria-busy={isLoadingThis}
                  onClick={() => {
                    setEmail(acct.email);
                    void submitSignIn(acct.email);
                  }}
                >
                  <span className="avatar" aria-hidden="true">
                    {getAccountInitials(acct.label)}
                  </span>
                  <span>
                    <b>{isLoadingThis ? 'Signing in…' : acct.label}</b>
                    <small>{acct.subtitle}</small>
                  </span>
                </button>
                {!acct.builtIn && (
                  <button
                    type="button"
                    className="acct-rm"
                    disabled={isSubmitting}
                    aria-label={`Remove ${acct.email}`}
                    title={`Remove ${acct.email}`}
                    onClick={() => handleRemoveAccount(acct.email)}
                  >
                    ×
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <form className="dev-signin-form" onSubmit={handleFormSubmit} noValidate>
        <div className={hasEnvSecret ? 'dev-signin-row' : 'f2'}>
          <label className="f" style={{ marginBottom: 0 }}>
            <span>Test account email</span>
            <input
              type="email"
              name="devEmail"
              autoComplete="email"
              placeholder="name@bl.test"
              value={email}
              disabled={isSubmitting}
              onChange={(event) => setEmail(event.target.value)}
            />
          </label>

          {!hasEnvSecret && (
            <label className="f" style={{ marginBottom: 0 }}>
              <span>Test sign-in secret</span>
              <input
                ref={secretRef}
                type="password"
                name="devSecret"
                autoComplete="off"
                placeholder="X-Dev-Sign-In-Secret"
                value={secretInput}
                disabled={isSubmitting}
                onChange={(event) => setSecretInput(event.target.value)}
              />
            </label>
          )}
        </div>

        <div className="row">
          <button type="submit" className="btn primary" disabled={isSubmitting}>
            {isSubmitting ? (
              <>
                <span className="spinner" aria-hidden="true" />
                Signing in…
              </>
            ) : (
              'Sign in as test user'
            )}
          </button>
          {isSubmitting && (
            <span className="note">First request may take up to a minute while staging wakes.</span>
          )}
        </div>
      </form>

      {error && (
        <p className="err" role="alert" style={{ margin: 0 }}>
          {error}
        </p>
      )}
    </div>
  );
};
