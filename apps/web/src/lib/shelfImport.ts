import { EpubError, openEpub } from './epub';
import { guessVolume, shelf, type ShelfBook, type ShelfSeries } from './shelf';

/**
 * The import workflow, independent of where a file comes from. Today that is the device; a
 * private-message attachment or the user's own cloud storage can hand over the same
 * `Incoming` shape later without this module or the dialog changing.
 */
export interface Incoming {
  name: string;
  data: Blob;
}

export type Problem = 'drm' | 'broken' | 'empty' | 'big';
export interface EpubDraft {
  key: string;
  name: string;
  data: Blob;
  fileKey: string;
  problem?: Problem;
  title: string;
  author: string;
  language: string;
  cover?: Blob;
  parts: number;
  /** Volume label and sort number, suggested from metadata or the file name. Editable. */
  label: string;
  number?: number;
  /** Series name the file seems to belong to. A hint only. */
  seriesHint: string;
  duplicate?: 'shelf' | 'batch';
  include: boolean;
}

export type Placement =
  { kind: 'standalone' } | { kind: 'series'; id: string } | { kind: 'new'; title: string };

/** Browser storage is shared with everything else the site keeps; stay well inside it. */
export const EPUB_LIMIT = 80 * 1024 * 1024;
export const isEpub = (f: { name: string; type?: string }) =>
  f.type === 'application/epub+zip' || /\.epub$/i.test(f.name);
export const isJpeg = (f: { name: string; type?: string }) =>
  f.type === 'image/jpeg' || /\.jpe?g$/i.test(f.name);
export const sizeText = (bytes: number) =>
  bytes < 1_048_576
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : bytes < 1_073_741_824
      ? `${(bytes / 1_048_576).toLocaleString('vi', { maximumFractionDigits: bytes < 10_485_760 ? 1 : 0 })} MB`
      : `${(bytes / 1_073_741_824).toLocaleString('vi', { maximumFractionDigits: 1 })} GB`;
export const fileKeyOf = (f: Incoming) => `${f.name}:${f.data.size}`;
export const natural = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
const norm = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
const pad = (n: number) => (Number.isInteger(n) ? String(n).padStart(2, '0') : String(n));

/** Opens one EPUB far enough to describe it. A file that cannot be read comes back as a problem. */
export async function inspectEpub(file: Incoming): Promise<EpubDraft> {
  const base: EpubDraft = {
    key: crypto.randomUUID(),
    name: file.name,
    data: file.data,
    fileKey: fileKeyOf(file),
    title: file.name.replace(/\.epub$/i, ''),
    author: '',
    language: '',
    parts: 0,
    label: '',
    seriesHint: '',
    include: false,
  };
  if (file.data.size > EPUB_LIMIT) return { ...base, problem: 'big' };
  try {
    const book = await openEpub(file.data);
    const title = (book.title || base.title).slice(0, 160);
    const fromTitle = guessVolume(title);
    const fromName = guessVolume(file.name);
    const guess = fromTitle.number !== undefined ? fromTitle : fromName;
    return {
      ...base,
      title,
      author: book.author.slice(0, 120),
      language: book.language,
      cover: book.cover,
      parts: book.length,
      label: book.seriesIndex ? `Tập ${pad(book.seriesIndex)}` : guess.label,
      number: book.seriesIndex ?? guess.number,
      seriesHint: book.series || (guess.number !== undefined ? guess.series : ''),
      include: true,
    };
  } catch (e) {
    return { ...base, problem: e instanceof EpubError ? e.problem : 'broken' };
  }
}

/** Flags files already on the shelf, or picked twice in one go, and leaves them unticked. */
export function markDuplicates(drafts: EpubDraft[], existing: ShelfBook[]): EpubDraft[] {
  const onShelf = new Set(existing.map((b) => b.fileKey).filter(Boolean));
  const seen = new Set<string>();
  return drafts.map((d) => {
    if (d.problem) return d;
    const duplicate = onShelf.has(d.fileKey)
      ? ('shelf' as const)
      : seen.has(d.fileKey)
        ? ('batch' as const)
        : undefined;
    seen.add(d.fileKey);
    const changed = duplicate !== d.duplicate;
    return { ...d, duplicate, include: changed ? !duplicate : d.include };
  });
}

