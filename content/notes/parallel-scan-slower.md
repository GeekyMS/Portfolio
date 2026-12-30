---
title: Why my parallel prefix scan was slower
publish: true
date: 2026-12-28
project: kernels
stage: growing
summary: Blelloch's scan has a logarithmic span. On my CPU it lost to a plain loop at a million elements and at a hundred million.
---

I expected the parallel scan to start winning once the array got large enough. At a million elements, it was more than four times slower. At a hundred million, it was still losing.

| Elements | Sequential | Blelloch (threads) | `std::inclusive_scan` |
|---|---:|---:|---:|
| 1 million | 1.34 ms | 6.07 ms | 1.95 ms |
| 100 million | 84.08 ms | 311.52 ms | 73.01 ms |

Built with `-O2 -pthread`, threads from `std::thread`. All three agreed on the answer. The sequential and Blelloch results differed by about 1.5 × 10⁻⁵ at N = 1024, because Blelloch adds the same floats in a tree instead of left to right, and float addition isn't associative.

## The argument for Blelloch

A sequential scan is one long chain: element *i* needs element *i* − 1. Blelloch breaks the chain into a tree. An upsweep builds partial sums, the root is cleared, and a downsweep pushes prefixes back down. The number of rounds grows with log N instead of N. On paper that's the whole point.

## Why it lost here

Two costs, and neither shrinks as N grows.

**Threads.** Each level of the tree depends on the one before it, so the threads for level *d* have to finish before level *d* + 1 starts. My version created and joined threads at every level of both sweeps. At a hundred million elements that's about 54 level passes, each one creating and joining OS threads, and the levels near the root only have a handful of additions to share out.

**Memory.** The early levels touch neighbouring elements. Near the root, the strides approach N and jump across the whole array. It's the same problem as reading a matrix down a column. The sequential loop is one linear pass that the cache and the prefetcher handle well.

`std::inclusive_scan` roughly tied the loop: a little slower at a million, a little faster at a hundred million.

## What I took from it

A shorter span only turns into wall-clock time when synchronization and scattered memory access are cheap. On a CPU they aren't. Two things I think would help, and haven't tried: run the small levels on one thread, and keep a pool of threads alive across all the levels instead of creating them every time.

The [[scan|Lab]] steps through both scans on eight numbers, and the [[kernels|kernels project]] has the rest of the context.
