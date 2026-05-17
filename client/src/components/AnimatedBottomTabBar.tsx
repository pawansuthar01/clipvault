import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { BrandMark } from './BrandMark';
import { borderRadius, colors, shadows, spacing, typography, useAppPalette } from '@/theme';

const TAB_ICONS: Record<string, string> = {
  History: 'time-outline',
  Saved: 'folder-outline',
  Settings: 'settings-outline',
  Admin: 'shield-checkmark-outline',
};

type TabButtonProps = {
  routeName: string;
  label: string;
  focused: boolean;
  onPress: () => void;
  onLongPress: () => void;
  accessibilityLabel?: string;
};

const TabButton: React.FC<TabButtonProps> = ({
  routeName,
  label,
  focused,
  onPress,
  onLongPress,
  accessibilityLabel,
}) => {
  const palette = useAppPalette();
  const progress = useRef(new Animated.Value(focused ? 1 : 0)).current;

  useEffect(() => {
    Animated.spring(progress, {
      toValue: focused ? 1 : 0,
      useNativeDriver: true,
      speed: 18,
      bounciness: 7,
    }).start();
  }, [focused, progress]);

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [3, -5],
  });
  const scale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0.94, 1.06],
  });
  const activeOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
  });

  const activeColor = 'white';
  const inactiveColor = palette.isDark ? '#8B95A4' : '#7A7F87';

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={focused ? { selected: true } : {}}
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      onLongPress={onLongPress}
      style={styles.item}
    >
      <Animated.View
        style={[
          styles.activePill,
          {
            opacity: activeOpacity,
            backgroundColor: colors.red,
          },
        ]}
      />
      <Animated.View
        style={[
          styles.content,
          {
            transform: [{ translateY }, { scale }],
          },
        ]}
      >
        {routeName === 'Home' ? (
          <BrandMark size={focused ? 34 : 30} />
        ) : (
          <Ionicons
            name={TAB_ICONS[routeName] as any}
            size={focused ? 22 : 21}
            color={focused ? activeColor : inactiveColor}
          />
        )}
        <Text
          numberOfLines={1}
          style={[
            styles.label,
            {
              color: focused ? activeColor : inactiveColor,
              opacity: focused ? 1 : 0.86,
            },
          ]}
        >
          {label}
        </Text>
      </Animated.View>
    </Pressable>
  );
};

export const AnimatedBottomTabBar: React.FC<BottomTabBarProps> = ({
  state,
  descriptors,
  navigation,
}) => {
  const insets = useSafeAreaInsets();
  const palette = useAppPalette();

  return (
    <View
      style={[
        styles.shell,
        {
          paddingBottom: Math.max(insets.bottom, 10),
          backgroundColor: palette.bg,
        },
      ]}
    >
      <View
        style={[
          styles.bar,
          {
            backgroundColor: palette.isDark ? '#151A22' : 'rgba(255,255,255,0.96)',
            borderColor: palette.border,
          },
          shadows.lg,
        ]}
      >
        {state.routes.map((route, index) => {
          const focused = state.index === index;
          const options = descriptors[route.key].options;
          const rawLabel = options.tabBarLabel ?? options.title ?? route.name;
          const label = typeof rawLabel === 'string' ? rawLabel : options.title ?? route.name;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!focused && !event.defaultPrevented) {
              navigation.navigate(route.name as never);
            }
          };

          const onLongPress = () => {
            navigation.emit({
              type: 'tabLongPress',
              target: route.key,
            });
          };

          return (
            <TabButton
              key={route.key}
              routeName={route.name}
              label={label}
              focused={focused}
              accessibilityLabel={options.tabBarAccessibilityLabel}
              onPress={onPress}
              onLongPress={onLongPress}
            />
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  shell: {
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
  },
  bar: {
    minHeight: 68,
    borderRadius: 24,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    padding: 7,
  },
  item: {
    flex: 1,
    minWidth: 0,
    minHeight: 54,
    borderRadius: borderRadius.huge,
    overflow: 'hidden',
  },
  activePill: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: borderRadius.huge,
  },
  content: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  label: {
    fontSize: 10,
    lineHeight: 12,
    fontWeight: typography.weight.bold as any,
  },
});

export default AnimatedBottomTabBar;
