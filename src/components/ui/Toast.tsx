/**
 * NeerVahak - Toast Notification System
 * Inspired by shadcn-ui + Framer Motion
 */

import { useCallback, useState, type ReactNode } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, CheckCircle, AlertCircle, Info, AlertTriangle } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info' | 'default';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  duration?: number;
}

interface ToastProps extends Toast {
  onClose: (id: string) => void;
}

const TOAST_LIMIT = 5;
const TOAST_REMOVE_DELAY = 300;

const toastIcons = {
  success: CheckCircle,
  error: AlertCircle,
  warning: AlertTriangle,
  info: Info,
  default: Info,
};

const toastColors = {
  success: 'bg-emerald-500',
  error: 'bg-red-500',
  warning: 'bg-amber-500',
  info: 'bg-sky-500',
  default: 'bg-slate-500',
};

const toastBorders = {
  success: 'border-emerald-500/30',
  error: 'border-red-500/30',
  warning: 'border-amber-500/30',
  info: 'border-sky-500/30',
  default: 'border-slate-500/30',
};

export function ToastProvider({ children }: { children: ReactNode }): ReactNode {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const toast = useCallback(({ type = 'default', ...props }: Omit<Toast, 'id'>) => {
    const id = Math.random().toString(36).substring(2, 9);
    const newToast: Toast = { id, type, ...props };

    setToasts((prev) => [...prev.slice(-TOAST_LIMIT + 1), newToast]);

    if (props.duration !== 0) {
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, props.duration ?? 5000);
    }

    return id;
  }, []);

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  return (
    <>
      {children}
      <Toasts toasts={toasts} onDismiss={dismiss} />
    </>
  );
}

function Toasts({ toasts, onDismiss }: { toasts: Toast[]; onDismiss: (id: string) => void }): ReactNode {
  return (
    <AnimatePresence>
      <div className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 w-full max-w-sm pointer-events-none">
        {toasts.map((toast) => (
          <Toast key={toast.id} {...toast} onClose={onDismiss} />
        ))}
      </div>
    </AnimatePresence>
  );
}

function Toast({ id, type, title, description, action, onClose }: ToastProps): ReactNode {
  const Icon = toastIcons[type] || Info;

  return (
    <motion.div
      className={`pointer-events-auto flex items-start gap-3 p-4 rounded-xl border ${
        toastColors[type]
      } bg-white/95 dark:bg-slate-900/95 ${toastBorders[type]} shadow-xl backdrop-blur-sm`}
      initial={{ opacity: 0, x: 100, y: 50 }}
      animate={{ opacity: 1, x: 0, y: 0 }}
      exit={{ opacity: 0, x: 100, y: 50 }}
      transition={{ type: 'spring', stiffness: 300, damping: 30 }}
    >
      <div className={`w-8 h-8 rounded-full flex items-center justify-center ${toastColors[type]}`}>
        <Icon className="w-5 h-5 text-white" />
      </div>

      <div className="flex-1 min-w-0">
        <p className="font-semibold text-slate-900 dark:text-white">{title}</p>
        {description && (
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">{description}</p>
        )}
      </div>

      <div className="flex items-center gap-2">
        {action && (
          <motion.button
            onClick={() => {
              action.onClick();
              onClose(id);
            }}
            className="px-3 py-1 text-xs font-medium text-white/90 hover:text-white bg-white/20 rounded-lg transition-colors"
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
          >
            {action.label}
          </motion.button>
        )}

        <motion.button
          onClick={() => onClose(id)}
          className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg transition-colors"
          whileHover={{ scale: 1.1 }}
          whileTap={{ scale: 0.9 }}
        >
          <X className="w-4 h-4" />
        </motion.button>
      </div>
    </motion.div>
  );
}

// Hook for using toasts
export function useToast() {
  // This would be used with a context provider
  // For now, return a simple function
  return {
    toast: ({ type = 'default', ...props }: Omit<Toast, 'id'>) => {
      console.log('Toast:', type, props);
    },
  };
}

export function useToasts() {
  // To be used with ToastProvider context
  return { toasts: [], dismiss: () => {} };
}