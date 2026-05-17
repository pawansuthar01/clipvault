import { useCallback } from 'react';
import { clipboardService } from '../services/clipboardService';

export const useClipboard = () => {
  const paste = useCallback(async (): Promise<string> => {
    return await clipboardService.paste();
  }, []);

  const copy = useCallback(async (text: string): Promise<boolean> => {
    return await clipboardService.copy(text);
  }, []);

  return { paste, copy };
};
