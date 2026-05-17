import React, { useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  ImageBackground,
  ScrollView,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Animated from 'react-native-reanimated';
import { Button, DotIndicator } from '../../components';
import { colors, spacing, typography, borderRadius, shadows } from '../../theme';
import { entranceAnimations, interactiveAnimations } from '../../lib/animationsReanimated';
import type { OnboardingSlide } from '../../data/onboardingSlides';

interface OnboardingSlideScreenProps {
  slide: OnboardingSlide;
  slideIndex: number;
  totalSlides: number;
  onNext: () => void;
  onSkip: () => void;
}

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export const OnboardingSlideScreen: React.FC<OnboardingSlideScreenProps> = ({
  slide,
  slideIndex,
  totalSlides,
  onNext,
  onSkip,
}) => {
  const isLastSlide = slideIndex === totalSlides - 1;

  // Animation triggers
  const [cardReady, setCardReady] = React.useState(false);
  const cardAnimation = entranceAnimations.slideUp(300, 100);
  const iconAnimation = entranceAnimations.zoomIn(400);
  const tagAnimation = entranceAnimations.slideUp(250, 150);
  const titleAnimation = entranceAnimations.slideUp(300, 200);
  const descriptionAnimation = entranceAnimations.fadeIn(300);
  const buttonAnimation = entranceAnimations.slideUp(350, 300);

  useEffect(() => {
    // Trigger animations when slide changes
    setCardReady(true);
    cardAnimation.trigger?.();
    iconAnimation.trigger?.();
    tagAnimation.trigger?.();
    titleAnimation.trigger?.();
    descriptionAnimation.trigger?.();
    buttonAnimation.trigger?.();

    return () => {
      setCardReady(false);
    };
  }, [slideIndex]);

  return (
    <View style={styles.container}>
      {/* Art Section */}
      <ImageBackground
        source={{
          uri: 'https://images.unsplash.com/photo-1516321318423-f06f85e504b3?auto=format&fit=crop&w=1200&q=80',
        }}
        style={[styles.artSection, { backgroundColor: slide.artBg }]}
        imageStyle={{ opacity: 0.15 }}
      >
        <View style={styles.artOverlay} />

        {/* Center Orb */}
        <View
          style={[
            styles.centerOrb,
            { borderColor: `${slide.accent}22` },
          ]}
        />
        <View
          style={[
            styles.centerOrbInner,
            { backgroundColor: `${slide.accent}1F` },
          ]}
        />

        {/* Icon */}
        <Animated.View style={[iconAnimation.animatedStyle, styles.artIconWrap, { backgroundColor: slide.accent }, shadows.xl]}>
          <Ionicons name={slide.icon as any} size={72} color="white" />
        </Animated.View>
      </ImageBackground>

      {/* Card Section */}
      <Animated.View style={[cardAnimation.animatedStyle, styles.card]}>
        <DotIndicator
          count={totalSlides}
          activeIndex={slideIndex}
          style={styles.dots}
        />

        {/* Tag */}
        <Animated.View style={[tagAnimation.animatedStyle, styles.tag, { backgroundColor: `${slide.accent}1A` }]}>
          <Ionicons
            name="sparkles"
            size={14}
            color={slide.accent}
            style={{ marginRight: spacing.xs }}
          />
          <Text style={[styles.tagText, { color: slide.accent }]}>
            {slide.tag}
          </Text>
        </Animated.View>

        {/* Title */}
        <Animated.View style={titleAnimation.animatedStyle}>
          <Text style={styles.title}>
            {slide.title[0]}
            {'\n'}
            <Text style={[styles.titleAccent, { color: slide.accent }]}>
              {slide.title[1]}
            </Text>
            {slide.titleHighlight && (
              <Text style={[styles.titleAccent, { color: slide.accent }]}>
                {' '}
                {slide.titleHighlight}
              </Text>
            )}
          </Text>
        </Animated.View>

        {/* Description */}
        <Animated.View style={descriptionAnimation.animatedStyle}>
          <Text style={styles.description}>{slide.description}</Text>
        </Animated.View>

        {/* Buttons */}
        <Animated.View style={[buttonAnimation.animatedStyle, styles.buttonContainer]}>
          <Button
            title={isLastSlide ? 'Start Importing' : 'Continue'}
            onPress={onNext}
            icon="arrow-forward"
            iconPosition="right"
            style={styles.primaryButton}
            fullWidth
          />

          <Button
            title="Skip intro"
            onPress={onSkip}
            variant="tertiary"
            style={styles.skipButton}
            fullWidth
          />
        </Animated.View>
      </Animated.View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bgPrimary,
  },
  artSection: {
    height: 360,
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  artOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(9, 10, 14, 0.72)',
  },
  centerOrb: {
    position: 'absolute',
    width: 220,
    height: 220,
    borderRadius: 220,
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.15)',
  },
  centerOrbInner: {
    position: 'absolute',
    width: 150,
    height: 150,
    borderRadius: 150,
  },
  artIconWrap: {
    position: 'absolute',
    width: 90,
    height: 90,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    flex: 1,
    marginTop: -28,
    borderTopLeftRadius: borderRadius.huge,
    borderTopRightRadius: borderRadius.huge,
    backgroundColor: 'white',
    paddingHorizontal: spacing.xxl,
    paddingTop: spacing.xxxl,
    paddingBottom: spacing.xxl,
  },
  dots: {
    marginBottom: spacing.lg,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: borderRadius.full,
    marginBottom: spacing.md,
  },
  tagText: {
    fontSize: typography.size.xs,
    fontWeight: typography.weight.bold as any,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  title: {
    fontSize: typography.size.huge,
    lineHeight: 36,
    color: colors.textPrimary,
    fontWeight: typography.weight.black as any,
    marginBottom: spacing.md,
  },
  titleAccent: {
    fontWeight: typography.weight.black as any,
  },
  description: {
    color: colors.textSecondary,
    lineHeight: 23,
    fontSize: typography.size.base,
    marginBottom: spacing.xl,
  },
  primaryButton: {
    marginBottom: spacing.md,
  },
  skipButton: {
    marginTop: spacing.md,
  },
  buttonContainer: {
    width: '100%',
  },
});
