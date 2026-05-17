import React from 'react';
import { StyleSheet, View, ViewStyle } from 'react-native';
import { borderRadius, useAppPalette } from '@/theme';

interface BrandMarkProps {
  size?: number;
  style?: ViewStyle;
}

export const BrandMark: React.FC<BrandMarkProps> = ({ size = 48, style }) => {
  const palette = useAppPalette();
  const redSize = size * 0.58;
  const stemWidth = Math.max(3, size * 0.09);
  const stemHeight = size * 0.16;
  const markBackground = palette.isDark ? '#090909' : '#FFFFFF';
  const markBorder = palette.isDark ? 'rgba(255,255,255,0.10)' : 'rgba(9,9,9,0.10)';
  const downloadColor = palette.isDark ? '#FFFFFF' : '#15110F';

  return (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: Math.max(borderRadius.lg, size * 0.24),
          backgroundColor: markBackground,
          borderColor: markBorder,
        },
        style,
      ]}
    >
      <View
        style={[
          styles.redCircle,
          {
            width: redSize,
            height: redSize,
            borderRadius: redSize / 2,
            top: size * 0.15,
          },
        ]}
      >
        <View
          style={[
            styles.playTriangle,
            {
              borderTopWidth: size * 0.09,
              borderBottomWidth: size * 0.09,
              borderLeftWidth: size * 0.16,
              left: size * 0.235,
              top: size * 0.19,
            },
          ]}
        />
      </View>
      <View
        style={[
          styles.downloadStem,
          {
            width: stemWidth,
            height: stemHeight,
            borderRadius: stemWidth / 2,
            bottom: size * 0.16,
            backgroundColor: downloadColor,
          },
        ]}
      />
      <View
        style={[
          styles.downloadHead,
          {
            borderLeftWidth: size * 0.12,
            borderRightWidth: size * 0.12,
            borderTopWidth: size * 0.13,
            borderTopColor: downloadColor,
            bottom: size * 0.12,
          },
        ]}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    borderWidth: 1,
  },
  redCircle: {
    position: 'absolute',
    backgroundColor: '#F04438',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playTriangle: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderTopColor: 'transparent',
    borderBottomColor: 'transparent',
    borderLeftColor: '#FFFFFF',
  },
  downloadStem: {
    position: 'absolute',
    zIndex: 2,
  },
  downloadHead: {
    position: 'absolute',
    width: 0,
    height: 0,
    borderLeftColor: 'transparent',
    borderRightColor: 'transparent',
    zIndex: 2,
  },
});
