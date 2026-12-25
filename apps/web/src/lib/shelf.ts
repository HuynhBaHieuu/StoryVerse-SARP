import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

/**
 * The private reading shelf. There is no upload endpoint yet, so imported pages stay in this
 * browser's IndexedDB: nothing leaves the device and nothing is shared.
 *
 * A book is either a set of page images or one EPUB file. An EPUB is stored whole as the only
 * entry of its `pages` record; `pageCount` and `page` then count its chapters.
 */
export interface ShelfBook {
  id: string;
  /** Missing on books imported before EPUB support: those are image books. */
  kind?: 'images' | 'epub';
  title: string;
  /** Free label: "Tập 3", "Chương 12"… */
  volume: string;
  author?: string;
  /** An EPUB may come without a cover. */
  cover?: Blob;
  pageCount: number;
  /** Zero-based page (or EPUB chapter) the reader was last on. */
  page: number;
  /** EPUB only: how far down the current chapter, 0 to 1. */
  offset?: number;
  bookmarks: number[];
  rtl: boolean;
  createdAt: number;
  updatedAt: number;
}

const DB = 'sv-shelf';
let handle: Promise<IDBDatabase> | undefined;
const open = () =>
  (handle ??= new Promise<IDBDatabase>((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('books', { keyPath: 'id' });
      req.result.createObjectStore('pages');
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

export const shelf = {
  list: async () =>
    (await run<ShelfBook[]>(['books'], 'readonly', (tx) => tx.objectStore('books').getAll())).sort(
      (a, b) => b.updatedAt - a.updatedAt,
    ),
  get: (id: string) =>
    run<ShelfBook | undefined>(['books'], 'readonly', (tx) => tx.objectStore('books').get(id)),
  pages: (id: string) =>
    run<Blob[] | undefined>(['pages'], 'readonly', (tx) => tx.objectStore('pages').get(id)),
  add: (book: ShelfBook, pages: Blob[]) =>
    run<void>(['books', 'pages'], 'readwrite', (tx) => {
      tx.objectStore('books').put(book);
      tx.objectStore('pages').put(pages, book.id);
    }),
  patch: async (id: string, patch: Partial<ShelfBook>) => {
    const book = await shelf.get(id);
    if (!book) return;
    await run<void>(['books'], 'readwrite', (tx) => {
      tx.objectStore('books').put({ ...book, ...patch, updatedAt: Date.now() });
    });
  },
  remove: (id: string) =>
    run<void>(['books', 'pages'], 'readwrite', (tx) => {
      tx.objectStore('books').delete(id);
      tx.objectStore('pages').delete(id);
    }),
};

export const useShelf = () => useQuery({ queryKey: ['shelf'], queryFn: shelf.list, staleTime: 0 });
export const useShelfBook = (id: string) =>
  useQuery({
    queryKey: ['shelf', id],
    queryFn: async () => {
      const [book, pages] = await Promise.all([shelf.get(id), shelf.pages(id)]);
      return book && pages ? { book, pages } : null;
    },
    staleTime: Infinity,
    gcTime: 0,
  });
export const useRemoveShelfBook = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: shelf.remove,
    onSuccess: () => qc.invalidateQueries({ queryKey: ['shelf'] }),
  });
};
