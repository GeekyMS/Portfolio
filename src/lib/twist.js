// The 3×3 puzzle on /outside, as data. 26 cubies at integer positions, each
// carrying six sticker normals; 54 of those stickers have a color. A turn
// rotates every cubie in one layer, position and normals together. Nothing
// here knows about drawing or the camera.

// Face letter → [axis, sign]. The layer for a face is the cubies whose
// coordinate on that axis equals the sign.
export const faces = { U: [1, 1], R: [0, 1], F: [2, 1], D: [1, -1], L: [0, -1], B: [2, -1] };
export const faceKeys = Object.keys(faces);

export const vec = (i, s = 1) => [0, 1, 2].map((k) => (i === k ? s : 0));

// Rotates p about axis a by t radians.
export const rot = (p, a, t) => {
    const i = (a + 1) % 3;
    const j = (a + 2) % 3;
    const q = p.slice();
    q[i] = p[i] * Math.cos(t) - p[j] * Math.sin(t);
    q[j] = p[j] * Math.cos(t) + p[i] * Math.sin(t);
    return q;
};

export function fresh() {
    const blocks = [];
    for (let x = -1; x <= 1; x++)
        for (let y = -1; y <= 1; y++)
            for (let z = -1; z <= 1; z++) {
                const p = [x, y, z];
                if (x || y || z)
                    blocks.push({
                        p,
                        s: faceKeys.map((f) => {
                            const [a, k] = faces[f];
                            return { n: vec(a, k), color: p[a] === k ? f : null };
                        }),
                    });
            }
    return blocks;
}

// Clockwise as seen from the face is −k × π/2 about its axis; a prime move is
// the opposite.
export const angle = (m) => (-faces[m[0]][1] * (m.length > 1 ? -1 : 1) * Math.PI) / 2;
export const inverse = (m) => (m.length > 1 ? m[0] : m + "'");

export function turn(blocks, m) {
    const [a, k] = faces[m[0]];
    const t = angle(m);
    const spin = (p) => rot(p, a, t).map(Math.round);
    for (const block of blocks)
        if (block.p[a] === k) {
            block.p = spin(block.p);
            for (const s of block.s) s.n = spin(s.n);
        }
}

export const solved = (blocks) =>
    blocks.every((b) => b.s.every((s) => !s.color || s.n[faces[s.color][0]] === faces[s.color][1]));

// Twenty quarter turns, never two in a row on the same axis.
export function scramble(random = Math.random) {
    const moves = [];
    while (moves.length < 20) {
        const f = faceKeys[Math.floor(random() * 6)];
        if (moves.length && faces[moves.at(-1)[0]][0] === faces[f][0]) continue;
        moves.push(f + (random() < 0.5 ? "'" : ''));
    }
    return moves;
}
