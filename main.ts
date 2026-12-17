// Bulk IBAN checksum validator (ISO 13616 mod-97), Node.js standard library only.
//
// Graded runs: read the single /input/<id>.in file, write /output/<id>.out.
// Run by hand (no /input directory): read stdin, write stdout.
//
// The whole input is walked once, byte by byte. A 256-entry table gives each
// byte its numeric value (digits 0-9, letters 10-35 in either case) or -1 for
// anything else, so spaces are dropped and case is folded without ever
// building a string for a line. The first four characters of a line are held
// aside; the rest stream into an exact-integer accumulator (x10 per digit,
// x100 per letter) that is reduced mod 97 only when it grows large, and the
// held four are folded in at the end of the line -- that is the rearrangement
// the checksum requires. A line that is already known to be invalid (bad
// character, letter among the check digits, more than 34 characters) is
// skipped straight to its newline with a native memchr. Answers are emitted
// byte by byte into a preallocated buffer and written out in one write.

import { readFileSync, writeFileSync, readdirSync, mkdirSync } from 'node:fs';

let data = null;
let outPath = null;
try {
  for (const name of readdirSync('/input')) {
    if (name.endsWith('.in')) {
      data = readFileSync('/input/' + name);
      outPath = '/output/' + name.slice(0, -3) + '.out';
      break;
    }
  }
} catch {
  // No /input directory: fall through to stdin.
}
if (data === null) data = readFileSync(0);

const table = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) table[48 + i] = i; // '0'-'9'
for (let i = 0; i < 26; i++) {
  table[65 + i] = 10 + i; // 'A'-'Z'
  table[97 + i] = 10 + i; // 'a'-'z'
}

const n = data.length;
// Worst case every input byte is a newline answering "XX INVALID\n" (11 bytes).
const out = Buffer.allocUnsafe(11 * (n + 1));
let o = 0;

// Per-line state.
let count = 0; // non-space characters seen on this line
let bad = false; // line already known invalid
let started = false; // any byte seen since the last newline
let first = 88; // upper-cased first letter byte, 'X' until known
let cc0 = 88; // 'X'
let cc1 = 88; // 'X'
let h0 = 0; // values of the first four characters, folded in at line end
let h1 = 0;
let h2 = 0;
let h3 = 0;
let acc = 0; // running number for characters from the fifth onward

function finishLine() {
  let valid = false;
  if (!bad && count >= 15) {
    // count <= 34 is guaranteed: a 35th character marks the line bad.
    let r = acc % 97;
    r = (r * 100 + h0) % 97;
    r = (r * 100 + h1) % 97;
    r = (r * 10 + h2) % 97;
    r = (r * 10 + h3) % 97;
    valid = r === 1;
  }
  out[o++] = cc0;
  out[o++] = cc1;
  out[o++] = 32; // ' '
  if (valid) {
    out[o++] = 86; // V
    out[o++] = 65; // A
    out[o++] = 76; // L
    out[o++] = 73; // I
    out[o++] = 68; // D
  } else {
    out[o++] = 73; // I
    out[o++] = 78; // N
    out[o++] = 86; // V
    out[o++] = 65; // A
    out[o++] = 76; // L
    out[o++] = 73; // I
    out[o++] = 68; // D
  }
  out[o++] = 10; // '\n'
  count = 0;
  bad = false;
  started = false;
  cc0 = 88;
  cc1 = 88;
  acc = 0;
}

for (let i = 0; i < n; i++) {
  const b = data[i];
  if (b === 10) {
    finishLine();
    continue;
  }
  started = true;
  if (b === 32) continue; // spaces are stripped wherever they appear

  const v = table[b];
  if (v < 0) {
    // Punctuation or a non-ASCII byte: invalid, answer already decided.
    bad = true;
    const j = data.indexOf(10, i);
    i = j === -1 ? n : j - 1;
    continue;
  }

  if (count >= 4) {
    acc = v < 10 ? acc * 10 + v : acc * 100 + v;
    if (acc > 8e13) acc %= 97; // keep acc * 100 exact (< 2^53)
    if (++count > 34) {
      bad = true;
      const j = data.indexOf(10, i);
      i = j === -1 ? n : j - 1;
    }
    continue;
  }

  // One of the first four characters.
  if (count === 0) {
    if (v < 10) {
      bad = true; // digit first: fewer than 2 leading letters, XX INVALID
      const j = data.indexOf(10, i);
      i = j === -1 ? n : j - 1;
      continue;
    }
    first = b & 223; // upper-case the letter byte
    h0 = v;
  } else if (count === 1) {
    if (v < 10) {
      bad = true; // digit second: XX INVALID
      const j = data.indexOf(10, i);
      i = j === -1 ? n : j - 1;
      continue;
    }
    cc0 = first;
    cc1 = b & 223;
    h1 = v;
  } else if (count === 2) {
    if (v >= 10) {
      bad = true; // letter among the check digits
      const j = data.indexOf(10, i);
      i = j === -1 ? n : j - 1;
      continue;
    }
    h2 = v;
  } else {
    if (v >= 10) {
      bad = true;
      const j = data.indexOf(10, i);
      i = j === -1 ? n : j - 1;
      continue;
    }
    h3 = v;
  }
  count++;
}
if (started) finishLine(); // last line without a trailing newline

const result = out.subarray(0, o);
if (outPath !== null) {
  try {
    writeFileSync(outPath, result);
  } catch {
    mkdirSync('/output', { recursive: true });
    writeFileSync(outPath, result);
  }
} else {
  writeFileSync(1, result);
}
