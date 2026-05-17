import React, { useState } from 'react';
import {
  ActivityIndicator,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { GoogleSignInButton } from '../../components/GoogleSignInButton';
import { BrandMark } from '../../components/BrandMark';
import { useAuthStore } from '../../stores/authStore';
import { colors, spacing, typography, borderRadius, shadows, useAppPalette } from '../../theme';
import { APP_BRAND_NAME, APP_BRAND_TAGLINE } from '../../config/branding';

const loginBadges = [
  { icon: 'download-outline', label: 'Local save' },
  { icon: 'pulse-outline', label: 'Live progress' },
  { icon: 'images-outline', label: 'Gallery ready' },
] as const;

export const LoginScreen: React.FC = () => {
  const palette = useAppPalette();
  const isLoading = useAuthStore((state) => state.isLoading);
  const storeError = useAuthStore((state) => state.error);
  const clearError = useAuthStore((state) => state.clearError);
  const [localError, setLocalError] = useState<string | null>(null);

  const error = localError || storeError;

  const handleError = (nextError: Error) => {
    setLocalError(nextError.message);
  };

  const handleSuccess = () => {
    setLocalError(null);
    clearError();
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: palette.bg }]}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.hero}>
          <View style={[styles.brandStage, { backgroundColor: palette.surface, borderColor: palette.border }, shadows.md]}>
            <BrandMark size={92} style={shadows.lg as any} />
          </View>
          <Text style={[styles.brand, { color: palette.text }]}>{APP_BRAND_NAME}</Text>
          <Text style={[styles.subtitle, { color: palette.muted }]}>{APP_BRAND_TAGLINE}</Text>
        </View>

        <View style={styles.badgeRow}>
          {loginBadges.map((badge, index) => (
            <View
              key={badge.label}
              style={[styles.badge, { backgroundColor: palette.surface, borderColor: palette.border }]}
            >
              <Ionicons
                name={badge.icon}
                size={16}
                color={index === 1 ? colors.accent2 : colors.red}
              />
              <Text style={[styles.badgeText, { color: palette.muted }]}>{badge.label}</Text>
            </View>
          ))}
        </View>

        <View style={[styles.panel, { backgroundColor: palette.card, borderColor: palette.border }, shadows.md]}>
          <View style={styles.panelHeader}>
            <Text style={[styles.title, { color: palette.text }]}>Continue with Google</Text>
            <Text style={[styles.panelSubtitle, { color: palette.muted }]}>Secure sync for downloads and admin access</Text>
          </View>

          <GoogleSignInButton
            onSuccess={handleSuccess}
            onError={handleError}
            disabled={isLoading}
          />

          {isLoading ? (
            <View style={styles.statusRow}>
              <ActivityIndicator size="small" color={colors.red} />
              <Text style={[styles.statusText, { color: palette.muted }]}>Signing in</Text>
            </View>
          ) : null}

          {error ? (
            <View
              style={[
                styles.errorBox,
                { backgroundColor: palette.isDark ? 'rgba(229,57,53,0.16)' : colors.redLight },
              ]}
            >
              <Ionicons name="alert-circle" size={18} color={colors.red} />
              <Text style={[styles.errorText, { color: palette.isDark ? '#FFB4B2' : colors.redDark }]}>
                {error}
              </Text>
            </View>
          ) : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: spacing.xxl,
    paddingVertical: spacing.huge,
    gap: spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  brandStage: {
    width: 132,
    height: 132,
    borderRadius: borderRadius.massive,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  brand: {
    fontSize: typography.size.massive,
    lineHeight: typography.size.massive * typography.lineHeight.tight,
    fontWeight: typography.weight.black as any,
    textAlign: 'center',
  },
  subtitle: {
    maxWidth: 260,
    fontSize: typography.size.md,
    lineHeight: typography.size.md * typography.lineHeight.normal,
    fontWeight: typography.weight.semibold as any,
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  badge: {
    minHeight: 34,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    borderRadius: borderRadius.full,
    borderWidth: 1,
    paddingHorizontal: spacing.md,
  },
  badgeText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
  },
  panel: {
    borderRadius: borderRadius.xxl,
    padding: spacing.xl,
    gap: spacing.lg,
    borderWidth: 1,
  },
  panelHeader: {
    gap: spacing.xs,
  },
  title: {
    fontSize: typography.size.xxl,
    lineHeight: typography.size.xxl * typography.lineHeight.tight,
    fontWeight: typography.weight.bold as any,
    textAlign: 'center',
  },
  panelSubtitle: {
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: typography.weight.medium as any,
    textAlign: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  statusText: {
    fontSize: typography.size.sm,
    fontWeight: typography.weight.semibold as any,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    borderRadius: borderRadius.lg,
    padding: spacing.md,
  },
  errorText: {
    flex: 1,
    fontSize: typography.size.sm,
    lineHeight: typography.size.sm * typography.lineHeight.normal,
    fontWeight: typography.weight.semibold as any,
  },
});
