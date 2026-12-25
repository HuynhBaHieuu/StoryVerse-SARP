import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

/**
 * The private reading shelf. There is no upload endpoint yet, so imported files stay in this
 * browser's IndexedDB: nothing leaves the device and nothing is shared.
 *
 * A book is either a set of page images or one EPUB file. An EPUB is stored whole as the only
 * entry of its `pages` record; `pageCount` and `page` then count its parts. Series and
 * collections only reference book ids, so organising never copies a file.
 *
 * Everything the UI needs goes through the `shelf` object below. A future signed-in cloud
 * shelf can implement the same methods without the pages changing.
 */
export interface Mark {
  id: string;
  /** EPUB part, or image page. */
  chapter: number;
  /** EPUB only: how far down the part, 0 to 1. */
  offset: number;
  label: string;
  preview: string;
  at: number;
}

export interface ShelfBook {
  id: string;
  /** Missing on books imported before EPUB support: those are image books. */
  kind?: 'images' | 'epub';
  title: string;
  /** Volume label as shown: "Tập 3", "EX 01", "Ngoại truyện"… */
  volume: string;
  /** Sort key for the volume inside its series; 4.5 sits between 4 and 5. */
  number?: number;
  /** Optional grouping inside a series: "Arc 1", "Ngoại truyện"… */
  section?: string;
  /** Position when the series is sorted by hand. */
  order?: number;
  seriesId?: string;
  author?: string;
  language?: string;
  /** An EPUB may come without a cover. */
  cover?: Blob;
  pageCount: number;
  /** Zero-based page (or EPUB part) the reader was last on. */
  page: number;
  /** EPUB only: how far down the current part, 0 to 1. */
  offset?: number;
  /** Name of the chapter being read, for the "continue reading" card. */
  place?: string;
  /** Image books: bookmarked pages. */
  bookmarks: number[];
  /** EPUB bookmarks. */
  marks?: Mark[];
  rtl: boolean;
  favorite?: boolean;
  finished?: boolean;
  /** File name and size at import, to notice the same file being imported twice. */
  fileKey?: string;
  createdAt: number;
  /** Last time the book was read. Metadata edits do not change it. */
  updatedAt: number;
}

export interface ShelfSeries {
  id: string;
  title: string;
  author: string;
  description: string;
  /** Chosen cover; without one the first volume's cover is shown. */
  cover?: Blob;
  favorite?: boolean;
  createdAt: number;
}

/** A personal grouping of series and standalone books: "Đọc cuối tuần". */
export interface ShelfCollection {
  id: string;
  name: string;
  /** `s:<seriesId>` or `b:<bookId>`. */
  items: string[];
  createdAt: number;
}

const DB = 'sv-shelf';
let handle: Promise<IDBDatabase> | undefined;
const open = () =>
  (handle ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 2);
    // Upgrades only ever add stores, so books and progress from earlier versions are untouched.
    req.onupgradeneeded = () => {
      const have = req.result.objectStoreNames;
      if (!have.contains('books')) req.result.createObjectStore('books', { keyPath: 'id' });
      if (!have.contains('pages')) req.result.createObjectStore('pages');
      if (!have.contains('series')) req.result.createObjectStore('series', { keyPath: 'id' });
      if (!have.contains('collections'))
        req.result.createObjectStore('collections', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  }));

const run = async <T>(
  stores: string[],
  mode: IDBTransactionMode,
  work: (tx: IDBTransaction) => IDBRequest<T> | void,
) => {
  const db = await open();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(stores, mode);
    const req = work(tx);
    tx.oncomplete = () => resolve(req ? req.result : (undefined as T));
    tx.onerror = tx.onabort = () => reject(tx.error);
  });
};
const all = <T>(store: string) =>
  run<T[]>([store], 'readonly', (tx) => tx.objectStore(store).getAll());
const put = (store: string, value: unknown) =>
  run<void>([store], 'readwrite', (tx) => {
    tx.objectStore(store).put(value);
  });

