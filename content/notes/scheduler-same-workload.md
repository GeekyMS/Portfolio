---
title: FIFO, Round Robin and CFS running the same workload
publish: true
date: 2026-12-28
project: minios
stage: growing
summary: Four processes, three schedulers, one simulated CPU. Every policy finished at 65 ms. What changed was who waited.
---

Once [[minios|MiniOS]] had three schedulers behind the same interface, the obvious experiment was to give them all the same work and compare.

The workload: four processes arriving at time zero, needing 30, 10, 20 and 5 ms of CPU. The simulator ticks every millisecond. Round Robin gets a 10 ms slice; CFS gets a 20 ms target latency and a 2 ms minimum slice.

| Policy | Avg wait | Avg turnaround | Avg response | Finish | Preemptions |
|---|---:|---:|---:|---:|---:|
| FIFO | 32 ms | 48 ms | 32 ms | 65 ms | 0 |
| Round Robin | 27 ms | 43 ms | 15 ms | 65 ms | 3 |
| CFS | 26 ms | 43 ms | 7 ms | 65 ms | 6 |

## The same finish time

All three finish at 65 ms, which is just the sum of the bursts. The simulated CPU is never idle, so there's no schedule that does the work sooner. A scheduler here can only reorder it.

## What the order did

FIFO runs A for 30 ms before anyone else gets a turn, so D, the shortest job, waits 60 ms to start. Round Robin cuts A off at 10 ms and cycles, which brings the average response down to 15 ms; D still waits 30 ms for its first slice. CFS divides its 20 ms target latency between the four runnable processes, so each gets 5 ms at first and everyone has run by 15 ms. Average response: 7 ms.

The price is preemptions: none for FIFO, three for Round Robin, six for CFS. In the simulator a preemption costs nothing. With real child processes, each one cost two signals, one to stop the process and one to resume it, so slice length starts to matter.

## What it doesn't say

It's one workload with no I/O and every process arriving at once. It isn't a ranking of schedulers. A workload with long-running batch jobs and nothing interactive would care about different numbers.

You can run the same experiment, one millisecond at a time, in the [[scheduler|Lab]]. It runs a port of the MiniOS scheduling core and reproduces this table.
