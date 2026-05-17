/**
 * Google Sign-In Button Component
 * Button to initiate Google Sign-In flow
 */

import React, { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, borderRadius, typography, shadows } from '@/theme';

type GoogleSignInModule = {
  GoogleSignin: {
    configure: (options: Record<string, unknown>) => void;
    hasPlayServices: (options?: { showPlayServicesUpdateDialog?: boolean }) => Promise<boolean>;
    signIn: () => Promise<{ idToken?: string; serverAuthCode?: string }>;
    getTokens?: () => Promise<{ idToken?: string; accessToken?: string }>;
  };
  statusCodes?: Record<string, string>;
};

let GoogleSignIn: GoogleSignInModule['GoogleSignin'] | undefined;
if (Platform.OS !== 'web') {
  try {
    GoogleSignIn = require('@react-native-google-signin/google-signin').GoogleSignin;
  } catch (e) {
    console.log('Google Sign-In not available on this platform');
  }
}

export interface GoogleSignInButtonProps {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  disabled?: boolean;
  variant?: 'primary' | 'secondary';
}

export const GoogleSignInButton: React.FC<GoogleSignInButtonProps> = ({
  onSuccess,
  onError,
  disabled = false,
  variant = 'primary',
}) => {
  const signInWithGoogle = useAuthStore((state) => state.signInWithGoogle);
  const signInWithGooglePopup = useAuthStore((state) => state.signInWithGooglePopup);
  const isLoading = useAuthStore((state) => state.isLoading);
  const [isInitialized, setIsInitialized] = useState(false);
  const isWeb = Platform.OS === 'web';
  const isUnavailable = !isWeb && !GoogleSignIn;

  // Initialize Google Sign-In
  useEffect(() => {
    if (isWeb) {
      setIsInitialized(true);
      return;
    }

    if (!GoogleSignIn) return;
    const googleSignIn = GoogleSignIn;

    const initGoogleSignIn = async () => {
      try {
        googleSignIn.configure({
          webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
          iosClientId: process.env.EXPO_PUBLIC_GOOGLE_IOS_CLIENT_ID,
          offlineAccess: false,
        });
        setIsInitialized(true);
      } catch (error) {
        console.error('Failed to initialize Google Sign-In:', error);
      }
    };

    initGoogleSignIn();
  }, [isWeb]);

  /**
   * Handle Google Sign-In button press
   */
  const handleGoogleSignIn = async () => {
    try {
      if (isWeb) {
        await signInWithGooglePopup();
        onSuccess?.();
        return;
      }

      const googleSignIn = GoogleSignIn;
      if (!googleSignIn) {
        throw new Error('Google Sign-In is not available on this platform');
      }

      await googleSignIn.hasPlayServices({ showPlayServicesUpdateDialog: true });

      const response = await googleSignIn.signIn();
      const tokens = await googleSignIn.getTokens?.();
      const idToken = response?.idToken || tokens?.idToken;
      const accessToken = tokens?.accessToken;

      if (!idToken) {
        throw new Error('No ID token received from Google Sign-In');
      }

      await signInWithGoogle(idToken, accessToken);

      onSuccess?.();
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error));
      console.error('Google Sign-In error:', err);
      onError?.(err);
    }
  };

  const styles = getButtonStyles(variant);

  return (
    <Pressable
      onPress={handleGoogleSignIn}
      disabled={disabled || isLoading || !isInitialized || isUnavailable}
      style={({ pressed }) => [
        styles.container,
        pressed && !disabled && styles.pressed,
        (disabled || isLoading || !isInitialized || isUnavailable) && styles.disabled,
      ]}
    >
      <View style={styles.content}>
        {isLoading ? (
          <ActivityIndicator size="small" color={styles.foreground.color} />
        ) : (
          <>
            <Ionicons name="logo-google" size={20} color={styles.foreground.color} />
            <Text style={styles.text}>
              {isUnavailable ? 'Google Sign-In unavailable' : 'Sign in with Google'}
            </Text>
          </>
        )}
      </View>
    </Pressable>
  );
};

/**
 * Get button styles based on variant
 */
function getButtonStyles(variant: 'primary' | 'secondary') {
  const foregroundColor = variant === 'primary' ? 'white' : colors.textPrimary;

  return StyleSheet.create({
    container: {
      paddingVertical: spacing.md,
      paddingHorizontal: spacing.lg,
      borderRadius: borderRadius.md,
      backgroundColor: variant === 'primary' ? colors.red : colors.bgSecondary,
      borderWidth: variant === 'secondary' ? 1 : 0,
      borderColor: variant === 'secondary' ? colors.border : 'transparent',
      ...shadows.sm,
    },
    pressed: {
      opacity: 0.8,
      transform: [{ scale: 0.98 }],
    },
    disabled: {
      opacity: 0.5,
    },
    foreground: {
      color: foregroundColor,
    },
    content: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: spacing.sm,
    },
    text: {
      fontSize: typography.size.base,
      fontWeight: '600',
      color: foregroundColor,
      letterSpacing: 0.5,
    },
  });
}

export default GoogleSignInButton;
