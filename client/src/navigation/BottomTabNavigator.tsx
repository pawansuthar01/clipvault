import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { HomeScreen } from '../screens/Home';
import { HistoryScreen } from '../screens/History';
import { SavedScreen } from '../screens/Saved';
import { SettingsScreen } from '../screens/Settings';
import { AdminScreen } from '../screens/Admin';
import { useSettingsStore } from '../stores/settingsStore';
import { useAuthStore } from '../stores/authStore';
import { isAdminEmail } from '../config/admin';
import { AnimatedBottomTabBar } from '../components/AnimatedBottomTabBar';
import { useDownloadSync } from '../hooks/useDownloadSync';
import type { MainTabsParamList } from '../types/navigation';

const Tab = createBottomTabNavigator<MainTabsParamList>();

export const BottomTabNavigator: React.FC = () => {
  const appMode = useSettingsStore((state) => state.appMode);
  const userEmail = useAuthStore((state) => state.userProfile?.email);
  const isAdmin = isAdminEmail(userEmail);
  const showAdminOnly = isAdmin && appMode === 'admin';
  useDownloadSync();

  return (
    <Tab.Navigator
      tabBar={(props) => <AnimatedBottomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      {showAdminOnly ? (
        <Tab.Screen
          name="Admin"
          component={AdminScreen}
          options={{
            title: 'Admin',
          }}
        />
      ) : (
        <>
          <Tab.Screen
            name="Home"
            component={HomeScreen}
            options={{
              title: 'Home',
            }}
          />
          <Tab.Screen
            name="History"
            component={HistoryScreen}
            options={{
              title: 'History',
            }}
          />
          <Tab.Screen
            name="Saved"
            component={SavedScreen}
            options={{
              title: 'Saved',
            }}
          />
          <Tab.Screen
            name="Settings"
            component={SettingsScreen}
            options={{
              title: 'Settings',
            }}
          />
        </>
      )}
    </Tab.Navigator>
  );
};
