// FNV-1a, 32 bits, over UTF-8 bytes. Gives the same id in Node and in every browser.

const encoder = new TextEncoder();

export function fnv1a(text) {
  let hash = 0x811c9dc5;
  for (const byte of encoder.encode(text)) {
    hash ^= byte;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