export const shelf = {
  list: async () => (await all<ShelfBook>('books')).sort((a, b) => b.updatedAt - a.updatedAt),
  get: (id: string) =>
    run<ShelfBook | undefined>(['books'], 'readonly', (tx) => tx.objectStore('books').get(id)),
  pages: (id: string) =>
    run<Blob[] | undefined>(['pages'], 'readonly', (tx) => tx.objectStore('pages').get(id)),
  add: (book: ShelfBook, pages: Blob[]) =>
    run<void>(['books', 'pages'], 'readwrite', (tx) => {
      tx.objectStore('books').put(book);
      tx.objectStore('pages').put(pages, book.id);
    }),
  /** Reading progress: also marks the book as just read. */
  patch: async (id: string, patch: Partial<ShelfBook>) => {
    const book = await shelf.get(id);
    if (book) await put('books', { ...book, ...patch, updatedAt: Date.now() });
  },
  /** Metadata edits on one or many books; leaves "last read" alone. */
  edit: async (
    ids: string[],
    patch: Partial<ShelfBook> | ((b: ShelfBook) => Partial<ShelfBook>),
  ) => {
    const books = (await all<ShelfBook>('books')).filter((b) => ids.includes(b.id));
    await run<void>(['books'], 'readwrite', (tx) => {
      for (const b of books)
        tx.objectStore('books').put({ ...b, ...(typeof patch === 'function' ? patch(b) : patch) });
    });
  },
  remove: async (ids: string[]) => {
    const tagged = ids.map((id) => `b:${id}`);
    const collections = await all<ShelfCollection>('collections');
    await run<void>(['books', 'pages', 'collections'], 'readwrite', (tx) => {
      for (const id of ids) {
        tx.objectStore('books').delete(id);
        tx.objectStore('pages').delete(id);
      }
      for (const c of collections)
        if (c.items.some((i) => tagged.includes(i)))
          tx.objectStore('collections').put({
            ...c,
            items: c.items.filter((i) => !tagged.includes(i)),
          });
    });
  },

  series: async () =>
    (await all<ShelfSeries>('series')).sort((a, b) => a.title.localeCompare(b.title, 'vi')),
  saveSeries: (s: ShelfSeries) => put('series', s),
  /** Removes the series record. Its books stay, as standalone books, unless `withBooks`. */
  removeSeries: async (id: string, withBooks: boolean) => {
    const books = (await all<ShelfBook>('books')).filter((b) => b.seriesId === id);
    if (withBooks) await shelf.remove(books.map((b) => b.id));
    else
      await shelf.edit(
        books.map((b) => b.id),
        { seriesId: undefined, section: undefined, order: undefined },
      );
    const collections = await all<ShelfCollection>('collections');
    await run<void>(['series', 'collections'], 'readwrite', (tx) => {
      tx.objectStore('series').delete(id);
      for (const c of collections)
        if (c.items.includes(`s:${id}`))
          tx.objectStore('collections').put({
            ...c,
            items: c.items.filter((i) => i !== `s:${id}`),
          });
    });
  },

  collections: async () =>
    (await all<ShelfCollection>('collections')).sort((a, b) => a.name.localeCompare(b.name, 'vi')),
  saveCollection: (c: ShelfCollection) => put('collections', c),
  removeCollection: (id: string) =>
    run<void>(['collections'], 'readwrite', (tx) => {
      tx.objectStore('collections').delete(id);
    }),
};

const KEY = ['shelf'] as const;
export const useShelf = () =>
  useQuery({ queryKey: [...KEY, 'books'], queryFn: shelf.list, staleTime: 0 });
export const useSeriesList = () =>
  useQuery({ queryKey: [...KEY, 'series'], queryFn: shelf.series, staleTime: 0 });
export const useCollections = () =>
  useQuery({ queryKey: [...KEY, 'collections'], queryFn: shelf.collections, staleTime: 0 });
export const useShelfBook = (id: string) =>
  useQuery({
    queryKey: [...KEY, 'book', id],
    queryFn: async () => {
      const [book, pages] = await Promise.all([shelf.get(id), shelf.pages(id)]);
      return book && pages ? { book, pages } : null;
    },
    staleTime: Infinity,
    gcTime: 0,
  });

/** Every change to the shelf, each one refreshing the lists that show it. */
export function useShelfActions() {
  const qc = useQueryClient();
  return useMemo(() => {
    const refresh = () =>
      Promise.all(
        ['books', 'series', 'collections'].map((k) =>
          qc.invalidateQueries({ queryKey: [...KEY, k] }),
        ),
      );
    const then =
      <A extends unknown[]>(work: (...a: A) => Promise<unknown>) =>
      async (...a: A) => {
        await work(...a);
        await refresh();
      };
    return {
      refresh,
      edit: then(shelf.edit),
      remove: then(shelf.remove),
      saveSeries: then(shelf.saveSeries),
      removeSeries: then(shelf.removeSeries),
      saveCollection: then(shelf.saveCollection),
      removeCollection: then(shelf.removeCollection),
    };
  }, [qc]);
}

