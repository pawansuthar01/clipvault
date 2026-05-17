import React from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  ViewStyle,
} from 'react-native';
import { Chip } from './Chip';
import { spacing } from '../theme';

export type FormatType = 'Video' | 'Audio' | 'Shorts';

interface FormatSelectorProps {
  selectedFormat: FormatType;
  onSelectFormat: (format: FormatType) => void;
  style?: ViewStyle;
}

const formats: FormatType[] = ['Video', 'Audio', 'Shorts'];

export const FormatSelector: React.FC<FormatSelectorProps> = ({
  selectedFormat,
  onSelectFormat,
  style,
}) => {
  return (
    <View style={[styles.container, style]}>
      {formats.map((format) => (
        <Chip
          key={format}
          label={format}
          isActive={selectedFormat === format}
          onPress={() => onSelectFormat(format)}
          variant="default"
          style={{ flex: 1 }}
        />
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.md,
  },
});
