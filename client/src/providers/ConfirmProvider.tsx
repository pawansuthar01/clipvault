import React, { createContext, useCallback, useContext, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';

type ConfirmOptions = {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  destructive?: boolean;
  onConfirm?: () => void | Promise<void>;
};

type ConfirmContextValue = {
  showConfirm: (options: ConfirmOptions) => void;
};

const ConfirmContext = createContext<ConfirmContextValue | undefined>(undefined);

export const useConfirm = () => {
  const context = useContext(ConfirmContext);
  if (!context) {
    throw new Error('useConfirm must be used within ConfirmProvider');
  }
  return context;
};

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const palette = useAppPalette();
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const showConfirm = useCallback((nextOptions: ConfirmOptions) => {
    setOptions(nextOptions);
  }, []);

  const close = useCallback(() => {
    if (!isSubmitting) {
      setOptions(null);
    }
  }, [isSubmitting]);

  const handleConfirm = useCallback(async () => {
    if (!options) return;

    try {
      setIsSubmitting(true);
      await options.onConfirm?.();
      setOptions(null);
    } finally {
      setIsSubmitting(false);
    }
  }, [options]);

  return (
    <ConfirmContext.Provider value={{ showConfirm }}>
      {children}
      <Modal transparent visible={!!options} animationType="fade" onRequestClose={close}>
        <View style={styles.backdrop}>
          <View
            style={[
              styles.dialog,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
              shadows.lg,
            ]}
          >
            <View style={[styles.iconWrap, { backgroundColor: palette.pill }]}>
              <Ionicons
                name={options?.destructive ? 'warning-outline' : 'information-circle-outline'}
                size={24}
                color={options?.destructive ? colors.red : colors.accent}
              />
            </View>
            <Text style={[styles.title, { color: palette.text }]}>{options?.title}</Text>
            <Text style={[styles.message, { color: palette.muted }]}>{options?.message}</Text>

            <View style={styles.actions}>
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  styles.cancelButton,
                  { backgroundColor: palette.pill },
                  pressed && styles.pressed,
                ]}
                disabled={isSubmitting}
                onPress={close}
              >
                <Text style={[styles.cancelText, { color: palette.text }]}>
                  {options?.cancelText || 'Cancel'}
                </Text>
              </Pressable>
              <Pressable
                style={({ pressed }) => [
                  styles.button,
                  {
                    backgroundColor: options?.destructive ? colors.red : colors.accent,
                    opacity: isSubmitting ? 0.7 : 1,
                  },
                  pressed && styles.pressed,
                ]}
                disabled={isSubmitting}
                onPress={handleConfirm}
              >
                <Text style={styles.confirmText}>
                  {isSubmitting ? 'Working...' : options?.confirmText || 'OK'}
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </ConfirmContext.Provider>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    backgroundColor: 'rgba(0,0,0,0.48)',
  },
  dialog: {
    width: '100%',
    maxWidth: 360,
    borderRadius: borderRadius.xl,
    borderWidth: 1,
    padding: spacing.lg,
    alignItems: 'center',
  },
  iconWrap: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.size.lg,
    fontWeight: typography.weight.bold as any,
    textAlign: 'center',
    marginBottom: spacing.sm,
  },
  message: {
    fontSize: typography.size.sm,
    lineHeight: 20,
    textAlign: 'center',
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.lg,
  },
  button: {
    flex: 1,
    minHeight: 44,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: 'transparent',
  },
  cancelText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  confirmText: {
    color: 'white',
    fontSize: typography.size.sm,
    fontWeight: typography.weight.bold as any,
  },
  pressed: {
    opacity: 0.75,
  },
});
