import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { persist, createJSONStorage } from 'zustand/middleware';

interface OnboardingState {
  hasSeenOnboarding: boolean;
  currentSlide: number;
  completedSteps: string[];
  markOnboardingComplete: () => void;
  setCurrentSlide: (slide: number) => void;
  markStepComplete: (step: string) => void;
  resetOnboarding: () => void;
}

export const useOnboardingStore = create<OnboardingState>()(
  persist(
    (set) => ({
      hasSeenOnboarding: false,
      currentSlide: 0,
      completedSteps: [],
      
      markOnboardingComplete: () =>
        set({
          hasSeenOnboarding: true,
          currentSlide: 0,
          completedSteps: ['onboarding-complete'],
        }),
      
      setCurrentSlide: (slide: number) =>
        set({ currentSlide: slide }),
      
      markStepComplete: (step: string) =>
        set((state) => ({
          completedSteps: [...new Set([...state.completedSteps, step])],
        })),
      
      resetOnboarding: () =>
        set({
          hasSeenOnboarding: false,
          currentSlide: 0,
          completedSteps: [],
        }),
    }),
    {
      name: 'onboarding-storage',
      storage: createJSONStorage(() => AsyncStorage),
    }
  )
);
