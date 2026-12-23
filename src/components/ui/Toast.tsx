import { useEffect } from 'react';
import type { ToastItem } from '../../types';
import { Icon } from './Icon';

interface ToastViewportProps {
  toasts: ToastItem[];
  onDismiss: (id: number) => void;
}

function ToastRow({ toast, onDismiss }: { toast: ToastItem; onDismiss: (id: number) => void }) {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 3200);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  const icon = toast.kind === 'success' ? 'check' : toast.kind === 'error' ? 'alert' : 'info';
  return (
    <div className={`toast toast-${toast.kind}`} role="status">
      <span className="toast-icon"><Icon name={icon} size={16} /></span>
      <span className="toast-text">{toast.message}</span>
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>
        <Icon name="x" size={14} />
      </button>
    </div>
  );
}

export function ToastViewport({ toasts, onDismiss }: ToastViewportProps) {
  if (!toasts.length) return null;
  return (
    <div className="toast-viewport" aria-live="polite">
      {toasts.map((toast) => (
        <ToastRow key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
