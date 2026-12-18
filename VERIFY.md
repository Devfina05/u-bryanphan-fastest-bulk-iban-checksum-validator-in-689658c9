# Verification — Single-Pass Byte-Loop IBAN Mod-97

This note records how the submitted entry was verified before submission.
It does not change the entry itself; the entry files are left byte-identical
to the previous commit.

## What the entry does

- Validates bulk IBAN strings using the ISO 13616 mod-97 checksum.
- Reads the grader input file under `/input/<id>.in` and writes results to
  `/output/<id>.out`, with a stdin/stdout fallback for local testing.
- Runs on Node 22 as plain JavaScript in a single pass over the input bytes:
  spaces are skipped, the first four characters of each line are held aside
  for the rearrangement step, and the mod-97 remainder is accumulated in
  exact-integer chunks so no floating-point rounding can occur.
- Invalid or overlong lines are skipped to the next newline and reported as
  invalid rather than aborting the whole run; single-letter lines are
  correctly reported as `XX INVALID`.

## Correctness checks performed

1. All three public examples from the kit were run through the entry and
   compared against the reference outputs:
   - `ex1-brief` — match.
   - `ex2-edges` — match.
   - `p1-practice` (95,189 lines) — match.
2. A local simulation of the grader file route (`/input` -> `/output`) was
   run and its output matched the reference output.
3. Edge cases covered by the examples include spaced IBANs, invalid
   checksums, malformed/short lines, and overlong lines.

## Benchmark notes

- Local timing used the file route, which is the route the grader uses.
- On the practice input, median wall time was about 0.30 s including Node
  startup (minimum about 0.22 s); the local machine was throttled/noisy and
  even a null entry took about 0.20 s, so these numbers are indicative only.
- The stdin/stdout fallback was slower locally and is not the graded route.

## How to re-verify locally

1. Place a kit example input at the expected `/input/<id>.in` path (or pipe
   it on stdin for the fallback route).
2. Run the entry with Node 22.
3. Diff the produced output against the kit's reference output for that
   example; all lines, including `INVALID` verdicts, must match exactly.
4. For timing, repeat the file-route run several times and take the median,
   subtracting Node startup measured with an empty entry if a pure
   processing figure is needed.

## Submission facts

- Entry fee: free ($0), verified against the live bounty listing.
- This verification commit only adds this file; no entry file was modified.
