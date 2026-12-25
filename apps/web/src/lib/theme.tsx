import type { ReactNode } from 'react';

/**
 * StoryVerse has one theme, the dark Galaxy one. This provider stays so the app tree (and the
 * toaster, which asks for the theme) keeps its shape.
 */
export function ThemeProvider({ children }: { children: ReactNode }) {
  return children;
}

export const useTheme = () => ({ theme: 'dark' as const });
