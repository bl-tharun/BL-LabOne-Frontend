import React from 'react';
import { Link } from 'react-router';

export interface NotFoundStateProps {
  title?: string;
  message?: string;
  backTo?: string;
  backLabel?: string;
  onBack?: () => void;
}

export const NotFoundState: React.FC<NotFoundStateProps> = ({
  title = 'Not found',
  message = "This page doesn't exist, or it's outside what your role can see. Use the menu to get back to your work.",
  backTo,
  backLabel = 'Go back',
  onBack,
}) => (
  <section className="panel" role="status" aria-live="polite">
    <h2>{title}</h2>
    <p className="sub">{message}</p>
    {backTo ? (
      <div className="row" style={{ marginTop: 16 }}>
        <Link to={backTo} className="btn">
          {backLabel}
        </Link>
      </div>
    ) : onBack ? (
      <div className="row" style={{ marginTop: 16 }}>
        <button type="button" className="btn" onClick={onBack}>
          {backLabel}
        </button>
      </div>
    ) : null}
  </section>
);
