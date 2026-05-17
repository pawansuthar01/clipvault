import React from 'react';
import {
  Pressable,
  Text,
  StyleSheet,
  ViewStyle,
  TextStyle,
} from 'react-native';
import { colors, spacing, borderRadius, typography, useAppPalette } from '../theme';

interface ChipProps {
  label: string;
  isActive?: boolean;
  onPress: () => void;
  variant?: 'default' | 'small';
  style?: ViewStyle;
}

export const Chip: React.FC<ChipProps> = ({
  label,
  isActive = false,
  onPress,
  variant = 'default',
  style,
}) => {
  const isSmallChip = variant === 'small';
  const palette = useAppPalette();
  
  const baseStyle: ViewStyle = {
    paddingHorizontal: isSmallChip ? spacing.md : spacing.lg,
    paddingVertical: isSmallChip ? spacing.xs : spacing.sm,
    borderRadius: isSmallChip ? borderRadius.md : borderRadius.lg,
    backgroundColor: isActive ? palette.surface : palette.pill,
    borderWidth: 1.5,
    borderColor: isActive ? colors.red : 'transparent',
  };
  
  const textStyle: TextStyle = {
    fontSize: isSmallChip ? typography.size.xs : typography.size.sm,
    fontWeight: typography.weight.bold as any,
    color: isActive ? colors.red : palette.muted,
  };

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        baseStyle,
        pressed && { opacity: 0.7 },
        style,
      ]}
    >
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
};
