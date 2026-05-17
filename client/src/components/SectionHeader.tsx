import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { spacing, typography, useAppPalette } from '../theme';

interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  style?: ViewStyle;
}

export const SectionHeader: React.FC<SectionHeaderProps> = ({
  title,
  subtitle,
  style,
}) => {
  const palette = useAppPalette();

  return (
    <View style={[styles.container, style]}>
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      {subtitle && <Text style={[styles.subtitle, { color: palette.muted }]}>{subtitle}</Text>}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: spacing.md,
  },
  title: {
    fontSize: typography.size.md,
    fontWeight: typography.weight.black as any,
    marginBottom: spacing.xs,
  },
  subtitle: {
    fontSize: typography.size.sm,
  },
});
