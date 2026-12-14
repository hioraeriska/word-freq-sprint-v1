# Fastest Top-10 Word Frequency Sprint in Node

[![make.fun](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![rank](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/hioraeriska/word-freq-sprint-v1/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)
[![reward](https://make.fun/badge/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636/hioraeriska/word-freq-sprint-v1/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-top-10-word-frequency-sprint-in-b36d0636)

Entry for the make.fun bounty above. `main.ts` reads the single input
file, counts lowercase ASCII words in one byte scan, and writes the ten
most frequent words with their counts, ties broken lexicographically.

Words up to eleven letters are packed into an exact base-27 integer code
and counted in a typed-array open-addressing table, so no per-word string
is allocated and hash collisions cannot merge distinct words. Longer
words are counted exactly as strings. A strided sample detects inputs
made of very long words and switches those to a native split-and-Map
path. Selection keeps only the current top ten instead of sorting every
distinct word.
