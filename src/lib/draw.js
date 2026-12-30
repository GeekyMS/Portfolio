// Shared drawing helpers for the illustrations. Everything is deterministic:
// the same seed always produces the same drawing, on the server and in the browser.

export const rng = (seed) => () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export const r1 = (n) => Math.round(n * 10) / 10;
export const pts = (list) => list.map(([x, y]) => `${r1(x)},${r1(y)}`).join(' ');

const inside = (x, y, poly) => {
    let hit = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
        const [xi, yi] = poly[i];
        const [xj, yj] = poly[j];
        if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
    }
    return hit;
};

// Stippling as a single path: each dot is "M x y h0", drawn with a round cap.
// `weight(x, y)` in [0, 1] thins the dots out, like light falling across a surface.
export function stipple(poly, { count, seed = 1, weight = () => 1 }) {
    const rand = rng(seed);
    const xs = poly.map((p) => p[0]);
    const ys = poly.map((p) => p[1]);
    const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
    let d = '';
    let placed = 0;
    for (let tries = 0; placed < count && tries < count * 8; tries++) {
        const x = x0 + rand() * (x1 - x0);
        const y = y0 + rand() * (y1 - y0);
        if (!inside(x, y, poly) || rand() > weight(x, y)) continue;
        d += `M${r1(x)} ${r1(y)}h0`;
        placed++;
    }
    return d;
}

export const clamp01 = (v) => Math.min(1, Math.max(0, v));
export const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
export const span = (t, a, b) => clamp01((t - a) / (b - a));
