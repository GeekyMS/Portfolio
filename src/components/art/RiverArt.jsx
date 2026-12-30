import { r1, rng } from '../../lib/draw';

// A topographic drawing of an invented river valley. No real place: the terrain
// is a seeded height field, contoured with marching squares.

const NX = 97;
const NY = 55;
const LEVELS = 15;

const riverY = (x) => 0.56 + 0.13 * Math.sin(Math.PI * 2 * (x * 0.95 + 0.08)) + 0.045 * Math.sin(Math.PI * 2 * x * 2.6 + 1.1);
const riverW = (x) => 0.018 + 0.007 * Math.sin(Math.PI * 2 * x * 1.7 + 0.4);

function heightField() {
    const rand = rng(1907);
    const hills = Array.from({ length: 9 }, () => ({
        x: rand(),
        y: rand() < 0.5 ? rand() * 0.38 : 0.72 + rand() * 0.3,
        s: 0.08 + rand() * 0.16,
        a: 0.18 + rand() * 0.38,
    }));
    const f = new Float64Array(NX * NY);
    for (let j = 0; j < NY; j++) {
        for (let i = 0; i < NX; i++) {
            const x = i / (NX - 1);
            const y = j / (NY - 1);
            let h = 1.25 * Math.abs(y - riverY(x)) ** 0.9;
            for (const k of hills) h += k.a * Math.exp(-((x - k.x) ** 2 + ((y - k.y) * 1.25) ** 2) / (k.s * k.s));
            f[j * NX + i] = h;
        }
    }
    return f;
}

// Marching squares, then segments chained into polylines to keep the path short.
function contour(f, level, w, h) {
    const sx = w / (NX - 1);
    const sy = h / (NY - 1);
    const segs = [];
    const lerp = (a, b, va, vb) => a + ((level - va) / (vb - va)) * (b - a);
    for (let j = 0; j < NY - 1; j++) {
        for (let i = 0; i < NX - 1; i++) {
            const v0 = f[j * NX + i];
            const v1 = f[j * NX + i + 1];
            const v2 = f[(j + 1) * NX + i + 1];
            const v3 = f[(j + 1) * NX + i];
            const c = (v0 > level ? 8 : 0) | (v1 > level ? 4 : 0) | (v2 > level ? 2 : 0) | (v3 > level ? 1 : 0);
            if (c === 0 || c === 15) continue;
            const x = i * sx;
            const y = j * sy;
            const top = [lerp(x, x + sx, v0, v1), y];
            const right = [x + sx, lerp(y, y + sy, v1, v2)];
            const bottom = [lerp(x, x + sx, v3, v2), y + sy];
            const left = [x, lerp(y, y + sy, v0, v3)];
            const table = {
                1: [[left, bottom]], 2: [[bottom, right]], 3: [[left, right]], 4: [[top, right]],
                5: [[left, top], [bottom, right]], 6: [[top, bottom]], 7: [[left, top]], 8: [[left, top]],
                9: [[top, bottom]], 10: [[left, bottom], [top, right]], 11: [[top, right]], 12: [[left, right]],
                13: [[bottom, right]], 14: [[left, bottom]],
            };
            for (const s of table[c]) segs.push(s);
        }
    }
    const key = (p) => `${r1(p[0])},${r1(p[1])}`;
    const ends = new Map();
    segs.forEach((s, idx) => {
        for (const p of s) {
            const k = key(p);
            if (!ends.has(k)) ends.set(k, []);
            ends.get(k).push(idx);
        }
    });
    const used = new Uint8Array(segs.length);
    let d = '';
    for (let start = 0; start < segs.length; start++) {
        if (used[start]) continue;
        used[start] = 1;
        const line = [segs[start][0], segs[start][1]];
        for (const forward of [true, false]) {
            for (;;) {
                const tip = forward ? line[line.length - 1] : line[0];
                const next = (ends.get(key(tip)) || []).find((n) => !used[n]);
                if (next === undefined) break;
                used[next] = 1;
                const [a, b] = segs[next];
                const other = key(a) === key(tip) ? b : a;
                if (forward) line.push(other);
                else line.unshift(other);
            }
        }
        d += `M${r1(line[0][0])} ${r1(line[0][1])}L` + line.slice(1).map((p) => `${r1(p[0])} ${r1(p[1])}`).join(' ');
    }
    return d;
}

