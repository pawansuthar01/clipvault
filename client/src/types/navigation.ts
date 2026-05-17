import type { NavigatorScreenParams } from '@react-navigation/native';

export type RootStackParamList = {
  Splash: undefined;
  Onboarding: undefined;
  Login: undefined;
  MainTabs: NavigatorScreenParams<MainTabsParamList>;
};

export type MainTabsParamList = {
  Home: undefined;
  History: undefined;
  Saved: undefined;
  Settings: undefined;
  Admin: undefined;
};

export type OnboardingStackParamList = {
  OnboardingSlide: { slideIndex: number };
};

declare global {
  namespace ReactNavigation {
    interface RootParamList extends RootStackParamList {}
  }
}
