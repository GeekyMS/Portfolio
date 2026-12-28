import { r1, rng } from '../../lib/draw';

/*
 * A GPS point dropped into a field of zone boundaries. The shapes are
 * invented; only the mechanism (EXIF coordinates, point in polygon) is real.
 */

const W = 640;
const H = 260;

// A loose Voronoi-ish tiling from seeded points, drawn as polygons by sampling.
function zones() {
    const rand = rng(301);
    const seeds = Array.from({ length: 14 }, () => [30 + rand() * (W - 60), 20 + rand() * (H - 40)]);
    const cell = 8;
    const owner = [];
    for (let y = 0; y <= H; y += cell) {
        const row = [];
        for (let x = 0; x <= W; x += cell) {
            let best = 0;
            let bd = Infinity;
            seeds.forEach(([sx, sy], k) => {
                const d = (x - sx) ** 2 + (y - sy) ** 2;
                if (d < bd) {
                    bd = d;
                    best = k;
                }
            });
            row.push(best);
        }
        owner.push(row);
    }
    // Boundaries where neighbouring samples belong to different seeds.
    let d = '';
    for (let j = 0; j < owner.length; j++) {
        for (let i = 0; i < owner[j].length; i++) {
            const x = i * cell;
            const y = j * cell;
            if (i + 1 < owner[j].length && owner[j][i] !== owner[j][i + 1]) d += `M${x + cell / 2} ${y - cell / 2}v${cell}`;
            if (j + 1 < owner.length && owner[j][i] !== owner[j + 1][i]) d += `M${x - cell / 2} ${y + cell / 2}h${cell}`;
        }
    }
    return { d, seeds, owner, cell };
}

const Z = zones();
const POINT = [r1(W * 0.58), r1(H * 0.46)];
const hit = Z.owner[Math.round(POINT[1] / Z.cell)][Math.round(POINT[0] / Z.cell)];
let hitCells = '';
Z.owner.forEach((row, j) =>
    row.forEach((k, i) => {
        if (k === hit) hitCells += `M${i * Z.cell - Z.cell / 2} ${j * Z.cell - Z.cell / 2}h${Z.cell}v${Z.cell}h${-Z.cell}Z`;
    }),
);

export default function ZoneLookup() {
    return (
        <div className="figure-frame">
            <div className="figure-bar">
                <span className="meta">EXIF GPS → zone, by point in polygon</span>
                <span className="tag-illustrative">Invented map</span>
            </div>
            <svg viewBox={`0 0 ${W} ${H}`} className="zl-svg" role="img" aria-label="A photo's GPS point falls inside one zone boundary on a map of many zones, and that zone is highlighted.">
                <defs>
                    <pattern id="zl-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="0.8" />
                    </pattern>
                </defs>
                <path d={hitCells} fill="url(#zl-hatch)" className="zl-hit" />
                <path d={Z.d} className="zl-line" />
                <rect x="0.5" y="0.5" width={W - 1} height={H - 1} className="zl-frame" />
                <g transform={`translate(${POINT[0]} ${POINT[1]})`}>
                    <circle r="5" className="zl-point" />
                    <path d="M-14 0H-8M8 0H14M0 -14V-8M0 8V14" className="zl-tick" />
                    <text x="18" y="-10" className="zl-label">
                        lat, lon from EXIF
                    </text>
                </g>
            </svg>
        </div>
    );
}
