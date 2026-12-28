---
title: Building an autograd tape in C++
publish: false
project: transformer
stage: seedling
summary: Draft. Recording operations going forward so the backward pass can replay them in reverse.
---

Draft outline.

- Tape-based reverse-mode autodiff, an arena allocator, a custom tensor type.
- Validated operator by operator against NumPy with binary dump-and-compare, backward included.
- TODO: how an entry on the tape is represented, and how long the arena keeps tensors alive.
