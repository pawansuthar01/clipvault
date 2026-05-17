import React, { useEffect, useState } from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useOnboardingStore } from '../stores/onboardingStore';
import { useAuthStore } from '../stores/authStore';
import { useSettingsStore } from '../stores/settingsStore';
import { OnboardingScreen } from '../screens/Onboarding';
import { LoginScreen } from '../screens/Login';
import { BottomTabNavigator } from './BottomTabNavigator';
import { colors } from '../theme';
import { AppLaunchLoader } from '../components';
import type { RootStackParamList } from '../types/navigation';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator: React.FC = () => {
  const { hasSeenOnboarding } = useOnboardingStore();
  const initializeAuth = useAuthStore((state) => state.initializeAuth);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const isAuthLoading = useAuthStore((state) => state.isLoading);
  const selectedTheme = useSettingsStore((state) => state.theme);
  const systemTheme = useColorScheme();
  const [isReady, setIsReady] = useState(false);
  const [hasInitializedAuth, setHasInitializedAuth] = useState(false);
  const isDark = selectedTheme === 'dark' || (selectedTheme === 'auto' && systemTheme === 'dark');
  const navigationKey = hasSeenOnboarding
    ? isAuthenticated ? 'main' : 'login'
    : 'onboarding';

  useEffect(() => {
    let mounted = true;

    initializeAuth().finally(() => {
      if (mounted) {
        setHasInitializedAuth(true);
      }
    });

    return () => {
      mounted = false;
    };
  }, [initializeAuth]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsReady(true);
    }, 500);

    return () => clearTimeout(timer);
  }, []);

  if (!isReady || !hasInitializedAuth || isAuthLoading) {
    return <AppLaunchLoader />;
  }

  return (
    <Stack.Navigator
      key={navigationKey}
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: isDark ? colors.bgDark : colors.bgPrimary },
      }}
    >
      {!hasSeenOnboarding ? (
        <Stack.Screen
          name="Onboarding"
          component={OnboardingScreen}
          options={{
            gestureEnabled: false,
          }}
        />
      ) : !isAuthenticated ? (
        <Stack.Screen
          name="Login"
          component={LoginScreen}
          options={{
            gestureEnabled: false,
          }}
        />
      ) : (
        <Stack.Screen
          name="MainTabs"
          component={BottomTabNavigator}
          options={{
            gestureEnabled: false,
          }}
        />
      )}
    </Stack.Navigator>
  );
};
