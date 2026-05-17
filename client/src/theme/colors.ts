export const colors = {
  // Primary
  red: '#E53935',
  redLight: '#FFEBEE',
  redDark: '#B71C1C',
  
  // Backgrounds
  bgPrimary: '#F9F9F9',
  bgSecondary: '#FFFFFF',
  bgDark: '#0B0E13',
  
  // Text
  textPrimary: '#1A1A1A',
  textMuted: '#888888',
  textSecondary: '#7A7F87',
  textTertiary: '#A0A7B0', // Added for lighter text
  textLight: '#C7CBD1',
  
  // Borders
  border: 'rgba(0,0,0,0.08)',
  borderLight: 'rgba(0,0,0,0.06)',
  
  // Pill/Chip backgrounds
  pillBg: '#F0F0F0',
  
  // Status colors
  statusDone: '#2E8B57',
  statusDoneBg: '#EAF7EE',
  statusProgress: '#E53935',
  statusProgressBg: '#FDEDEE',
  green: '#2E8B57',
  orange: '#F59E0B',
  
  // Thumbnail backgrounds
  thumb1: '#1A1A2E',
  thumb2: '#132437',
  thumb3: '#1A1A1A',
  
  // Onboarding art backgrounds
  obArt1: '#1A1A2E',
  obArt2: '#0D1B2A',
  obArt3: '#12100E',
  
  // Accents for slides
  accent1: '#E53935',
  accent2: '#3A6CF4',
  accent3: '#1F7A4D',
  
  // Convenience alias (accent = accent1 for YouTube red)
  get accent() {
    return this.accent1;
  },
};
