import { Zip, ZipError } from './zip';

/**
 * Reads an EPUB entirely in the browser. Book content is untrusted: chapters are never
 * inserted as HTML. `sanitize` rebuilds them from an allowlist of plain reading elements, so
 * scripts, styles, forms, frames and event handlers are dropped, and the only resources that
 * load are images taken from inside the file itself.
 */
export type EpubProblem = 'drm' | 'broken' | 'empty';
export class EpubError extends Error {
  constructor(public problem: EpubProblem) {
    super(problem);
  }
}

export interface TocItem {
  label: string;
  /** Index into the spine. */
  chapter: number;
  fragment?: string;
  depth: number;
}

export interface Epub {
  title: string;
  author: string;
  language: string;
  /** Series name and position, when the file says so. Often missing or wrong: only a hint. */
  series?: string;
  seriesIndex?: number;
  cover?: Blob;
  /** Number of reading-order documents. */
  length: number;
  toc: TocItem[];
  /** Builds chapter `i` as safe DOM. Call `release` when the chapter leaves the screen. */
  chapter: (i: number) => Promise<{ content: DocumentFragment; release: () => void }>;
}

const decode = (bytes: Uint8Array) => {
  if (bytes[0] === 0xff && bytes[1] === 0xfe) return new TextDecoder('utf-16le').decode(bytes);
  if (bytes[0] === 0xfe && bytes[1] === 0xff) return new TextDecoder('utf-16be').decode(bytes);
  return new TextDecoder().decode(bytes);
};

const xml = (text: string, type: DOMParserSupportedType = 'application/xml') => {
  const doc = new DOMParser().parseFromString(text, type);
  return doc.getElementsByTagName('parsererror').length ? null : doc;
};

const all = (root: Document | Element, name: string) => [...root.getElementsByTagNameNS('*', name)];

/** Resolves a relative href against the path of the file it appears in. */
export const resolve = (from: string, href: string) => {
  const [path = '', fragment] = href.split('#');
  let decoded = path;
  try {
    decoded = decodeURIComponent(path);
  } catch {
    /* keep the raw path */
  }
  const out = from.split('/').slice(0, -1);
  for (const part of decoded.split('/')) {
    if (part === '..') out.pop();
    else if (part && part !== '.') out.push(part);
  }
  return { path: decoded ? out.join('/') : from, fragment };
};

const isRemote = (href: string) => /^[a-z][a-z0-9+.-]*:/i.test(href) || href.startsWith('//');

// Font obfuscation is not copy protection; anything else in encryption.xml is.
const FONT_OBFUSCATION = ['http://www.idpf.org/2008/embedding', 'http://ns.adobe.com/pdf/enc#RC'];

const TAGS = new Set(
  (
    'a abbr article aside b bdi bdo blockquote br caption cite code col colgroup dd del details dfn div dl dt em ' +
    'figcaption figure footer h1 h2 h3 h4 h5 h6 header hr i img ins kbd li main mark nav ol p pre q rp rt ruby ' +
    's samp section small span strong sub summary sup table tbody td tfoot th thead time tr u ul var wbr'
  ).split(' '),
);
/** Dropped together with everything inside them. */
const DROP = new Set(
  (
    'script style link meta base title head iframe frame frameset object embed applet form input button select ' +
    'textarea option audio video source track canvas template noscript math'
  ).split(' '),
);
const ATTRS = new Set(['alt', 'title', 'lang', 'dir', 'colspan', 'rowspan', 'start', 'reversed']);
const MIME: Record<string, string> = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
};
const imageType = (path: string) => MIME[path.split('.').pop()?.toLowerCase() ?? ''];

