import React, { useEffect } from 'react';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { NavigationContainer } from '@react-navigation/native';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from './src/navigation/RootNavigator';
import { colors } from './src/theme';
import { ConfirmProvider, ToastProvider, ErrorBoundary } from './src/providers';
import { useSettingsStore } from './src/stores/settingsStore';
import notificationService from './src/services/notificationService';
import AppUpdatePrompt from './src/components/AppUpdatePrompt';

export default function App() {
  const selectedTheme = useSettingsStore((state) => state.theme);
  const notificationsEnabled = useSettingsStore((state) => state.notifications);
  const setNotifications = useSettingsStore((state) => state.setNotifications);
  const systemTheme = useColorScheme();
  const isDark = selectedTheme === 'dark' || (selectedTheme === 'auto' && systemTheme === 'dark');

  useEffect(() => {
    if (!notificationsEnabled) {
      return;
    }

    if (!notificationService.isAvailable()) {
      return;
    }

    let mounted = true;
    notificationService.requestPermission().then((granted) => {
      if (mounted && !granted) {
        setNotifications(false);
      }
    });

    return () => {
      mounted = false;
    };
  }, [notificationsEnabled, setNotifications]);

  return (
    <ErrorBoundary>
      <GestureHandlerRootView style={{ flex: 1 }}>
        <SafeAreaProvider>
          <ToastProvider>
            <ConfirmProvider>
              <StatusBar
                barStyle={isDark ? 'light-content' : 'dark-content'}
                backgroundColor={isDark ? colors.bgDark : colors.bgPrimary}
                translucent={false}
              />
              <NavigationContainer>
                <RootNavigator />
              </NavigationContainer>
              <AppUpdatePrompt />
            </ConfirmProvider>
          </ToastProvider>
        </SafeAreaProvider>
      </GestureHandlerRootView>
    </ErrorBoundary>
  );
}
