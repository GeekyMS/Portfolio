---
title: What implementing softmax backward taught me
publish: false
project: transformer
summary: The Jacobian of softmax is a full matrix, but you never need to build it.
---

> [!note] Draft
> This file has `publish: false`, so it shows up in `npm run dev` with a Draft label and is left out of `npm run build`. Change it to `publish: true` when it's ready.

For $p = \mathrm{softmax}(s)$, every output depends on every input:

$$
\frac{\partial p_i}{\partial s_j} = p_i\,(\delta_{ij} - p_j)
$$

Multiplying that Jacobian by the upstream gradient $g = \partial L / \partial p$ collapses to something that never builds the matrix:

$$
\frac{\partial L}{\partial s} = p \odot \left(g - \langle g, p \rangle\right)
$$

```python
def softmax_backward(p, g):
    return p * (g - (g * p).sum(axis=-1, keepdims=True))
```

Notice what it needs: `p`, the *output* of the forward pass. That's the first tensor I had to keep alive for the backward pass. More on that in [[transformer]].

TODO: what I got wrong the first time, and how the finite-difference check caught it.