export async function openEpub(file: Blob): Promise<Epub> {
  let zip: Zip;
  try {
    zip = new Zip(new Uint8Array(await file.arrayBuffer()));
  } catch {
    throw new EpubError('broken');
  }
  const text = async (path: string) => {
    try {
      const bytes = await zip.read(path);
      return bytes && decode(bytes);
    } catch (e) {
      throw new EpubError(e instanceof ZipError && e.message === 'encrypted' ? 'drm' : 'broken');
    }
  };

  if (zip.encrypted || zip.has('META-INF/rights.xml')) throw new EpubError('drm');
  const encryption = await text('META-INF/encryption.xml');
  if (encryption) {
    const doc = xml(encryption);
    const methods = doc ? all(doc, 'EncryptionMethod').map((m) => m.getAttribute('Algorithm')) : [];
    if (!doc || methods.some((m) => !FONT_OBFUSCATION.includes(m ?? '')))
      throw new EpubError('drm');
  }

  const container = xml((await text('META-INF/container.xml')) ?? '');
  const opfPath = container && all(container, 'rootfile')[0]?.getAttribute('full-path');
  const opf = opfPath ? xml((await text(opfPath)) ?? '') : null;
  if (!opfPath || !opf) throw new EpubError('broken');

  const manifest = new Map<string, { path: string; type: string; props: string }>();
  for (const item of all(opf, 'item')) {
    const id = item.getAttribute('id');
    const href = item.getAttribute('href');
    if (id && href && !isRemote(href))
      manifest.set(id, {
        path: resolve(opfPath, href).path,
        type: item.getAttribute('media-type') ?? '',
        props: item.getAttribute('properties') ?? '',
      });
  }
  const spineEl = all(opf, 'spine')[0];
  const spine = all(opf, 'itemref')
    .map((ref) => manifest.get(ref.getAttribute('idref') ?? ''))
    .filter((it): it is NonNullable<typeof it> => !!it && zip.has(it.path))
    .map((it) => it.path);
  if (!spine.length) throw new EpubError('empty');
  const chapterOf = (path: string) => spine.indexOf(path);

  const meta = (name: string) => all(opf, name)[0]?.textContent?.trim() ?? '';
  const title = meta('title');
  const author = all(opf, 'creator')
    .map((c) => c.textContent?.trim())
    .filter(Boolean)
    .join(', ');

  // Series: calibre's <meta name="calibre:series">, or EPUB 3 belongs-to-collection.
  const metas = all(opf, 'meta');
  const named = (name: string) =>
    metas
      .find((m) => m.getAttribute('name') === name)
      ?.getAttribute('content')
      ?.trim();
  const prop = (name: string) =>
    metas.find((m) => m.getAttribute('property') === name)?.textContent?.trim();
  const series = named('calibre:series') || prop('belongs-to-collection') || undefined;
  const position = Number(named('calibre:series_index') ?? prop('group-position'));
  const seriesIndex = series && Number.isFinite(position) && position > 0 ? position : undefined;

  const image = async (path: string) => {
    const type = imageType(path);
    if (!type || !zip.has(path)) return undefined;
    try {
      const bytes = await zip.read(path);
      return bytes && new Blob([bytes], { type });
    } catch {
      return undefined;
    }
  };

  // Cover: EPUB 3 marks it with a property, EPUB 2 with a <meta name="cover">.
  const coverId = all(opf, 'meta')
    .find((m) => m.getAttribute('name') === 'cover')
    ?.getAttribute('content');
  const coverItem =
    [...manifest.values()].find((it) => it.props.split(/\s+/).includes('cover-image')) ??
    manifest.get(coverId ?? '') ??
    [...manifest.values()].find((it) => it.type.startsWith('image/') && /cover/i.test(it.path));
  const cover = coverItem && (await image(coverItem.path));

  // Table of contents: the EPUB 3 nav document, else the EPUB 2 NCX.
  const toc: TocItem[] = [];
  const push = (label: string, base: string, href: string, depth: number) => {
    if (isRemote(href)) return;
    const to = resolve(base, href);
    const chapter = chapterOf(to.path);
    if (chapter >= 0 && label) toc.push({ label, chapter, fragment: to.fragment, depth });
  };
  const navItem = [...manifest.values()].find((it) => it.props.split(/\s+/).includes('nav'));
  const navDoc = navItem && xml((await text(navItem.path)) ?? '', 'application/xhtml+xml');
  if (navItem && navDoc) {
    const navs = all(navDoc, 'nav');
    const nav =
      navs.find((n) =>
        [...n.attributes].some((a) => a.localName === 'type' && a.value === 'toc'),
      ) ?? navs[0];
    const walk = (list: Element | undefined, depth: number) => {
      for (const li of list ? [...list.children] : []) {
        const a = [...li.children].find((c) => c.localName === 'a');
        if (a)
          push(
            a.textContent?.replace(/\s+/g, ' ').trim() ?? '',
            navItem.path,
            a.getAttribute('href') ?? '',
            depth,
          );
        walk(
          [...li.children].find((c) => c.localName === 'ol'),
          depth + 1,
        );
      }
    };
    walk(nav && [...nav.children].find((c) => c.localName === 'ol'), 0);
  }
  if (!toc.length) {
    const ncxItem =
      manifest.get(spineEl?.getAttribute('toc') ?? '') ??
      [...manifest.values()].find((it) => it.type === 'application/x-dtbncx+xml');
    const ncx = ncxItem && xml((await text(ncxItem.path)) ?? '');
    const walk = (parent: Element, depth: number) => {
      for (const point of [...parent.children].filter((c) => c.localName === 'navPoint')) {
        push(
          all(point, 'text')[0]?.textContent?.replace(/\s+/g, ' ').trim() ?? '',
          ncxItem!.path,
          all(point, 'content')[0]?.getAttribute('src') ?? '',
          depth,
        );
        walk(point, depth + 1);
      }
    };
    const map = ncx && all(ncx, 'navMap')[0];
    if (map) walk(map, 0);
  }

  const chapter = async (i: number) => {
    const path = spine[i];
    const source = path ? await text(path) : undefined;
    if (!path || source === undefined) throw new EpubError('broken');
    const doc =
      xml(source, 'application/xhtml+xml') ?? new DOMParser().parseFromString(source, 'text/html');
    const urls: string[] = [];
    const content = document.createDocumentFragment();

    const picture = async (href: string | null, alt: string) => {
      if (!href || isRemote(href)) return null;
      const blob = await image(resolve(path, href).path);
      if (!blob) return null;
      const url = URL.createObjectURL(blob);
      urls.push(url);
      const img = document.createElement('img');
      img.src = url;
      img.alt = alt;
      img.loading = 'lazy';
      return img;
    };

    const copy = async (from: Node, into: Node) => {
      for (const node of [...from.childNodes]) {
        if (node.nodeType === Node.TEXT_NODE) {
          into.appendChild(document.createTextNode(node.textContent ?? ''));
          continue;
        }
        if (node.nodeType !== Node.ELEMENT_NODE) continue;
        const el = node as Element;
        const tag = el.localName.toLowerCase();
        if (DROP.has(tag)) continue;
        if (tag === 'img') {
          const img = await picture(el.getAttribute('src'), el.getAttribute('alt') ?? '');
          if (img) into.appendChild(img);
          continue;
        }
        if (tag === 'svg') {
          // Cover pages often wrap one bitmap in an <svg>; keep the bitmap, drop the drawing.
          for (const im of all(el, 'image')) {
            const href = [...im.attributes].find((a) => a.localName === 'href')?.value ?? null;
            const img = await picture(href, '');
            if (img) into.appendChild(img);
          }
          continue;
        }
        if (!TAGS.has(tag)) {
          await copy(el, into); // unknown wrapper: keep its text, lose the element
          continue;
        }
        const out = document.createElement(tag);
        for (const attr of [...el.attributes]) {
          const name = attr.localName.toLowerCase();
          if (ATTRS.has(name)) out.setAttribute(name, attr.value);
          else if (name === 'id') out.setAttribute('data-anchor', attr.value);
        }
        if (tag === 'a') {
          const href = el.getAttribute('href') ?? '';
          const to = href && !isRemote(href) ? resolve(path, href) : null;
          const target = to ? chapterOf(to.path) : -1;
          // Links inside the book become reader navigation; links to the web stay plain text.
          if (to && target >= 0) {
            out.setAttribute('data-chapter', String(target));
            if (to.fragment) out.setAttribute('data-fragment', to.fragment);
            out.setAttribute('role', 'link');
            out.setAttribute('tabindex', '0');
          }
        }
        await copy(el, out);
        into.appendChild(out);
      }
    };
    await copy(all(doc, 'body')[0] ?? doc.documentElement, content);
    return { content, release: () => urls.forEach((u) => URL.revokeObjectURL(u)) };
  };

  return {
    title,
    author,
    language: meta('language'),
    series,
    seriesIndex,
    cover,
    length: spine.length,
    toc,
    chapter,
  };
}
