# Strategy

The input is processed as raw bytes in a single left-to-right pass; no line
is ever turned into a string.

- **Byte table.** A 256-entry `Int8Array` maps each byte to its checksum
  value — digits to 0–9, letters of either case to 10–35 — or to -1 for
  anything else (punctuation, non-ASCII bytes). Space bytes are skipped in
  place, which strips grouping spaces wherever they occur, and the value
  ranges double as the character-class checks: a value below 10 is a digit,
  10 or above is a letter.
- **Head held aside.** The first four characters are validated against the
  pattern (two letters, then two check digits) and their values stored. The
  country code for the answer is taken from the first two letters,
  upper-cased by clearing one bit; if either is not an ASCII letter the
  answer is fixed as `XX INVALID`.
- **Chunked accumulator.** Characters from the fifth onward stream into one
  number: ×10 plus the value for a digit, ×100 plus the value for a letter
  (letters expand to two decimal digits). The accumulator is reduced mod 97
  only once it passes 8×10^13, so every intermediate stays an exact integer
  below 2^53 while the expensive modulo runs only a couple of times per
  line. At the newline the four held characters are folded in last — exactly
  the move-first-four-to-the-end rearrangement — and the line is valid when
  the final remainder is 1 and the length is 15–34.
- **Early exit per line.** As soon as a line cannot become valid (bad byte,
  letter among the check digits, a 35th character, a digit in the first two
  positions) the rest of the line is skipped with `Buffer.indexOf` for the
  newline, a native memchr, since the answer is already decided.
- **One output buffer.** Answers are written byte by byte into a
  preallocated buffer sized for the worst case (every input byte a newline
  answering `XX INVALID`), then flushed with a single `writeFileSync` to
  `/output/<id>.out`, or to stdout when there is no `/input` directory.
