import * as Clipboard from 'expo-clipboard';

export const clipboardService = {
  async paste(): Promise<string> {
    try {
      const text = await Clipboard.getStringAsync();
      return text || '';
    } catch (error) {
      console.error('Clipboard paste error:', error);
      return '';
    }
  },

  async copy(text: string): Promise<boolean> {
    try {
      await Clipboard.setStringAsync(text);
      return true;
    } catch (error) {
      console.error('Clipboard copy error:', error);
      return false;
    }
  },
};
