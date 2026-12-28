// The 37-tile map on /outside. Layout and terrain are fixed: the same tiles
// every visit, 16 of them uncovered to start.
export const hexes = (() => {
    const cells = [];
    let n = 0;
    for (let r = -3; r <= 3; r++)
        for (let q = -3; q <= 3; q++) {
            if (Math.abs(r + q) > 3) continue;
            const id = n++;
            const h = (id * 17) % 11;
            const kind = q === 0 || (r === 2 && q === -1) ? 'water' : h < 3 ? 'forest' : h < 6 ? 'peak' : h < 9 ? 'hill' : 'house';
            cells.push({
                id,
                x: 335 + 76 * (q + r * 0.5),
                y: 198 + 44 * r,
                kind,
                startsSeen: (Math.abs(q) <= 1 && Math.abs(r) <= 1) || id % 4 === 1,
            });
        }
    return cells;
})();
export const CENTER_HEX = 18;
