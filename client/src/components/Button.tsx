import React from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  ViewStyle,
  TextStyle,
  GestureResponderEvent,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, borderRadius, typography, shadows, useAppPalette } from '../theme';

export interface ButtonProps {
  onPress: (event: GestureResponderEvent) => void;
  title: string;
  variant?: 'primary' | 'secondary' | 'tertiary';
  size?: 'sm' | 'md' | 'lg';
  icon?: string;
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: ViewStyle;
}

export const Button: React.FC<ButtonProps> = ({
  onPress,
  title,
  variant = 'primary',
  size = 'md',
  icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
}) => {
  const palette = useAppPalette();
  const styles = getButtonStyles(variant, size, fullWidth, palette.isDark);
  
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.container,
        pressed && !disabled && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}
    >
      <View style={styles.content}>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={styles.iconColor}
            style={{ marginRight: spacing.sm }}
          />
        ) : icon && iconPosition === 'left' && (
          <Ionicons
            name={icon as any}
            size={styles.iconSize}
            color={styles.iconColor}
            style={{ marginRight: spacing.sm }}
          />
        )}
        <Text style={styles.text}>{loading ? 'Loading...' : title}</Text>
        {icon && iconPosition === 'right' && (
          <Ionicons
            name={icon as any}
            size={styles.iconSize}
            color={styles.iconColor}
            style={{ marginLeft: spacing.sm }}
          />
        )}
      </View>
    </Pressable>
  );
};

function getButtonStyles(variant: string, size: string, fullWidth: boolean, isDark: boolean) {
  const baseSize = size === 'sm' ? 12 : size === 'lg' ? 16 : 14;
  const basePadding = size === 'sm' ? spacing.md : size === 'lg' ? spacing.lg : spacing.md;

  const variants = {
    primary: {
      container: {
        backgroundColor: colors.red,
        borderRadius: borderRadius.xl,
        paddingVertical: basePadding,
        paddingHorizontal: spacing.lg,
        ...shadows.md,
      },
      text: {
        color: 'white',
        fontWeight: typography.weight.bold as any,
        fontSize: baseSize,
      },
      pressed: {
        opacity: 0.9,
      },
      disabled: {
        opacity: 0.5,
      },
      iconColor: 'white',
      iconSize: size === 'sm' ? 14 : size === 'lg' ? 20 : 16,
    },
    secondary: {
      container: {
        backgroundColor: isDark ? '#242C38' : colors.pillBg,
        borderRadius: borderRadius.lg,
        paddingVertical: basePadding,
        paddingHorizontal: spacing.lg,
      },
      text: {
        color: isDark ? '#F3F5F7' : colors.textPrimary,
        fontWeight: typography.weight.semibold as any,
        fontSize: baseSize,
      },
      pressed: {
        opacity: 0.7,
      },
      disabled: {
        opacity: 0.4,
      },
      iconColor: isDark ? '#F3F5F7' : colors.textPrimary,
      iconSize: size === 'sm' ? 14 : size === 'lg' ? 20 : 16,
    },
    tertiary: {
      container: {
        backgroundColor: 'transparent',
        borderRadius: borderRadius.lg,
        paddingVertical: basePadding,
        paddingHorizontal: spacing.md,
      },
      text: {
        color: colors.textMuted,
        fontWeight: typography.weight.medium as any,
        fontSize: baseSize,
      },
      pressed: {
        opacity: 0.6,
      },
      disabled: {
        opacity: 0.3,
      },
      iconColor: colors.textMuted,
      iconSize: size === 'sm' ? 14 : size === 'lg' ? 20 : 16,
    },
  };

  const variantStyle = variants[variant as keyof typeof variants] || variants.primary;

  return {
    container: [variantStyle.container, fullWidth && { width: '100%' }] as ViewStyle,
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    } as ViewStyle,
    text: variantStyle.text as TextStyle,
    pressed: variantStyle.pressed as ViewStyle,
    disabled: variantStyle.disabled as ViewStyle,
    iconColor: variantStyle.iconColor,
    iconSize: variantStyle.iconSize,
  };
}