let cache = null;
function build(w, h) {
    const f = heightField();
    const levels = Array.from({ length: LEVELS }, (_, k) => 0.07 + k * 0.075);
    const lines = levels.map((lv, k) => ({ d: contour(f, lv, w, h), index: k % 5 === 4 }));

    const bankA = [];
    const bankB = [];
    for (let i = 0; i <= 120; i++) {
        const x = i / 120;
        const y = riverY(x);
        const ww = riverW(x);
        bankA.push([x * w, (y - ww) * h]);
        bankB.push([x * w, (y + ww) * h]);
    }
    const toPath = (arr) => arr.map((p, i) => `${i ? 'L' : 'M'}${r1(p[0])} ${r1(p[1])}`).join('');
    const water = toPath(bankA) + bankB.slice().reverse().map((p) => `L${r1(p[0])} ${r1(p[1])}`).join('') + 'Z';

    // Stippling on the low ground beside the river.
    const rand = rng(52);
    let dots = '';
    for (let n = 0, tries = 0; n < 700 && tries < 9000; tries++) {
        const x = rand();
        const y = rand();
        const dist = Math.abs(y - riverY(x));
        if (dist < riverW(x) + 0.012) continue;
        if (rand() > Math.exp(-dist / 0.06)) continue;
        dots += `M${r1(x * w)} ${r1(y * h)}h0`;
        n++;
    }

    const siteX = 0.63;
    const site = [siteX * w, (riverY(siteX) - riverW(siteX) - 0.07) * h];
    return { lines, water, banks: [toPath(bankA), toPath(bankB)], dots, site };
}

export default function RiverArt({ variant = 'large', title }) {
    const w = 960;
    const h = 540;
    cache ??= build(w, h);
    const { lines, water, banks, dots, site } = cache;
    const glyph = variant === 'glyph';

    return (
        <svg viewBox={glyph ? '300 120 360 270' : `0 0 ${w} ${h}`} className="art art-river" role="img" aria-label={title || 'Topographic drawing of a river valley'} preserveAspectRatio="xMidYMid slice">
            <defs>
                <pattern id="river-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(8)">
                    <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="currentColor" strokeWidth="0.8" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            {!glyph && <path d={dots} className="art-dots" />}
            {lines.map((l, k) => (
                <path key={k} d={l.d} className={l.index ? 'art-line art-line-index' : 'art-line'} />
            ))}
            <path d={water} className="art-water" />
            <path d={water} fill="url(#river-hatch)" className="art-water-hatch" />
            {banks.map((d, k) => (
                <path key={k} d={d} className="art-bank" />
            ))}
            {!glyph && (
                <g className="art-site" transform={`translate(${r1(site[0])} ${r1(site[1])})`}>
                    <rect x="-17" y="-13" width="34" height="26" className="art-site-frame" />
                    <path d="M-28 0H-21M21 0H28M0 -24V-17M0 17V24" className="art-site-tick" />
                    <circle r="3.2" className="art-site-dot" />
                    <text x="34" y="-18" className="art-label">1 of ~100,000</text>
                </g>
            )}
            {glyph && <circle cx={r1(site[0])} cy={r1(site[1])} r="9" className="art-site-dot" />}
            {!glyph && <Graticule w={w} h={h} />}
        </svg>
    );
}

function Graticule({ w, h }) {
    let d = '';
    for (let x = 60; x < w; x += 120) d += `M${x} 0V8M${x} ${h}V${h - 8}`;
    for (let y = 60; y < h; y += 120) d += `M0 ${y}H8M${w} ${y}H${w - 8}`;
    return <path d={d} className="art-line" />;
}
