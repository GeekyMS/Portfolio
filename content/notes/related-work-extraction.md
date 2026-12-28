---
title: Extracting related work from inconsistently formatted PDFs
publish: true
date: 2026-12-28
project: scribe
stage: seedling
summary: A model can always return something that reads like a related-work section. The hard part is checking that it's really in the paper, and that it stops in the right place.
---

[[scribe|Project Scribe]] started from a narrow job: given an academic PDF, pull out its related-work section.

## Where that gets hard

- **Two columns.** The section often starts in one column and ends in the next, and plain text extraction doesn't always keep the reading order.
- **Headings.** "Related Work", "Background", "Prior Work", or a numbered heading with no words a search would catch.
- **No section at all.** Some papers fold related work into the introduction.

## Single-shot didn't tell me when it was wrong

The first approach handed the paper to a model and took what came back. The trouble is that a model asked for a related-work section will return something that reads like one. Without checking, you can't tell a correct extraction from a plausible one.

## Propose, then prove it

The current pipeline splits the job:

1. An **extractor** reads the text in sliding windows and proposes a short start snippet and end snippet.
2. A deterministic **gate** looks for those snippets in the PDF's actual text blocks and records their bounding boxes. If a snippet isn't there, the attempt stops.
3. If the gate passes, a **verifier** checks that the extracted region is the right section and that nothing from neighbouring sections came along.
4. If the gate fails, an **error-analysis** step works out why.
5. Either way, what went wrong becomes correction context for the next attempt, up to three in total.

The stage that decides whether a boundary is real is plain code. A snippet is either in the text blocks or it isn't.

The [[extraction|Lab]] walks a made-up two-column paper through that loop. In the related ML4Ed research, using Docling and grounded boundary checks moved correct extractions from 16 to 19 of 25 papers; that's on the [[ml4ed|ML4Ed page]].
