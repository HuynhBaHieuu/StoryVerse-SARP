import type { WorkType } from '@storyverse/shared';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

/** The two entertainment spaces. They share the account; only content and atmosphere differ. */
export type Mode = 'movie' | 'book';
export const MODES: Mode[] = ['movie', 'book'];
export const MODE_TYPES: Record<Mode, WorkType[]> = {
  movie: ['MOVIE', 'SERIES', 'ANIME'],
  book: ['BOOK', 'MANGA', 'LIGHT_NOVEL'],
};
export const modeOf = (type: WorkType): Mode =>
  MODE_TYPES.movie.includes(type) ? 'movie' : 'book';

const KEY = 'sv-mode';
const read = (): Mode => {
  try {
    return localStorage.getItem(KEY) === 'book' ? 'book' : 'movie';
  } catch {
    return 'movie';
  }
};

const ModeContext = createContext<{ mode: Mode; setMode: (m: Mode) => void }>({
  mode: 'movie',
  setMode: () => {},
});

export function ModeProvider({ children }: { children: ReactNode }) {
  const [mode, set] = useState<Mode>(read);
  useEffect(() => {
    document.documentElement.dataset.mode = mode;
    try {
      localStorage.setItem(KEY, mode);
    } catch {
      // private browsing: the choice lasts for this visit
    }
  }, [mode]);
  const setMode = useCallback((m: Mode) => set(m), []);
  const value = useMemo(() => ({ mode, setMode }), [mode, setMode]);
  return <ModeContext.Provider value={value}>{children}</ModeContext.Provider>;
}

export const useMode = () => useContext(ModeContext);
