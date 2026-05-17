export interface OnboardingSlide {
  id: string;
  tag: string;
  title: string[];
  titleHighlight?: string;
  description: string;
  accent: string;
  artBg: string;
  icon: string;
}

const brand = 'ClipVault';

export const onboardingSlides: OnboardingSlide[] = [
  {
    id: 'slide-1',
    tag: brand,
    title: ['Import Any', 'Media You Own'],
    titleHighlight: 'From a Link',
    description:
      'Paste a direct media URL and save it locally in seconds. Use content you own or have permission to store.',
    accent: '#E53935',
    artBg: '#1A1A2E',
    icon: 'play-circle',
  },
  {
    id: 'slide-2',
    tag: 'Quality',
    title: ['Choose Your', 'Format & Quality'],
    titleHighlight: '',
    description:
      'Switch between video and audio imports, then pick the format that best fits your device and workflow.',
    accent: '#3A6CF4',
    artBg: '#0D1B2A',
    icon: 'settings',
  },
  {
    id: 'slide-3',
    tag: 'History',
    title: ['Track All Your', 'Saved Imports'],
    titleHighlight: '',
    description:
      'Keep a clear history of your saved items and re-open or re-import them whenever you need them again.',
    accent: '#1F7A4D',
    artBg: '#12100E',
    icon: 'time-outline',
  },
];
