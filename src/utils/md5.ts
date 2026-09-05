/**
 * MD5（RFC 1321）紧凑实现。
 *
 * 仅用于生成 Gravatar 头像 URL（Gravatar 要求对标识做 MD5），
 * 不用于任何密码或安全用途，请勿在业务安全场景使用。
 */

const rotl = (v: number, s: number): number => (v << s) | (v >>> (32 - s));

const add32 = (x: number, y: number): number => {
  const lsw = (x & 0xffff) + (y & 0xffff);
  const msw = (x >> 16) + (y >> 16) + (lsw >> 16);
  return (msw << 16) | (lsw & 0xffff);
};

const wordHex = (w: number): string => {
  const bytes = new Uint8Array(4);
  for (let i = 0; i < 4; i += 1) bytes[i] = (w >>> (8 * i)) & 0xff;
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

const K: number[] = Array.from({ length: 64 }, (_, i) =>
  Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0,
);

const SHIFT = [
  7, 12, 17, 22,
  5, 9, 14, 20,
  4, 11, 16, 23,
  6, 10, 15, 21,
];

const toWords = (chunk: number[]): number[] => {
  const words: number[] = new Array(16);
  for (let i = 0; i < 16; i += 1) {
    words[i] =
      chunk[i * 4] |
      (chunk[i * 4 + 1] << 8) |
      (chunk[i * 4 + 2] << 16) |
      (chunk[i * 4 + 3] << 24);
  }
  return words;
};

export function md5Hex(input: string): string {
  const bytes = Array.from(new TextEncoder().encode(String(input)));
  const bitLen = bytes.length * 8;

  const padded = [...bytes, 0x80];
  while (padded.length % 64 !== 56) padded.push(0);
  for (let i = 0; i < 8; i += 1) {
    padded.push(Math.floor(bitLen / 2 ** (8 * i)) % 256);
  }

  let a0 = 0x67452301;
  let b0 = 0xefcdab89;
  let c0 = 0x98badcfe;
  let d0 = 0x10325476;

  for (let offset = 0; offset < padded.length; offset += 64) {
    const m = toWords(padded.slice(offset, offset + 64));
    let a = a0;
    let b = b0;
    let c = c0;
    let d = d0;

    for (let i = 0; i < 64; i += 1) {
      let f: number;
      let g: number;
      if (i < 16) {
        f = (b & c) | (~b & d);
        g = i;
      } else if (i < 32) {
        f = (d & b) | (~d & c);
        g = (5 * i + 1) % 16;
      } else if (i < 48) {
        f = b ^ c ^ d;
        g = (3 * i + 5) % 16;
      } else {
        f = c ^ (b | ~d);
        g = (7 * i) % 16;
      }

      const roundShift = SHIFT[Math.floor(i / 16) * 4 + (i % 4)];
      const tmp = d;
      d = c;
      c = b;
      b = add32(b, rotl(add32(add32(a, f), add32(K[i], m[g])), roundShift));
      a = tmp;
    }

    a0 = add32(a0, a);
    b0 = add32(b0, b);
    c0 = add32(c0, c);
    d0 = add32(d0, d);
  }

  return [a0, b0, c0, d0].map((w) => wordHex(w >>> 0)).join('');
}
