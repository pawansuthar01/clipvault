/**
 * URLPasteInput - URL input field with paste button and animated loading
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Text,
  ViewStyle,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { clipboardService } from '@/services';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '@/theme';
import { interactiveAnimations } from '@/lib/animationsReanimated';

interface URLPasteInputProps {
  value: string;
  onChangeText: (text: string) => void;
  onPaste?: () => void;
  onClear?: () => void;
  placeholder?: string;
  readOnly?: boolean;
  isLoading?: boolean;
  isValid?: boolean;
  error?: string;
  style?: ViewStyle;
}

export const URLPasteInput: React.FC<URLPasteInputProps> = ({
  value,
  onChangeText,
  onPaste,
  onClear,
  placeholder = 'Paste YouTube URL',
  readOnly = false,
  isLoading = false,
  isValid = false,
  error,
  style,
}) => {
  const [isFocused, setIsFocused] = useState(false);
  const { animatedStyle: pulseStyle, start: startPulse } = interactiveAnimations.pulse();
  const palette = useAppPalette();

  const handlePaste = async () => {
    try {
      const clipboard = await clipboardService.paste();
      if (clipboard) {
        onChangeText(clipboard);
        onPaste?.();
        startPulse();
      }
    } catch (error) {
      console.error('Paste failed:', error);
    }
  };

  const handleClear = () => {
    onChangeText('');
    onClear?.();
  };

  const borderColor = error ? colors.red : isFocused ? colors.accent : palette.border;
  const backgroundColor = isFocused ? palette.surfaceAlt : palette.surface;

  return (
    <View style={[styles.container, style]}>
      <View
        style={[
          styles.inputWrapper,
          {
            borderColor,
            backgroundColor,
          },
          shadows.sm,
        ]}
      >
        {/* Input Field */}
        <TextInput
          style={[styles.input, { color: palette.text }]}
          placeholder={placeholder}
          placeholderTextColor={palette.subtle}
          value={value}
          onChangeText={onChangeText}
          onFocus={() => setIsFocused(true)}
          onBlur={() => setIsFocused(false)}
          editable={!readOnly && !isLoading}
          multiline={false}
          numberOfLines={1}
        />

        {/* Right Actions */}
        <View style={styles.actions}>
          {/* Clear Button */}
          {value.length > 0 && !isLoading && (
            <TouchableOpacity
              onPress={handleClear}
              style={styles.actionButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={20} color={palette.muted} />
            </TouchableOpacity>
          )}

          {/* Divider */}
          {value.length > 0 && <View style={[styles.divider, { backgroundColor: palette.border }]} />}

          {/* Loading Spinner */}
          {isLoading && (
            <Animated.View style={[pulseStyle, styles.actionButton]}>
              <Ionicons name="hourglass" size={18} color={colors.accent} />
            </Animated.View>
          )}

          {/* Valid Checkmark */}
          {!isLoading && value.length > 0 && isValid && (
            <View style={styles.actionButton}>
              <Ionicons name="checkmark-circle" size={20} color={colors.green} />
            </View>
          )}

          {/* Paste Button */}
          {!isLoading && value.length === 0 && (
            <TouchableOpacity
              onPress={handlePaste}
              style={styles.actionButton}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="copy" size={18} color={colors.accent} />
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Error Message */}
      {error && (
        <Text style={[styles.errorText, { color: colors.red }]}>
          {error}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: borderRadius.lg,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    fontSize: typography.size.base,
    paddingVertical: spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  actionButton: {
    padding: spacing.xs,
  },
  divider: {
    width: 1,
    height: 20,
  },
  errorText: {
    fontSize: typography.size.xs,
    marginTop: spacing.xs,
    fontWeight: typography.weight.medium as any,
  },
});
