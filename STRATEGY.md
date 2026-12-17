# Strategy

One pass over the raw input bytes. A 256-entry table maps each byte to its
digit value (0-9), letter value (10-35, either case), or invalid. Spaces are
skipped in place, so no line is ever materialised as a string. The first four
characters are held aside while the rest of the line streams into an exact
integer accumulator (times 10 per digit, times 100 per letter), reduced mod 97
only when it nears the safe-integer limit; the held four characters are folded
in at end of line. Lines already known invalid, or longer than 34 characters,
skip straight to the next newline. Answers are written byte by byte into a
preallocated buffer and flushed with a single write.
