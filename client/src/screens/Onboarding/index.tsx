import React, { useEffect, useState } from 'react';
import { View, StyleSheet } from 'react-native';
import { OnboardingSlideScreen } from './OnboardingSlideScreen';
import { onboardingSlides } from '../../data/onboardingSlides';
import { useOnboardingStore } from '../../stores/onboardingStore';

export const OnboardingScreen: React.FC = () => {
  const [currentSlide, setCurrentSlide] = useState(0);
  const { markOnboardingComplete } = useOnboardingStore();

  const handleNext = () => {
    if (currentSlide < onboardingSlides.length - 1) {
      setCurrentSlide(currentSlide + 1);
    } else {
      handleComplete();
    }
  };

  const handleSkip = () => {
    handleComplete();
  };

  const handleComplete = () => {
    markOnboardingComplete();
  };

  return (
    <View style={styles.container}>
      <OnboardingSlideScreen
        slide={onboardingSlides[currentSlide]}
        slideIndex={currentSlide}
        totalSlides={onboardingSlides.length}
        onNext={handleNext}
        onSkip={handleSkip}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
