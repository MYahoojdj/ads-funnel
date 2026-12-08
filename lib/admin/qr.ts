// Byte-mode QR Code Model 2 with level-L error correction.
// QR block tables and placement reference: Project Nayuki (MIT).
// https://github.com/nayuki/QR-Code-generator
const ecc = [0,7,10,15,20,26,18,20,24,30,18,20,24,26,30,22,24,28,30,28,28,28,28,30,30,26,28,30,30,30,30,30,30,30,30,30,30,30,30,30,30];
const blocks = [0,1,1,1,1,1,2,2,2,2,4,4,4,4,4,6,6,6,6,7,8,8,9,9,10,12,12,12,13,14,15,16,17,18,19,19,20,21,22,24,25];

function rawWords(version: number) {
  let modules = (16 * version + 128) * version + 64;
  if (version >= 2) {
    const alignments = Math.floor(version / 7) + 2;
    modules -= (25 * alignments - 10) * alignments - 55;
    if (version >= 7) modules -= 36;
  }
  return Math.floor(modules / 8);
}

function multiply(left: number, right: number) {
  let product = 0;
  for (let bit = 7; bit >= 0; bit--) {
    product = (product << 1) ^ ((product >>> 7) * 0x11d);
    if ((right >>> bit) & 1) product ^= left;
  }
  return product;
}

function errorPolynomial(degree: number) {
  const polynomial = new Uint8Array(degree);
  polynomial[degree - 1] = 1;
  let root = 1;
  for (let round = 0; round < degree; round++) {
    for (let index = 0; index < degree; index++) {
      polynomial[index] = multiply(polynomial[index], root) ^ (polynomial[index + 1] ?? 0);
    }
    root = multiply(root, 2);
  }
  return polynomial;
}

function addCorrection(data: number[], version: number) {
  const degree = ecc[version];
  const count = blocks[version];
  const shortSize = Math.floor(data.length / count);
  const shortCount = count - data.length % count;
  const polynomial = errorPolynomial(degree);
  const groups: { words: number[]; correction: Uint8Array }[] = [];
  let start = 0;
  for (let index = 0; index < count; index++) {
    const size = shortSize + Number(index >= shortCount);
    const words = data.slice(start, start += size);
    const correction = new Uint8Array(degree);
    for (const word of words) {
      const factor = word ^ correction[0];
      correction.copyWithin(0, 1);
      correction[degree - 1] = 0;
      for (let i = 0; i < degree; i++) correction[i] ^= multiply(polynomial[i], factor);
    }
    groups.push({ words, correction });
  }
  const result: number[] = [];
  for (let i = 0; i <= shortSize; i++) {
    for (const group of groups) if (i < group.words.length) result.push(group.words[i]);
  }
  for (let i = 0; i < degree; i++) for (const group of groups) result.push(group.correction[i]);
  return result;
}

function encodeData(bytes: Uint8Array, version: number) {
  const capacity = rawWords(version) - ecc[version] * blocks[version];
  const bits: number[] = [];
  const append = (value: number, count: number) => {
    for (let bit = count - 1; bit >= 0; bit--) bits.push((value >>> bit) & 1);
  };
  append(4, 4);
  append(bytes.length, version < 10 ? 8 : 16);
  for (const byte of bytes) append(byte, 8);
  append(0, Math.min(4, capacity * 8 - bits.length));
  append(0, (8 - bits.length % 8) % 8);
  const words: number[] = [];
  for (let i = 0; i < bits.length; i += 8) {
    words.push(bits.slice(i, i + 8).reduce((result, bit) => (result << 1) | bit, 0));
  }
  for (let pad = 0; words.length < capacity; pad++) words.push(pad % 2 ? 0x11 : 0xec);
  return addCorrection(words, version);
}

function format(matrix: number[][], name: number) {
  const size = matrix.length;
  const data = 8 | name;
  let remainder = data;
  for (let i = 0; i < 10; i++) remainder = (remainder << 1) ^ ((remainder >>> 9) * 0x537);
  const bits = ((data << 10) | remainder) ^ 0x5412;
  const bit = (i: number) => (bits >>> i) & 1;
  for (let i = 0; i < 6; i++) matrix[i][8] = bit(i);
  matrix[7][8] = bit(6);
  matrix[8][8] = bit(7);
  matrix[8][7] = bit(8);
  for (let i = 9; i < 15; i++) matrix[8][14 - i] = bit(i);
  for (let i = 0; i < 8; i++) matrix[8][size - 1 - i] = bit(i);
  for (let i = 8; i < 15; i++) matrix[size - 15 + i][8] = bit(i);
  matrix[size - 8][8] = 1;
}