// ---- Reading state and ordering, shared by the library, the series page and the readers ----

export type Status = 'new' | 'reading' | 'done';
export const started = (b: ShelfBook) => b.page > 0 || (b.offset ?? 0) > 0;
export const statusOf = (b: ShelfBook): Status =>
  b.finished ? 'done' : started(b) ? 'reading' : 'new';
/** 0 to 100. */
export const progressOf = (b: ShelfBook) => {
  if (b.finished) return 100;
  const done =
    b.kind === 'epub'
      ? (b.page + (b.offset ?? 0)) / Math.max(1, b.pageCount)
      : b.pageCount > 1
        ? b.page / (b.pageCount - 1)
        : b.page
          ? 1
          : 0;
  return Math.round(Math.min(1, done) * 100);
};
export const readerPath = (b: ShelfBook) =>
  `${b.kind === 'epub' ? '/doc-sach' : '/doc-anh'}/${b.id}`;

const natural = new Intl.Collator('vi', { numeric: true, sensitivity: 'base' });
/** Volume order: by number where there is one (1, 2, 4.5, 10), then labels read naturally. */
export const byVolume = (a: ShelfBook, b: ShelfBook) => {
  if (a.number !== undefined && b.number !== undefined && a.number !== b.number)
    return a.number - b.number;
  if (a.number !== undefined && b.number === undefined) return -1;
  if (a.number === undefined && b.number !== undefined) return 1;
  return natural.compare(a.volume || a.title, b.volume || b.title);
};
export const volumesOf = (books: ShelfBook[], seriesId: string) =>
  books.filter((b) => b.seriesId === seriesId).sort(byVolume);
/** The volume to open from a series: the one being read, else the first unread, else the first. */
export const resumeOf = (volumes: ShelfBook[]) =>
  [...volumes]
    .filter((v) => statusOf(v) === 'reading')
    .sort((a, b) => b.updatedAt - a.updatedAt)[0] ??
  volumes.find((v) => statusOf(v) === 'new') ??
  volumes[0];
export const nameOf = (b: ShelfBook, series?: ShelfSeries) =>
  series ? [series.title, b.volume].filter(Boolean).join(' · ') : b.title;

/**
 * Reads a volume out of a title or file name: "Re Zero - Tập 04", "vol. 4.5", "EX 01", "v12".
 * Returns the label to show, the number to sort by, and what is left as the series name.
 */
export function guessVolume(text: string): { label: string; number?: number; series: string } {
  const clean = text
    .replace(/\.(epub|jpe?g)$/i, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const num = '(\\d{1,4}(?:[.,]\\d)?)';
  const tries: [RegExp, (n: string) => string][] = [
    [new RegExp(`\\b(?:ex|extra)\\s*[-.#]?\\s*${num}\\b`, 'i'), (n) => `EX ${n.padStart(2, '0')}`],
    [
      new RegExp(
        `(?:^|[\\s\\-–—:,(\\[])(?:tập|tap|quyển|quyen|volume|vol|v|book|#)\\s*[.#]?\\s*${num}(?![\\d])`,
        'i',
      ),
      (n) => `Tập ${n.includes('.') ? n : n.padStart(2, '0')}`,
    ],
    [
      new RegExp(`[\\s\\-–—:,]${num}\\s*[)\\]]?$`),
      (n) => `Tập ${n.includes('.') ? n : n.padStart(2, '0')}`,
    ],
  ];
  for (const [i, [re, label]] of tries.entries()) {
    const m = re.exec(clean);
    if (!m) continue;
    const n = m[1]!.replace(',', '.');
    const value = Number(n);
    const series = (clean.slice(0, m.index) + ' ' + clean.slice(m.index + m[0].length))
      .replace(/[\s\-–—:,([]+$/g, '')
      .replace(/^[\s\-–—:,)\]]+/g, '')
      .replace(/\s+/g, ' ')
      .trim();
    // Side volumes sort after the numbered ones they are named for.
    return { label: label(n), number: i === 0 ? 10000 + value : value, series };
  }
  return { label: '', series: clean };
}
