import { readFileSync, writeFileSync, readdirSync } from "node:fs";

const table = new Int8Array(256).fill(-1);
for (let i = 0; i < 10; i++) table[48 + i] = i;
for (let i = 0; i < 26; i++) {
  table[65 + i] = 10 + i;
  table[97 + i] = 10 + i;
}

function run(buf) {
  const n = buf.length;
  const out = Buffer.allocUnsafe(n * 11 + 64);
  let o = 0;
  let i = 0;
  while (i < n) {
    let pos = 0;
    let valid = 1;
    let acc = 0;
    let c1 = 88;
    let c2 = 88;
    let f0 = 0;
    let f1 = 0;
    let f2 = 0;
    let f3 = 0;
    while (i < n) {
      const b = buf[i++];
      if (b === 10) break;
      if (b === 32) continue;
      const v = table[b];
      if (pos < 4) {
        if (pos === 0) {
          f0 = v;
          if (v >= 10) c1 = b & 223;
          else valid = 0;
        } else if (pos === 1) {
          f1 = v;
          if (v >= 10 && valid) c2 = b & 223;
          else {
            valid = 0;
            c1 = 88;
            c2 = 88;
          }
        } else if (pos === 2) {
          f2 = v;
          if (v < 0 || v > 9) valid = 0;
        } else {
          f3 = v;
          if (v < 0 || v > 9) valid = 0;
        }
      } else if (valid) {
        if (v < 0) valid = 0;
        else if (v > 9) {
          if (acc > 90000000000000) acc %= 97;
          acc = acc * 100 + v;
        } else {
          if (acc > 900000000000000) acc %= 97;
          acc = acc * 10 + v;
        }
      }
      pos++;
      if (!valid && pos >= 2) {
        const nl = buf.indexOf(10, i);
        i = nl < 0 ? n : nl + 1;
        break;
      }
      if (pos > 34) {
        valid = 0;
        const nl = buf.indexOf(10, i);
        i = nl < 0 ? n : nl + 1;
        break;
      }
    }
    if (valid && pos >= 15) {
      acc %= 97;
      acc = acc * 100 + f0;
      acc = acc * 100 + f1;
      acc = acc * 10 + f2;
      acc = acc * 10 + f3;
      valid = acc % 97 === 1 ? 1 : 0;
    } else {
      valid = 0;
    }
    if (pos < 2) {
      c1 = 88;
      c2 = 88;
    }
    out[o++] = c1;
    out[o++] = c2;
    out[o++] = 32;
    if (valid) {
      out[o++] = 86;
      out[o++] = 65;
      out[o++] = 76;
      out[o++] = 73;
      out[o++] = 68;
    } else {
      out[o++] = 73;
      out[o++] = 78;
      out[o++] = 86;
      out[o++] = 65;
      out[o++] = 76;
      out[o++] = 73;
      out[o++] = 68;
    }
    out[o++] = 10;
  }
  return out.subarray(0, o);
}

let names = [];
try {
  names = readdirSync("/input");
} catch {}
if (names.length) {
  const name = names[0];
  const stem = name.endsWith(".in") ? name.slice(0, -3) : name;
  writeFileSync("/output/" + stem + ".out", run(readFileSync("/input/" + name)));
} else {
  process.stdout.write(run(readFileSync(0)));
}
