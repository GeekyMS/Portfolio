---
title: Comparing NumPy and C++ over 5,000 training updates
publish: true
date: 2026-12-28
project: transformer
stage: growing
summary: The C++ run finished 1.67× faster than NumPy. That compares two whole pipelines, and I'm careful not to read it as "C++ is 1.67× faster".
---

Both versions of my [[transformer|transformer]] ran the full 5,000 training updates, evaluating validation loss every 100 updates and generating text and writing a checkpoint every 500.

| | Precision | Timed loop | Per update | Step 4,900 train / val |
|---|---|---:|---:|---:|
| NumPy + OpenBLAS | float64 | 64,807.8 s (18h 00m) | 12.9616 s | 0.9687 / 1.6022 |
| C++ + OpenBLAS | float32 | 38,770.6 s (10h 46m) | 7.7541 s | 0.9761 / 1.6144 |

64,807.8 / 38,770.6 = 1.67×. That's 40.2% less time, or 26,037.2 s, about 7 hours 14 minutes saved.

## What the timer includes

All 5,000 updates, plus the periodic validation, text generation and checkpoint writes. Setup, compilation, queue time and the final sample after training are outside it.

## What it doesn't show

The two runs differ in more than the language:

- **Precision.** C++ trained in float32, NumPy in float64. Half the bytes per number means less memory traffic, separate from anything the language does.
- **Generation.** The text generation inside the timed loop isn't identical between the two.
- **BLAS builds.** Both used OpenBLAS, but not the same build.
- **Machines.** They ran on separate allocations of a shared cluster node.

So this measures my two implementations as complete pipelines. That's the question I had: how long does a full run take each way? It isn't evidence that switching languages alone makes training 1.67× faster, and these runs weren't set up to split the 1.67× between those causes.

## The losses

Both ended in nearly the same place, which is what I'd hope for from two implementations of the same model. This is separate from the [[transformer|first-update benchmark]], where swapping my OpenMP matrix multiply for OpenBLAS took one update from 175.585 s to 9.435 s.
