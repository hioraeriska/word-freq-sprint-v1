import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';

const inDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const names = readdirSync(inDir);
let inputName = names[0];
for (let i = 0; i < names.length; i++) {
  if (names[i].endsWith('.in')) { inputName = names[i]; break; }
}
const buf = readFileSync(inDir + '/' + inputName);
const n = buf.length;

let size = 1024;
while (size < 131072 && size * 3 < n) size <<= 1;
let mask = size - 1;
let keys = new Float64Array(size);
let starts = new Int32Array(size);
let counts = new Uint32Array(size);
let lens = new Uint8Array(size);
let slots = new Int32Array(size);
let distinct = 0;
const longCounts = new Map();
const longStarts = new Map();

function grow() {
  const oldKeys = keys, oldStarts = starts, oldCounts = counts, oldLens = lens;
  size <<= 1;
  mask = size - 1;
  keys = new Float64Array(size);
  starts = new Int32Array(size);
  counts = new Uint32Array(size);
  lens = new Uint8Array(size);
  slots = new Int32Array(size);
  let d = 0;
  for (let i = 0; i < oldKeys.length; i++) {
    const code = oldKeys[i];
    if (code === 0) continue;
    const lo = code % 4294967296;
    const hi = (code - lo) / 4294967296;
    let idx = (Math.imul(lo, 2654435761) ^ Math.imul(hi, 2246822519)) & mask;
    while (keys[idx] !== 0) idx = (idx + 1) & mask;
    keys[idx] = code;
    starts[idx] = oldStarts[i];
    counts[idx] = oldCounts[i];
    lens[idx] = oldLens[i];
    slots[d++] = idx;
  }
  distinct = d;
}

let separators = 0;
let samples = 0;
for (let p = 0; p < n; p += 997) {
  samples++;
  const c = buf[p];
  if (c < 97 || c > 122) separators++;
}
const longWords = n > 262144 && separators * 20 < samples;

let i = 0;
if (longWords) {
  const parts = buf.toString('latin1').split(/[^a-z]+/);
  for (let k = 0; k < parts.length; k++) {
    const word = parts[k];
    if (word.length === 0) continue;
    const prev = longCounts.get(word);
    if (prev === undefined) {
      longCounts.set(word, 1);
      longStarts.set(word, 0);
    } else {
      longCounts.set(word, prev + 1);
    }
  }
}
while (!longWords && i < n) {
  let c = buf[i];
  if (c < 97 || c > 122) { i++; continue; }
  const start = i;
  let code = 0;
  while (i < n) {
    c = buf[i];
    const d = c - 97;
    if (d < 0 || d > 25) break;
    code = code * 27 + d + 1;
    i++;
  }
  const len = i - start;
  if (len > 11) {
    const word = buf.toString('latin1', start, i);
    const prev = longCounts.get(word);
    if (prev === undefined) {
      longCounts.set(word, 1);
      longStarts.set(word, start);
    } else {
      longCounts.set(word, prev + 1);
    }
    continue;
  }
  const lo = code % 4294967296;
  const hi = (code - lo) / 4294967296;
  let idx = (Math.imul(lo, 2654435761) ^ Math.imul(hi, 2246822519)) & mask;
  for (;;) {
    const existing = keys[idx];
    if (existing === code) { counts[idx]++; break; }
    if (existing === 0) {
      keys[idx] = code;
      starts[idx] = start;
      counts[idx] = 1;
      lens[idx] = len;
      slots[distinct++] = idx;
      if (distinct * 10 > size * 7) grow();
      break;
    }
    idx = (idx + 1) & mask;
  }
}

const topStart = [];
const topLen = [];
const topCount = [];
const topWord = [];

function wordLess(aStart, aLen, bStart, bLen) {
  const m = aLen < bLen ? aLen : bLen;
  for (let k = 0; k < m; k++) {
    const a = buf[aStart + k];
    const b = buf[bStart + k];
    if (a !== b) return a < b;
  }
  return aLen < bLen;
}

function consider(start, len, count, word) {
  const t = topCount.length;
  if (t === 10) {
    const worstCount = topCount[9];
    if (count < worstCount) return;
    if (count === worstCount) {
      if (word !== null && topWord[9] !== null) {
        if (!(word < topWord[9])) return;
      } else if (!wordLess(start, len, topStart[9], topLen[9])) {
        return;
      }
    }
  }
  let pos = t < 10 ? t : 9;
  while (pos > 0) {
    const pc = topCount[pos - 1];
    if (pc > count) break;
    if (pc === count) {
      const pw = topWord[pos - 1];
      if (word !== null && pw !== null) {
        if (pw < word) break;
      } else if (wordLess(topStart[pos - 1], topLen[pos - 1], start, len)) {
        break;
      }
    }
    pos--;
  }
  const limit = t < 10 ? t : 9;
  for (let k = limit; k > pos; k--) {
    topStart[k] = topStart[k - 1];
    topLen[k] = topLen[k - 1];
    topCount[k] = topCount[k - 1];
    topWord[k] = topWord[k - 1];
  }
  topStart[pos] = start;
  topLen[pos] = len;
  topCount[pos] = count;
  topWord[pos] = word;
}

for (let e = 0; e < distinct; e++) {
  const idx = slots[e];
  const count = counts[idx];
  if (topCount.length === 10 && count < topCount[9]) continue;
  consider(starts[idx], lens[idx], count, null);
}
for (const [word, count] of longCounts) {
  if (topCount.length === 10 && count < topCount[9]) continue;
  consider(longStarts.get(word), word.length, count, word);
}

let out = '';
for (let k = 0; k < topCount.length; k++) {
  const word = topWord[k] !== null
    ? topWord[k]
    : buf.toString('latin1', topStart[k], topStart[k] + topLen[k]);
  out += word + ' ' + topCount[k] + '\n';
}
const outputName = inputName.endsWith('.in')
  ? inputName.slice(0, -3) + '.out'
  : inputName + '.out';
try {
  writeFileSync(outDir + '/' + outputName, out);
} catch {
  mkdirSync(outDir, { recursive: true });
  writeFileSync(outDir + '/' + outputName, out);
}
