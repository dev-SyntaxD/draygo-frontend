import { toast } from 'sonner';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface ToastOptions {
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

const getCSSVariable = (varName: string): string => {
  if (typeof window === 'undefined') return '';
  const value = getComputedStyle(document.documentElement)
    .getPropertyValue(varName)
    .trim();
  return value;
};

const getToastConfig = (type: ToastType) => {
  const baseConfig = {
    duration: 4000,
  };

  const bgColor = getCSSVariable('--toast-' + type + '-bg');
  const textColor = getCSSVariable('--toast-' + type + '-text');

  const styleConfig = {
    success: {
      style: {
        backgroundColor: bgColor || '#dcfce7',
        border: `1px solid ${getCSSVariable('--success') || '#22c55e'}`,
        color: textColor || '#166534',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 16px',
        borderRadius: '8px',
      },
    },
    error: {
      style: {
        backgroundColor: bgColor || '#fee2e2',
        border: `1px solid ${getCSSVariable('--danger') || '#ef4444'}`,
        color: textColor || '#7f1d1d',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 16px',
        borderRadius: '8px',
      },
    },
    warning: {
      style: {
        backgroundColor: bgColor || '#fef3c7',
        border: `1px solid ${getCSSVariable('--warning') || '#f59e0b'}`,
        color: textColor || '#92400e',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 16px',
        borderRadius: '8px',
      },
    },
    info: {
      style: {
        backgroundColor: bgColor || '#dbeafe',
        border: `1px solid ${getCSSVariable('--info') || '#3b82f6'}`,
        color: textColor || '#1e3a8a',
        fontSize: '14px',
        fontWeight: '500',
        padding: '12px 16px',
        borderRadius: '8px',
      },
    },
  };

  return { ...baseConfig, ...styleConfig[type] };
};

export const showToast = {
  success: (message: string, options?: ToastOptions) => {
    const config = getToastConfig('success');
    toast.success(message, { ...config, ...options });
  },

  error: (message: string, options?: ToastOptions) => {
    const config = getToastConfig('error');
    toast.error(message, { ...config, ...options });
  },

  info: (message: string, options?: ToastOptions) => {
    const config = getToastConfig('info');
    toast.info(message, { ...config, ...options });
  },

  warning: (message: string, options?: ToastOptions) => {
    const config = getToastConfig('warning');
    toast.warning(message, { ...config, ...options });
  },

  // Handle API error responses
  apiError: (error: unknown, options?: ToastOptions) => {
    let message = 'An error occurred';

    if (typeof error === 'object' && error !== null) {
      const err = error as Record<string, unknown>;

      if (typeof err.message === 'string') {
        message = err.message;
      } else if (typeof err.error === 'string') {
        message = err.error;
      }
    } else if (typeof error === 'string') {
      message = error;
    }

    showToast.error(message, options);
  },

  // Handle API success responses
  apiSuccess: (message: string = 'Success!', options?: ToastOptions) => {
    showToast.success(message, options);
  },
};
