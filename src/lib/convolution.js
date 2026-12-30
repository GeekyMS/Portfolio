// Gaussian blur on a small synthetic image, three ways: one 2D pass with a
// K × K kernel, and the same blur as a horizontal then a vertical 1D pass.
// Used by the separable-convolution figure. Edges clamp.

export function gaussian1d(size, sigma) {
    const r = (size - 1) / 2;
    const k = Array.from({ length: size }, (_, i) => Math.exp(-((i - r) ** 2) / (2 * sigma * sigma)));
    const sum = k.reduce((a, b) => a + b, 0);
    return k.map((x) => x / sum);
}

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

export function horizontal(img, w, h, k) {
    const r = (k.length - 1) / 2;
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let i = 0; i < k.length; i++) s += k[i] * img[y * w + clamp(x + i - r, 0, w - 1)];
            out[y * w + x] = s;
        }
    return out;
}

export function vertical(img, w, h, k) {
    const r = (k.length - 1) / 2;
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let i = 0; i < k.length; i++) s += k[i] * img[clamp(y + i - r, 0, h - 1) * w + x];
            out[y * w + x] = s;
        }
    return out;
}

// The 2D kernel is the outer product of the 1D one with itself.
export function direct(img, w, h, k) {
    const r = (k.length - 1) / 2;
    const out = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            let s = 0;
            for (let j = 0; j < k.length; j++)
                for (let i = 0; i < k.length; i++)
                    s += k[j] * k[i] * img[clamp(y + j - r, 0, h - 1) * w + clamp(x + i - r, 0, w - 1)];
            out[y * w + x] = s;
        }
    return out;
}

// A made-up test card: a few hard edges and a thin line, so the blur shows.
export function testImage(w = 48, h = 48) {
    const img = new Float64Array(w * h);
    for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
            let v = 0;
            if (x >= 6 && x < 20 && y >= 6 && y < 20) v = 1;
            if ((x - 33) ** 2 + (y - 14) ** 2 < 64) v = 0.7;
            if (y >= 28 && y < 42 && x >= 6 && x < 42 && (x + y) % 8 < 4) v = 0.85;
            if (x === 24 && y > 2 && y < 46) v = 1;
            img[y * w + x] = v;
        }
    return img;
}

export const maxAbsDiff = (a, b) => a.reduce((m, x, i) => Math.max(m, Math.abs(x - b[i])), 0);
