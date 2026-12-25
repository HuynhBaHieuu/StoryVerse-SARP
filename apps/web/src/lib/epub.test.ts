import { describe, expect, it } from 'vitest';
import { EpubError, openEpub, resolve } from './epub';

/** Builds an uncompressed zip, which is all the reader needs to be exercised here. */
function zip(files: Record<string, string>) {
  const enc = new TextEncoder();
  const parts: Uint8Array[] = [];
  const central: Uint8Array[] = [];
  let offset = 0;
  for (const [name, text] of Object.entries(files)) {
    const n = enc.encode(name);
    const d = enc.encode(text);
    const local = new Uint8Array(30 + n.length);
    const lv = new DataView(local.buffer);
    lv.setUint32(0, 0x04034b50, true);
    lv.setUint32(18, d.length, true);
    lv.setUint32(22, d.length, true);
    lv.setUint16(26, n.length, true);
    local.set(n, 30);
    const dir = new Uint8Array(46 + n.length);
    const dv = new DataView(dir.buffer);
    dv.setUint32(0, 0x02014b50, true);
    dv.setUint32(20, d.length, true);
    dv.setUint32(24, d.length, true);
    dv.setUint16(28, n.length, true);
    dv.setUint32(42, offset, true);
    dir.set(n, 46);
    parts.push(local, d);
    central.push(dir);
    offset += local.length + d.length;
  }
  const size = central.reduce((a, c) => a + c.length, 0);
  const end = new Uint8Array(22);
  const ev = new DataView(end.buffer);
  ev.setUint32(0, 0x06054b50, true);
  ev.setUint16(8, central.length, true);
  ev.setUint16(10, central.length, true);
  ev.setUint32(12, size, true);
  ev.setUint32(16, offset, true);
  const all = [...parts, ...central, end];
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0));
  let at = 0;
  for (const p of all) {
    out.set(p, at);
    at += p.length;
  }
  // jsdom's Blob has no arrayBuffer(); the reader only needs that one method.
  return { arrayBuffer: async () => out.buffer } as unknown as Blob;
}

const CONTAINER =
  '<container xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OPS/book.opf"/></rootfiles></container>';
const OPF = `<package xmlns="http://www.idpf.org/2007/opf"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
<dc:title>Truyện Kiều</dc:title><dc:creator>Nguyễn Du</dc:creator></metadata>
<manifest><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="a" href="text/a.xhtml" media-type="application/xhtml+xml"/><item id="b" href="text/b%20c.xhtml" media-type="application/xhtml+xml"/></manifest>
<spine><itemref idref="a"/><itemref idref="b"/></spine></package>`;
const NAV = `<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><body><nav epub:type="toc"><ol>
<li><a href="text/a.xhtml">Mở đầu</a><ol><li><a href="text/b%20c.xhtml#x">Đoạn hai</a></li></ol></li></ol></nav></body></html>`;
const A = `<html xmlns="http://www.w3.org/1999/xhtml"><head><script>alert(1)</script><style>p{color:red}</style></head>
<body onload="alert(2)"><h1 id="top" class="t" style="color:red">Mở đầu</h1>
<p onclick="alert(3)">Trăm năm <a href="javascript:alert(4)">trong</a> <a href="https://example.com">cõi</a> <a href="b%20c.xhtml#x">người ta</a></p>
<img src="https://example.com/t.png"/><iframe src="https://example.com"></iframe><form><input/></form>
<custom-tag>giữ chữ</custom-tag></body></html>`;
const book = (extra: Record<string, string> = {}) =>
  zip({
    mimetype: 'application/epub+zip',
    'META-INF/container.xml': CONTAINER,
    'OPS/book.opf': OPF,
    'OPS/nav.xhtml': NAV,
    'OPS/text/a.xhtml': A,
    'OPS/text/b c.xhtml':
      '<html xmlns="http://www.w3.org/1999/xhtml"><body><p id="x">Hai</p></body></html>',
    ...extra,
  });

describe('resolve', () => {
  it('resolves relative, encoded hrefs against the file they are in', () => {
    expect(resolve('OPS/text/a.xhtml', '../img/h%201.png')).toEqual({
      path: 'OPS/img/h 1.png',
      fragment: undefined,
    });
    expect(resolve('OPS/text/a.xhtml', '#note')).toEqual({
      path: 'OPS/text/a.xhtml',
      fragment: 'note',
    });
  });
});

describe('openEpub', () => {
  it('reads the title, author, reading order and table of contents', async () => {
    const epub = await openEpub(book());
    expect(epub.title).toBe('Truyện Kiều');
    expect(epub.author).toBe('Nguyễn Du');
    expect(epub.length).toBe(2);
    expect(epub.toc).toEqual([
      { label: 'Mở đầu', chapter: 0, fragment: undefined, depth: 0 },
      { label: 'Đoạn hai', chapter: 1, fragment: 'x', depth: 1 },
    ]);
  });

  it('rebuilds a chapter without scripts, styles, handlers, frames, forms or remote resources', async () => {
    const epub = await openEpub(book());
    const host = document.createElement('div');
    host.appendChild((await epub.chapter(0)).content);
    expect(host.querySelector('script,style,iframe,form,input,img,custom-tag')).toBeNull();
    const attrs = [...host.querySelectorAll('*')].flatMap((el) =>
      [...el.attributes].map((a) => a.name),
    );
    expect(
      attrs.some((a) => a.startsWith('on') || ['href', 'src', 'style', 'class', 'id'].includes(a)),
    ).toBe(false);
    expect(host.textContent).toContain('Trăm năm trong cõi người ta');
    expect(host.textContent).toContain('giữ chữ');
    expect(host.textContent).not.toContain('alert');
    // Only the link that stays inside the book is followable, and only by the reader.
    const links = [...host.querySelectorAll('[data-chapter]')];
    expect(links).toHaveLength(1);
    expect(links[0]!.getAttribute('data-chapter')).toBe('1');
    expect(links[0]!.getAttribute('data-fragment')).toBe('x');
    expect(host.querySelector('[data-anchor="top"]')?.textContent).toBe('Mở đầu');
  });

  it('refuses copy-protected books but allows font obfuscation', async () => {
    const enc = (alg: string) =>
      `<encryption xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><EncryptedData xmlns="http://www.w3.org/2001/04/xmlenc#"><EncryptionMethod Algorithm="${alg}"/></EncryptedData></encryption>`;
    await expect(
      openEpub(
        book({ 'META-INF/encryption.xml': enc('http://www.w3.org/2001/04/xmlenc#aes128-cbc') }),
      ),
    ).rejects.toMatchObject({ problem: 'drm' });
    await expect(
      openEpub(book({ 'META-INF/encryption.xml': enc('http://www.idpf.org/2008/embedding') })),
    ).resolves.toMatchObject({ length: 2 });
  });

  it('reports files that are not a readable EPUB', async () => {
    const junk = {
      arrayBuffer: async () => new TextEncoder().encode('not a zip'.repeat(20)).buffer,
    };
    await expect(openEpub(junk as unknown as Blob)).rejects.toBeInstanceOf(EpubError);
    await expect(openEpub(zip({ 'a.txt': 'hi' }))).rejects.toMatchObject({ problem: 'broken' });
    await expect(
      openEpub(book({ 'OPS/book.opf': OPF.replace(/<itemref[^>]*>/g, '') })),
    ).rejects.toMatchObject({ problem: 'empty' });
  });
});
