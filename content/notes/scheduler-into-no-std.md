---
title: Moving a Rust scheduler into a no_std kernel
publish: false
project: minios
stage: seedling
summary: Draft. How minios-core became something both the Mac version and the kernel can build.
---

Draft outline.

- B0: the workspace split into minios-core, minios-host, minios-fat, kernel and user.
- minios-core: no std, no `unsafe`, no third-party code. Uses `alloc` (Vec, BTreeMap, Box).
- The Scheduler trait: enqueue, dequeue, pick_next, on_tick. The manager does the bookkeeping.
- TODO: what had to change to drop std, and what the kernel provides in its place.