/** Where the picked files most likely belong. The user confirms or changes it before importing. */
export function suggestPlacement(
  drafts: EpubDraft[],
  series: ShelfSeries[],
): {
  placement: Placement;
  note?: 'group' | 'existing' | 'mixed' | 'partial';
  name?: string;
  count?: number;
} {
  const good = drafts.filter((d) => !d.problem && d.include);
  const hints = new Map<string, string>();
  for (const d of good) if (d.seriesHint) hints.set(norm(d.seriesHint), d.seriesHint);
  const everyHinted = good.length > 0 && good.every((d) => d.seriesHint);
  if (everyHinted && hints.size === 1) {
    const [[key, name]] = [...hints] as [[string, string]];
    const match = series.find((s) => norm(s.title) === key);
    if (match)
      return { placement: { kind: 'series', id: match.id }, note: 'existing', name: match.title };
    if (good.length > 1) return { placement: { kind: 'new', title: name }, note: 'group', name };
  }
  // Some of the files share a series and some do not: never merge those without being asked.
  const tally = new Map<string, number>();
  for (const d of good)
    if (d.seriesHint) tally.set(norm(d.seriesHint), (tally.get(norm(d.seriesHint)) ?? 0) + 1);
  const [top] = [...tally].sort((x, y) => y[1] - x[1]);
  if (top && top[1] > 1 && tally.size === 1)
    return {
      placement: { kind: 'standalone' },
      note: 'partial',
      name: hints.get(top[0]),
      count: top[1],
    };
  return {
    placement: { kind: 'standalone' },
    note: good.length > 1 && hints.size > 1 ? 'mixed' : undefined,
  };
}

export const isQuota = (e: unknown) => e instanceof DOMException && e.name === 'QuotaExceededError';
/** True when the browser says there is room for `bytes` more. Unknown counts as room. */
export async function hasRoom(bytes: number) {
  const room = await navigator.storage?.estimate?.().catch(() => undefined);
  return !room?.quota || room.quota - (room.usage ?? 0) > bytes * 1.2;
}

async function resolvePlacement(placement: Placement, author: string): Promise<string | undefined> {
  if (placement.kind === 'series') return placement.id;
  if (placement.kind === 'standalone') return undefined;
  const series: ShelfSeries = {
    id: crypto.randomUUID(),
    title: placement.title.trim(),
    author,
    description: '',
    createdAt: Date.now(),
  };
  await shelf.saveSeries(series);
  return series.id;
}

/** Saves the ticked drafts one by one, so a full disk loses only what did not fit. */
export async function saveEpubs(
  drafts: EpubDraft[],
  placement: Placement,
  onProgress: (done: number) => void,
  cancelled: () => boolean,
) {
  const chosen = drafts.filter((d) => !d.problem && d.include && d.title.trim());
  const seriesId = await resolvePlacement(placement, chosen[0]?.author ?? '');
  let saved = 0;
  let quota = false;
  for (const d of chosen) {
    if (cancelled()) break;
    const now = Date.now();
    const book: ShelfBook = {
      id: crypto.randomUUID(),
      kind: 'epub',
      title: d.title.trim(),
      volume: d.label.trim(),
      number: d.label.trim() ? (d.number ?? guessVolume(`x ${d.label}`).number) : undefined,
      seriesId,
      author: d.author,
      language: d.language,
      cover: d.cover,
      pageCount: d.parts,
      page: 0,
      offset: 0,
      bookmarks: [],
      rtl: false,
      fileKey: d.fileKey,
      createdAt: now,
      // Not read yet: keep new imports out of "recently read" order among themselves.
      updatedAt: now - (chosen.length - saved),
    };
    try {
      await shelf.add(book, [d.data.slice(0, d.data.size, 'application/epub+zip')]);
      saved++;
      onProgress(saved);
    } catch (e) {
      quota ||= isQuota(e);
      break;
    }
  }
  return { saved, total: chosen.length, quota, seriesId };
}

export async function saveImages(
  pages: Blob[],
  coverAt: number,
  meta: { title: string; volume: string; rtl: boolean; fileKey?: string },
  placement: Placement,
) {
  const seriesId = await resolvePlacement(placement, '');
  const now = Date.now();
  const label = meta.volume.trim();
  const book: ShelfBook = {
    id: crypto.randomUUID(),
    kind: 'images',
    title: meta.title.trim(),
    volume: label,
    number: label ? guessVolume(`x ${label}`).number : undefined,
    seriesId,
    cover: pages[coverAt] ?? pages[0],
    pageCount: pages.length,
    page: 0,
    bookmarks: [],
    rtl: meta.rtl,
    fileKey: meta.fileKey,
    createdAt: now,
    updatedAt: now,
  };
  await shelf.add(book, pages);
  return { book, seriesId };
}
