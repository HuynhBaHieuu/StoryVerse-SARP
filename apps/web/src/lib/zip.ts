/**
 * A small read-only ZIP reader for EPUB files, using the browser's own inflate
 * (DecompressionStream). It reads the central directory and unpacks entries on demand.
 */
export class ZipError extends Error {}

interface Entry {
  method: number;
  packed: number;
  size: number;
  offset: number;
  encrypted: boolean;
}

/** Nothing sane in an EPUB is larger than this; guards against a zip bomb. */
const MAX_ENTRY = 150 * 1024 * 1024;

export class Zip {
  private entries = new Map<string, Entry>();
  private view: DataView;

  constructor(private bytes: Uint8Array) {
    this.view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const v = this.view;
    // End-of-central-directory record: the last 22 bytes, plus an optional comment.
    let end = bytes.length - 22;
    const stop = Math.max(0, end - 0xffff);
    while (end >= stop && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < stop || end < 0) throw new ZipError('not a zip');
    const count = v.getUint16(end + 10, true);
    let at = v.getUint32(end + 16, true);
    const utf8 = new TextDecoder();
    for (let i = 0; i < count; i++) {
      if (at + 46 > bytes.length || v.getUint32(at, true) !== 0x02014b50)
        throw new ZipError('bad directory');
      const nameLen = v.getUint16(at + 28, true);
      const name = utf8.decode(bytes.subarray(at + 46, at + 46 + nameLen));
      this.entries.set(name, {
        encrypted: (v.getUint16(at + 8, true) & 1) === 1,
        method: v.getUint16(at + 10, true),
        packed: v.getUint32(at + 20, true),
        size: v.getUint32(at + 24, true),
        offset: v.getUint32(at + 42, true),
      });
      at += 46 + nameLen + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
  }

  names() {
    return [...this.entries.keys()];
  }

  has(name: string) {
    return this.entries.has(name);
  }

  /** True when any entry is protected by a zip password. */
  get encrypted() {
    return [...this.entries.values()].some((e) => e.encrypted);
  }

  async read(name: string): Promise<Uint8Array | undefined> {
    const e = this.entries.get(name);
    if (!e) return undefined;
    if (e.encrypted) throw new ZipError('encrypted');
    if (e.size > MAX_ENTRY) throw new ZipError('too large');
    const v = this.view;
    if (e.offset + 30 > this.bytes.length || v.getUint32(e.offset, true) !== 0x04034b50)
      throw new ZipError('bad entry');
    const start =
      e.offset + 30 + v.getUint16(e.offset + 26, true) + v.getUint16(e.offset + 28, true);
    const data = this.bytes.subarray(start, start + e.packed);
    if (e.method === 0) return data;
    if (e.method !== 8) throw new ZipError('unsupported compression');
    try {
      const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
      return new Uint8Array(await new Response(stream).arrayBuffer());
    } catch {
      throw new ZipError('bad data');
    }
  }
}
