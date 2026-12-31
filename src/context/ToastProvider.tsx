import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ToastContext, type ToastVariant } from './toast';

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toast, setToast] = useState<{ message: string; variant: ToastVariant } | null>(null);
  const timerRef = useRef<number | null>(null);

  const showToast = useCallback((nextMessage: string, variant: ToastVariant = 'default') => {
    setToast({ message: nextMessage, variant });
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setToast(null);
      timerRef.current = null;
    }, 3600);
  }, []);

  useEffect(
    () => () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    },
    []
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="toasts" role="status" aria-live="polite">
        {toast && (
          <div className={`toast${toast.variant === 'error' ? ' err' : ''}`}>{toast.message}</div>
        )}
      </div>
    </ToastContext.Provider>
  );
};
