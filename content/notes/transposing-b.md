---
title: Why transposing B changed my CPU kernel
publish: true
project: kernels
stage: growing
summary: Same multiplications, same additions. I only changed the direction the inner loop walks through B, and the kernel got 1.54× faster.
---

At N = 1024 my naive matrix multiply ran at 2.21 GFLOP/s on a single thread. In its textbook form, the inner loop is a dot product between a row of A and a column of B:

```cpp
for (int i = 0; i < N; i++)
  for (int j = 0; j < N; j++)
    for (int k = 0; k < N; k++)
      C[i][j] += A[i][k] * B[k][j];
```

A is read along a row, which is how it sits in memory. B is read down a column: `B[0][j]`, `B[1][j]`, `B[2][j]`. In a row-major array those elements are N floats apart, so every step of `k` lands on a different cache line, and most of each line it pulls in goes unused.

So I transposed B once, up front, and read the copy along its rows:

```cpp
// BT[j][k] == B[k][j]
C[i][j] += A[i][k] * BT[j][k];
```

Nothing about the arithmetic changed. That alone made it 1.54× faster. I hadn't touched CUDA yet.

Blocking the loops into tiles small enough to stay in L1 took it to 6.26 GFLOP/s, 2.83× over the naive version. The full table is on [[benchmarks|the benchmarks page]].

The strangest part came later, on the GPU. The column walk that cost me so much here was fine there, because neighboring threads in a warp read neighboring elements of the same row of B, and the hardware merges those reads into one transaction. [[stride|The stride experiment]] in the Lab draws out what "neighboring" has to mean for that to work.
