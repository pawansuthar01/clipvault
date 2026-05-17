import React from 'react';
import {
  View,
  Text,
  TextInput,
  Pressable,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '../theme';

interface URLInputCardProps {
  value: string;
  onChangeText: (text: string) => void;
  onPaste: () => void;
  style?: ViewStyle;
}

export const URLInputCard: React.FC<URLInputCardProps> = ({
  value,
  onChangeText,
  onPaste,
  style,
}) => {
  const palette = useAppPalette();

  return (
    <View style={[styles.card, { backgroundColor: palette.card, borderColor: palette.border }, style]}>
      <Text style={[styles.label, { color: palette.muted }]}>Direct Media URL</Text>
      <View style={styles.inputRow}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder="https://example.com/media/file.mp4"
          placeholderTextColor={palette.subtle}
          style={[styles.input, { backgroundColor: palette.surfaceAlt, color: palette.text }]}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <Pressable style={styles.pasteBtn} onPress={onPaste}>
          <Ionicons name="clipboard-outline" size={16} color={colors.red} />
          <Text style={styles.pasteBtnText}>Paste</Text>
        </Pressable>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    borderRadius: borderRadius.huge,
    padding: spacing.lg,
    borderWidth: 1,
    ...shadows.sm,
  },
  label: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: spacing.md,
  },
  inputRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  input: {
    flex: 1,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    fontSize: typography.size.base,
    fontFamily: typography.family.dmSans,
  },
  pasteBtn: {
    borderRadius: borderRadius.lg,
    backgroundColor: colors.redLight,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pasteBtnText: {
    color: colors.red,
    fontWeight: typography.weight.bold as any,
    fontSize: typography.size.sm,
    fontFamily: typography.family.dmSans,
  },
});
