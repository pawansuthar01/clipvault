import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Chip } from './Chip';
import { spacing } from '../theme';

interface QualitySelectorProps {
  qualities: string[];
  selectedQuality: string;
  onSelectQuality: (quality: string) => void;
  style?: ViewStyle;
}

export const QualitySelector: React.FC<QualitySelectorProps> = ({
  qualities,
  selectedQuality,
  onSelectQuality,
  style,
}) => {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={[styles.container, style]}
    >
      {qualities.map((quality) => (
        <Chip
          key={quality}
          label={quality}
          isActive={selectedQuality === quality}
          onPress={() => onSelectQuality(quality)}
          variant="small"
        />
      ))}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    paddingVertical: spacing.md,
  },
});