function patterns(version: number) {
  const size = 4 * version + 17;
  const matrix: number[][] = Array.from({ length: size }, () => Array<number>(size).fill(-1));
  const square = (x: number, y: number, radius: number, isDark: (distance: number) => boolean) => {
    for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
      if (matrix[y + dy]?.[x + dx] !== undefined) matrix[y + dy][x + dx] = Number(isDark(Math.max(Math.abs(dx), Math.abs(dy))));
    }
  };
  for (let i = 0; i < size; i++) matrix[6][i] = matrix[i][6] = 1 - i % 2;
  for (const [x, y] of [[3, 3], [size - 4, 3], [3, size - 4]]) square(x, y, 4, (d) => d !== 2 && d !== 4);
  if (version > 1) {
    const count = Math.floor(version / 7) + 2;
    const spacing = version === 32 ? 26 : Math.floor((version * 8 + count * 3 + 5) / (count * 4 - 4)) * 2;
    const last = count - 1;
    const centers = Array.from({ length: count }, (_, i) => i === 0 ? 6 : size - 7 - (last - i) * spacing);
    for (let y = 0; y < count; y++) for (let x = 0; x < count; x++) {
      if ((y === 0 && (x === 0 || x === last)) || (y === last && x === 0)) continue;
      square(centers[x], centers[y], 2, (d) => d !== 1);
    }
  }
  format(matrix, 0);
  if (version >= 7) {
    let remainder = version;
    for (let i = 0; i < 12; i++) remainder = (remainder << 1) ^ ((remainder >>> 11) * 0x1f25);
    const bits = (version << 12) | remainder;
    for (let i = 0; i < 18; i++) {
      const x = size - 11 + i % 3;
      const y = Math.floor(i / 3);
      matrix[y][x] = matrix[x][y] = (bits >>> i) & 1;
    }
  }
  return matrix;
}

const masks = [
  (x: number, y: number) => (x + y) % 2,
  (_: number, y: number) => y % 2,
  (x: number) => x % 3,
  (x: number, y: number) => (x + y) % 3,
  (x: number, y: number) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x: number, y: number) => x * y % 2 + x * y % 3,
  (x: number, y: number) => (x * y % 2 + x * y % 3) % 2,
  (x: number, y: number) => ((x + y) % 2 + x * y % 3) % 2,
];

function penalty(matrix: number[][]) {
  const size = matrix.length;
  let cost = 0;
  let dark = 0;
  for (let i = 0; i < size; i++) {
    for (const line of [matrix[i], matrix.map((row) => row[i])]) {
      const value = line.join("");
      for (const run of value.match(/0{5,}|1{5,}/g) ?? []) cost += run.length - 2;
      cost += 40 * (value.match(/(?=00001011101|10111010000)/g)?.length ?? 0);
    }
    for (let j = 0; j < size; j++) {
      dark += matrix[i][j];
      if (i && j && matrix[i][j] === matrix[i - 1][j] && matrix[i][j] === matrix[i][j - 1] && matrix[i][j] === matrix[i - 1][j - 1]) cost += 3;
    }
  }
  return cost + Math.floor(Math.abs(100 * dark / (size * size) - 50) / 5) * 10;
}

export function qrSvg(url: string) {
  if (!url) return "";
  const bytes = new TextEncoder().encode(url);
  const version = ecc.findIndex((word, i) => i > 0 &&
    bytes.length * 8 + (i < 10 ? 12 : 20) <= (rawWords(i) - word * blocks[i]) * 8);
  if (version === -1) return "";
  const words = encodeData(bytes, version);
  const base = patterns(version);
  const size = base.length;
  const modules: [number, number, number][] = [];
  let bit = 0;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    for (let i = 0; i < size; i++) {
      const y = ((right + 1) & 2) === 0 ? size - 1 - i : i;
      for (let offset = 0; offset < 2; offset++) {
        const x = right - offset;
        if (base[y][x] >= 0) continue;
        modules.push([x, y, ((words[bit >>> 3] ?? 0) >>> (7 - (bit++ & 7))) & 1]);
      }
    }
  }
  let best = base;
  let bestCost = Infinity;
  masks.forEach((mask, index) => {
    const matrix = base.map((row) => [...row]);
    for (const [x, y, value] of modules) matrix[y][x] = value ^ Number(mask(x, y) === 0);
    format(matrix, index);
    const cost = penalty(matrix);
    if (cost < bestCost) { best = matrix; bestCost = cost; }
  });
  const path = best.map((row, y) => row.map((cell, x) => cell ? `M${x + 4} ${y + 4}h1v1h-1z` : "").join("")).join("");
  const dimension = size + 8;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${dimension} ${dimension}" width="${dimension * 4}" height="${dimension * 4}" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${dimension}v${dimension}H0z"/><path d="${path}"/></svg>`;
}
