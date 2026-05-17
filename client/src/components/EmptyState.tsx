import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, useAppPalette } from '../theme';

interface EmptyStateProps {
  icon?: string;
  title: string;
  subtitle: string;
  style?: ViewStyle;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon = 'checkmark-circle-outline',
  title,
  subtitle,
  style,
}) => {
  const palette = useAppPalette();

  return (
    <View style={[styles.container, style]}>
      {icon && (
        <View style={styles.iconWrap}>
          <Ionicons name={icon as any} size={48} color={colors.red} />
        </View>
      )}
      <Text style={[styles.title, { color: palette.text }]}>{title}</Text>
      <Text style={[styles.subtitle, { color: palette.muted }]}>{subtitle}</Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.xxxl,
  },
  iconWrap: {
    marginBottom: spacing.lg,
  },
  title: {
    fontSize: typography.size.huge,
    fontWeight: typography.weight.black as any,
    marginBottom: spacing.md,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.size.base,
    textAlign: 'center',
  },
});
