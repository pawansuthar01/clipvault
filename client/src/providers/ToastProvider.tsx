/**
 * Toast Provider - Global toast/snackbar notifications
 */

import React, { createContext, useContext, useState, useCallback } from 'react';
import { View, Text, StyleSheet, Animated, Dimensions, ViewStyle } from 'react-native';
import { colors, spacing, typography, borderRadius, shadows } from '@/theme';

export type ToastType = 'success' | 'error' | 'info' | 'warning';
export type ToastPosition = 'top' | 'center' | 'bottom';

export interface Toast {
  id: string;
  message: string;
  type: ToastType;
  position?: ToastPosition;
  duration?: number;
  action?: {
    title: string;
    onPress: () => void;
  };
}

interface ToastContextType {
  show: (message: string, type: ToastType, duration?: number, position?: ToastPosition) => void;
  showSuccess: (message: string, duration?: number) => void;
  showError: (message: string, duration?: number) => void;
  showInfo: (message: string, duration?: number) => void;
  showWarning: (message: string, duration?: number) => void;
  hide: (id: string) => void;
  hideAll: () => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within ToastProvider');
  }
  return context;
};

interface ToastProviderProps {
  children: React.ReactNode;
}

export const ToastProvider: React.FC<ToastProviderProps> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const generateId = useCallback(() => `toast-${Date.now()}-${Math.random()}`, []);

  const show = useCallback(
    (message: string, type: ToastType, duration = 3000, position: ToastPosition = 'bottom') => {
      const id = generateId();
      const newToast: Toast = {
        id,
        message,
        type,
        position,
        duration,
      };

      setToasts((prev) => [...prev, newToast]);

      if (duration > 0) {
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, duration);
      }
    },
    [generateId]
  );

  const showSuccess = useCallback(
    (message: string, duration = 2000) => show(message, 'success', duration),
    [show]
  );

  const showError = useCallback(
    (message: string, duration = 3000) => show(message, 'error', duration),
    [show]
  );

  const showInfo = useCallback(
    (message: string, duration = 2500) => show(message, 'info', duration),
    [show]
  );

  const showWarning = useCallback(
    (message: string, duration = 3000) => show(message, 'warning', duration),
    [show]
  );

  const hide = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const hideAll = useCallback(() => {
    setToasts([]);
  }, []);

  const value: ToastContextType = {
    show,
    showSuccess,
    showError,
    showInfo,
    showWarning,
    hide,
    hideAll,
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={hide} />
    </ToastContext.Provider>
  );
};

interface ToastContainerProps {
  toasts: Toast[];
  onDismiss: (id: string) => void;
}

const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  const bottomToasts = toasts.filter((t) => t.position === 'bottom');
  const topToasts = toasts.filter((t) => t.position === 'top');
  const centerToasts = toasts.filter((t) => t.position === 'center');

  return (
    <>
      {/* Bottom Toasts */}
      <View style={styles.bottomContainer}>
        {bottomToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </View>

      {/* Top Toasts */}
      <View style={styles.topContainer}>
        {topToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </View>

      {/* Center Toasts */}
      <View style={styles.centerContainer}>
        {centerToasts.map((toast) => (
          <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
        ))}
      </View>
    </>
  );
};

interface ToastItemProps {
  toast: Toast;
  onDismiss: (id: string) => void;
}

const ToastItem: React.FC<ToastItemProps> = ({ toast, onDismiss }) => {
  const typeConfig: {
    [key in ToastType]: { icon: string; backgroundColor: string; textColor: string };
  } = {
    success: {
      icon: 'checkmark-circle',
      backgroundColor: colors.green,
      textColor: 'white',
    },
    error: {
      icon: 'alert-circle',
      backgroundColor: colors.red,
      textColor: 'white',
    },
    info: {
      icon: 'information-circle',
      backgroundColor: colors.accent,
      textColor: 'white',
    },
    warning: {
      icon: 'warning',
      backgroundColor: colors.orange,
      textColor: 'white',
    },
  };

  const config = typeConfig[toast.type];

  return (
    <Animated.View
      style={[
        styles.toast,
        {
          backgroundColor: config.backgroundColor,
        },
      ]}
    >
      <View style={styles.toastContent}>
        <Text style={[styles.toastMessage, { color: config.textColor }]}>
          {toast.message}
        </Text>
      </View>
      {toast.action && (
        <Text
          style={[styles.toastAction, { color: config.textColor }]}
          onPress={toast.action.onPress}
        >
          {toast.action.title}
        </Text>
      )}
    </Animated.View>
  );
};

const styles = StyleSheet.create({
  bottomContainer: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    gap: spacing.md,
    pointerEvents: 'box-none',
    zIndex: 1000,
  },
  topContainer: {
    position: 'absolute',
    top: spacing.lg,
    left: spacing.md,
    right: spacing.md,
    gap: spacing.md,
    pointerEvents: 'box-none',
    zIndex: 1000,
  },
  centerContainer: {
    position: 'absolute',
    top: '50%',
    left: spacing.md,
    right: spacing.md,
    alignItems: 'center',
    gap: spacing.md,
    pointerEvents: 'box-none',
    zIndex: 1000,
    transform: [{ translateY: -50 }],
  },
  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderRadius: borderRadius.lg,
    minHeight: 48,
    ...shadows.lg,
  },
  toastContent: {
    flex: 1,
    marginRight: spacing.md,
  },
  toastMessage: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.medium as any,
    lineHeight: 20,
  },
  toastAction: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
});
