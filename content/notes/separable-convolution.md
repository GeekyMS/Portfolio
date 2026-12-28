---
title: What separable convolution actually saves
publish: true
date: 2026-12-28
project: kernels
stage: seedling
summary: 225 taps per pixel become 30, which is 7.5× less arithmetic. The measured speedup was 16.3×. Those are different kinds of number.
---

A 15 × 15 Gaussian blur, done directly, reads 225 input pixels for every output pixel, and does a multiply-add for each.

A Gaussian kernel is separable: the 2D kernel is the outer product of a 1D Gaussian with itself. So you can blur every row with the 15-tap 1D kernel, then blur every column of the result, and get the same image. Each pass reads 15 pixels per output, so the total is 15 + 15 = 30 taps.

## The arithmetic

225 / 30 = 7.5. That's the saving on paper, and it grows with the kernel: a K × K kernel costs K² direct and 2K separable.

## The measurement

On a 1024 × 1024 image, my separable version took 11.64 ms and ran 16.3× faster than direct 2D convolution.

Those two numbers don't have to agree, and they don't. 7.5× is a count of operations. 16.3× is a timing, and timings also depend on how each version walks through memory, how much of its working set stays in cache, and what the compiler does with each loop. This note doesn't try to split the difference between those. The point is only that the measured gap was bigger than the operation count alone predicts.

## Same image, two ways

In exact arithmetic the two methods give the same result. In floating point they differ by rounding, because the sums happen in a different order. The [[separable|Lab version]] computes both on a small test image and shows the largest difference.
