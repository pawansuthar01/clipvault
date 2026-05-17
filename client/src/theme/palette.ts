import { useColorScheme } from 'react-native';
import { useSettingsStore } from '@/stores/settingsStore';
import { colors } from './colors';

export function getAppPalette(isDark: boolean) {
  return {
    isDark,
    bg: isDark ? colors.bgDark : colors.bgPrimary,
    surface: isDark ? '#151A22' : 'white',
    surfaceAlt: isDark ? '#1D2430' : colors.bgSecondary,
    card: isDark ? '#151A22' : 'white',
    text: isDark ? '#F3F5F7' : colors.textPrimary,
    muted: isDark ? '#A8B0BA' : colors.textSecondary,
    subtle: isDark ? '#77808C' : colors.textTertiary,
    border: isDark ? 'rgba(255,255,255,0.10)' : colors.borderLight,
    pill: isDark ? '#242C38' : colors.pillBg,
    placeholder: isDark ? '#27313F' : '#EEF1F5',
  };
}

export function useAppPalette() {
  const selectedTheme = useSettingsStore((state) => state.theme);
  const systemTheme = useColorScheme();
  const isDark = selectedTheme === 'dark' || (selectedTheme === 'auto' && systemTheme === 'dark');
  return getAppPalette(isDark);
}
