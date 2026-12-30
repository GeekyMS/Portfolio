---
title: Getting a Rust kernel to boot in QEMU
publish: false
project: minios
stage: seedling
summary: Draft. Milestone B1 of MiniOS.
---

Draft outline. Only facts from the MiniOS repository so far; the story is still to write.

- B1: boot on the emulated Pi 3 and Pi 4, print over serial, stop on a crash.
- Target: `aarch64-unknown-none-softfloat`, run with `qemu-system-aarch64`.
- `cargo kernel` for the Pi 3, `MINIOS_MACHINE=raspi4b cargo kernel --features pi4` for the Pi 4.
- TODO: what was hard, what the first serial output was, what "stop on a crash" means here.
