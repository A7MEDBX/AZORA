import React, { createContext, useCallback, useContext, useState } from 'react';
import { Bell, X } from 'lucide-react';

interface ToastItem {
  id: number;
  type: 'success' | 'error' | 'info';
  message: string;
  onClick?: () => void;
}

interface ToastContextValue {
  showSuccess: (message: string) => void;
  showError: (message: string) => void;
  showNotification: (message: string, onClick?: () => void) => void;
}

const ToastContext = createContext<ToastContextValue | undefined>(undefined);

let nextToastId = 1;

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback(
    (type: 'success' | 'error' | 'info', message: string, onClick?: () => void) => {
      const id = nextToastId++;
      setToasts((prev) => [...prev, { id, type, message, onClick }]);
      window.setTimeout(() => dismiss(id), type === 'info' ? 6500 : 4500);
    },
    [dismiss]
  );

  const showSuccess = useCallback((message: string) => push('success', message), [push]);
  const showError = useCallback((message: string) => push('error', message), [push]);
  const showNotification = useCallback(
    (message: string, onClick?: () => void) => push('info', message, onClick),
    [push]
  );

  return (
    <ToastContext.Provider value={{ showSuccess, showError, showNotification }}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast toast-${toast.type}${toast.onClick ? ' toast-clickable' : ''}`}
            onClick={() => {
              if (toast.onClick) {
                toast.onClick();
                dismiss(toast.id);
              }
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
              {toast.type === 'info' && <Bell size={15} style={{ color: 'var(--gold)', flexShrink: 0 }} />}
              <span>{toast.message}</span>
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                dismiss(toast.id);
              }}
              style={{
                background: 'transparent',
                border: 'none',
                color: 'inherit',
                cursor: 'pointer',
                display: 'inline-flex',
              }}
              aria-label="Dismiss notification"
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return ctx;
}
