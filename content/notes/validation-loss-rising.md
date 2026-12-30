---
title: What happened when my validation loss started increasing
publish: true
date: 2026-12-28
project: transformer
stage: seedling
summary: Validation loss bottomed out at step 3,000 and climbed for the next 1,900 steps while training loss kept falling. Overfitting, in a run I can point at.
---

My [[transformer|transformer]]'s NumPy run logged training and validation loss every 100 steps.

| Step | Training | Validation |
|---:|---:|---:|
| 0 | 4.196 | 4.174 |
| 3,000 | 1.159 | 1.508 |
| 4,900 | 0.969 | 1.602 |

Step 0 looks right. An untrained model spreading its guesses evenly over about 65 characters should score close to ln(65) ≈ 4.17, and both losses do.

## The turn at 3,000

Validation loss was at its lowest at step 3,000. After that it wandered up, not smoothly, but steadily enough: 1.53 around step 3,500, 1.58 at 4,100, 1.60 by the end. Training loss kept going down the whole time, from 1.159 to 0.969.

That's the textbook picture of overfitting, and it's a different thing to see it in your own log. The model kept getting better at the text it was trained on, and slightly worse at text it hadn't seen.

## Reading the gap

At step 3,000 the gap between the two losses is about 0.35. At 4,900 it's about 0.63. The gap growing while validation gets worse is the signal; a gap on its own just means the training data is easier for the model than data it hasn't seen.

The project page has the [[transformer|whole curve]], which you can read step by step. This note is only about what the log shows.
