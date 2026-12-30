---
title: Reading memory as a CPU thread versus a GPU warp
publish: false
project: kernels
stage: seedling
summary: Draft. Why the read that hurt most on the CPU is the cheap one on the GPU.
---

Draft outline.

- CPU: the naive matmul reads B down a column, 4 KB apart per step (float, N = 1024).
- GPU: neighbouring threads compute neighbouring columns, so at each k a warp reads along a row of B and the reads coalesce.
- Lab: the stride experiment.
- TODO: connect to the measured numbers without over-claiming.
