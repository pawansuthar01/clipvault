import React, { useEffect } from 'react';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useOnboardingStore } from '../../stores/onboardingStore';
import type { RootStackParamList } from '../../types/navigation';
import { AppLaunchLoader } from '../../components';

type SplashNavigationProp = NativeStackNavigationProp<RootStackParamList, 'Splash'>;

export const SplashScreen: React.FC = () => {
  const navigation = useNavigation<SplashNavigationProp>();
  const { hasSeenOnboarding } = useOnboardingStore();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (hasSeenOnboarding) {
        navigation.replace('MainTabs' as any);
      } else {
        navigation.replace('Onboarding');
      }
    }, 2000);

    return () => clearTimeout(timer);
  }, [hasSeenOnboarding, navigation]);

  return <AppLaunchLoader />;
};
