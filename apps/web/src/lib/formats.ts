import type { WorkType } from '@storyverse/shared';
import { vi } from '@/i18n/vi';

/**
 * The format shown on a story's badge. The backend knows three story types (manga, light novel,
 * book); finer formats it has no type for yet are named here by work, so a manhwa is not labelled
 * a manga. One badge per work, always the format, never a genre.
 */
const FORMATS: Record<string, string> = {
  'solo-leveling': 'Manhwa',
  'sweet-home': 'Manhwa',
  'mo-dao-zu-shi': 'Manhua',
  'harry-potter-va-hon-da-phu-thuy': 'Tiểu thuyết',
  'harry-potter-va-hoang-tu-lai': 'Tiểu thuyết',
  'the-hobbit': 'Tiểu thuyết',
};

export const formatOf = (work: { slug: string; type: WorkType }) =>
  FORMATS[work.slug] ?? vi.workTypes[work.type];
