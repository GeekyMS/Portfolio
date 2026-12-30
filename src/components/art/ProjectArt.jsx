import RiverArt from './RiverArt';
import { r1, rng } from '../../lib/draw';
import { createSim, runToEnd, segments } from '../../lib/scheduler';

// One illustration per substantial project, in the same pen: black outlines,
// hatching, stippling, and a single vermilion mark for the thing that matters.

const dotsInRect = (x, y, w, h, n, seed) => {
    const rand = rng(seed);
    let d = '';
    for (let k = 0; k < n; k++) d += `M${r1(x + rand() * w)} ${r1(y + rand() * h)}h0`;
    return d;
};

/* ----------------------------------------------------- kernels: A × B = C */

function TilesArt({ variant }) {
    const glyph = variant === 'glyph';
    const n = 8;
    const c = glyph ? 7 : 26;
    const gap = glyph ? 6 : 34;
    const size = n * c;
    // Classic layout: B above C, A to the left of C.
    const ox = glyph ? 4 : 220;
    const oy = glyph ? 4 : 60;
    const A = { x: ox, y: oy + size + gap };
    const B = { x: ox + size + gap, y: oy };
    const Cm = { x: ox + size + gap, y: oy + size + gap };
    const row = 2;
    const col = 5;

    const grid = (o) => {
        let d = '';
        for (let k = 0; k <= n; k++) d += `M${o.x + k * c} ${o.y}V${o.y + size}M${o.x} ${o.y + k * c}H${o.x + size}`;
        return d;
    };
    const w = glyph ? 2 * size + gap + 8 : 960;
    const h = glyph ? 2 * size + gap + 8 : 540;

    let colDots = '';
    for (let k = 0; k < n; k++) colDots += dotsInRect(B.x + col * c + 2, B.y + k * c + 2, c - 4, c - 4, glyph ? 3 : 26, 40 + k);

    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="Matrix multiplication: a row of A meets a column of B at one element of C">
            <defs>
                <pattern id="tiles-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.8" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            <rect x={A.x} y={A.y + row * c} width={size} height={c} fill="url(#tiles-hatch)" className="art-ink-soft" />
            <path d={colDots} className="art-dots art-dots-strong" />
            <rect x={Cm.x} y={Cm.y} width={c * 4} height={c * 4} className="art-tile" />
            <rect x={Cm.x + col * c} y={Cm.y + row * c} width={c} height={c} className="art-accent" />
            {[A, B, Cm].map((o, k) => (
                <g key={k}>
                    <path d={grid(o)} className="art-line art-grid" />
                    <rect x={o.x} y={o.y} width={size} height={size} className="art-frame" />
                </g>
            ))}
            {!glyph && (
                <>
                    {/* the stride: each step down B's column is a full row away in memory */}
                    {Array.from({ length: n - 1 }, (_, k) => (
                        <path
                            key={k}
                            d={`M${B.x + col * c + c + 4} ${B.y + k * c + c / 2}c 10 0 10 ${c} 0 ${c}`}
                            className="art-line art-arrow"
                        />
                    ))}
                    <text x={A.x - 14} y={A.y + size / 2} className="art-label" textAnchor="end">A</text>
                    <text x={B.x} y={B.y - 14} className="art-label">B</text>
                    <text x={Cm.x + size + 18} y={Cm.y + size / 2} className="art-label">C</text>
                    <text x={B.x + col * c + c + 34} y={B.y + size / 2 + 4} className="art-label art-label-muted">+N floats per step</text>
                    <text x={Cm.x} y={Cm.y + size + 26} className="art-label art-label-muted">4 × 4 tile</text>
                </>
            )}
        </svg>
    );
}

/* ---------------------------------------------- transformer: causal attention */

function AttentionArt({ variant }) {
    const glyph = variant === 'glyph';
    const n = glyph ? 7 : 12;
    const c = glyph ? 7 : 30;
    const w = glyph ? n * c + 30 : 960;
    const h = glyph ? n * c + 8 : 540;
    const ox = glyph ? 4 : 300;
    const oy = glyph ? 4 : 70;
    const rand = rng(11);
    const focusRow = n - 4;

    let cells = '';
    let dots = '';
    for (let i = 0; i < n; i++) {
        // deterministic, softmax-like weights along each row
        const raw = Array.from({ length: i + 1 }, () => Math.exp(rand() * 2.2));
        const sum = raw.reduce((a, b) => a + b, 0);
        for (let j = 0; j <= i; j++) {
            const x = ox + j * c;
            const y = oy + i * c;
            cells += `M${x} ${y}h${c}v${c}h${-c}Z`;
            const weight = raw[j] / sum;
            const count = Math.round(weight * (glyph ? 14 : 150));
            dots += dotsInRect(x + 2, y + 2, c - 4, c - 4, count, i * 31 + j);
        }
    }
    const focusCol = 3;
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="A causal attention matrix: each row attends only to earlier positions">
            <rect width={w} height={h} className="art-paper" />
            <path d={cells} className="art-line art-grid-strong" />
            <path d={dots} className="art-dots art-dots-strong" />
            <rect x={ox} y={oy + focusRow * c} width={(focusRow + 1) * c} height={c} className="art-frame art-frame-heavy" />
            <rect x={ox + focusCol * c} y={oy + focusRow * c} width={c} height={c} className="art-accent" />
            <path d={`M${ox} ${oy}L${ox + n * c} ${oy + n * c}`} className="art-line art-dashed" />
            {!glyph && (
                <>
                    <path
                        d={`M${ox + (focusRow + 1) * c + 16} ${oy + focusRow * c + c / 2}C ${ox + n * c + 120} ${oy + focusRow * c}, ${ox + n * c + 120} ${oy + 40}, ${ox + n * c + 30} ${oy + 30}`}
                        className="art-line art-dashed art-arrow-path"
                    />
                    <text x={ox + n * c + 80} y={oy + 150} className="art-label art-label-muted">backward</text>
                    <text x={ox - 16} y={oy + focusRow * c + c / 2 + 4} className="art-label" textAnchor="end">query t</text>
                    <text x={ox} y={oy - 16} className="art-label art-label-muted">keys ≤ t</text>
                    <text x={ox + n * c} y={oy + n * c + 30} className="art-label art-label-muted" textAnchor="end">masked: future positions</text>
                </>
            )}
        </svg>
    );
}

/* ------------------------------------------- ml4ed: pages and section breaks */

function PagesArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 96 : 960;
    const h = glyph ? 64 : 540;
    const pw = glyph ? 34 : 230;
    const ph = glyph ? 46 : 310;
    const rand = rng(77);
    const pages = [0, 1, 2].map((k) => ({
        x: (glyph ? 8 : 190) + k * (glyph ? 24 : 200),
        y: (glyph ? 10 : 110) - k * (glyph ? 4 : 26),
    }));
    const line = glyph ? 4 : 13;
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="Three pages of a paper with section boundaries bracketed in the margin">
            <rect width={w} height={h} className="art-paper" />
            {pages.map((p, k) => {
                let text = '';
                let heads = '';
                const rows = Math.floor((ph - (glyph ? 8 : 40)) / line);
                const breaks = [3 + k, 11 + k * 2].filter((r) => r < rows);
                for (let r = 0; r < rows; r++) {
                    const y = p.y + (glyph ? 6 : 26) + r * line;
                    if (breaks.includes(r)) {
                        heads += `M${p.x + (glyph ? 4 : 20)} ${y}h${glyph ? 12 : 80}`;
                        continue;
                    }
                    const len = (pw - (glyph ? 8 : 40)) * (0.72 + rand() * 0.28);
                    text += `M${p.x + (glyph ? 4 : 20)} ${y}h${r1(len)}`;
                }
                const b = breaks[k === 2 ? 1 : 0];
                const by = p.y + (glyph ? 6 : 26) + (b ?? 0) * line;
                return (
                    <g key={k}>
                        <rect x={p.x} y={p.y} width={pw} height={ph} className="art-sheet" />
                        <path d={text} className="art-line art-text" />
                        <path d={heads} className="art-line art-heads" />
                        {!glyph && (
                            <path
                                d={`M${p.x - 10} ${by - 8}h-6v${line * 4}h6`}
                                className={k === 2 ? 'art-bracket art-bracket-accent' : 'art-bracket'}
                            />
                        )}
                        {glyph && k === 2 && <rect x={p.x + 3} y={by - 2} width={14} height={4} className="art-accent" />}
                    </g>
                );
            })}
            {!glyph && (
                <text x={pages[2].x} y={pages[2].y + ph + 34} className="art-label art-label-muted">
                    where does this section end?
                </text>
            )}
        </svg>
    );
}

/* ------------------------------------------ datavault: encrypted blocks */

function VaultArt({ variant }) {
    const glyph = variant === 'glyph';
    const cols = glyph ? 8 : 16;
    const rows = glyph ? 5 : 8;
    const c = glyph ? 10 : 34;
    const w = glyph ? 96 : 960;
    const h = glyph ? 64 : 540;
    const ox = (w - cols * c) / 2;
    const oy = (h - rows * c) / 2;
    const clear = [2, glyph ? 3 : 7];
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="A grid of encrypted blocks with a single readable answer">
            <defs>
                <pattern id="vault-hatch" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="3" stroke="currentColor" strokeWidth="0.7" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            <rect x={ox} y={oy} width={cols * c} height={rows * c} fill="url(#vault-hatch)" className="art-ink-soft" />
            <rect x={ox + clear[1] * c} y={oy + clear[0] * c} width={c * 2} height={c} className="art-paper" />
            <rect x={ox + clear[1] * c} y={oy + clear[0] * c} width={c * 2} height={c} className="art-accent-outline" />
            <path
                d={Array.from({ length: cols + 1 }, (_, k) => `M${ox + k * c} ${oy}v${rows * c}`).join('') + Array.from({ length: rows + 1 }, (_, k) => `M${ox} ${oy + k * c}h${cols * c}`).join('')}
                className="art-line art-grid"
            />
        </svg>
    );
}

/* -------------------------------------------- sentinel: a packet timeline */

function PacketsArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 96 : 960;
    const h = glyph ? 64 : 540;
    const n = glyph ? 22 : 90;
    const base = h * 0.72;
    const rand = rng(5);
    const flag = Math.floor(n * 0.64);
    let d = '';
    let flagged = null;
    for (let k = 0; k < n; k++) {
        const x = (glyph ? 6 : 60) + k * ((w - (glyph ? 12 : 120)) / n);
        const len = (glyph ? 8 : 40) + rand() * (glyph ? 22 : 150) * (rand() > 0.85 ? 1.6 : 1);
        if (k === flag) flagged = { x, len: len * 1.5 };
        else d += `M${r1(x)} ${base}v${-r1(len)}`;
    }
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="Network flows over time, one flagged as an intrusion">
            <rect width={w} height={h} className="art-paper" />
            <path d={`M0 ${base}H${w}`} className="art-line" />
            <path d={d} className="art-line art-packets" />
            <path d={`M${r1(flagged.x)} ${base}v${-r1(flagged.len)}`} className="art-accent-stroke" />
            {!glyph && (
                <text x={flagged.x + 12} y={base - flagged.len + 10} className="art-label">flagged</text>
            )}
        </svg>
    );
}

/* --------------------------------------- arch lab: encrypted rows, OR-reduced */

function CipherArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 96 : 960;
    const h = glyph ? 64 : 540;
    const rows = glyph ? 6 : 12;
    const rh = glyph ? 8 : 30;
    const ox = glyph ? 6 : 230;
    const oy = glyph ? 6 : 90;
    const rw = glyph ? 44 : 300;
    const match = glyph ? 3 : 7;
    // A binary reduction tree from the rows into one cell.
    const tx = ox + rw + (glyph ? 6 : 40);
    let tree = '';
    let level = Array.from({ length: rows }, (_, k) => oy + k * rh + rh / 2);
    let x = tx;
    const step = glyph ? 9 : 60;
    while (level.length > 1) {
        const next = [];
        for (let k = 0; k < level.length; k += 2) {
            const a = level[k];
            const b = level[k + 1] ?? a;
            const m = (a + b) / 2;
            tree += `M${x} ${r1(a)}H${x + step / 2}V${r1(b)}M${x} ${r1(b)}H${x + step / 2}M${x + step / 2} ${r1(m)}H${x + step}`;
            next.push(m);
        }
        level = next;
        x += step;
    }
    const out = level[0];
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="Encrypted rows reduced to one answer by a tree of OR operations">
            <defs>
                <pattern id="cipher-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.8" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            {Array.from({ length: rows }, (_, k) => (
                <g key={k}>
                    <rect x={ox} y={oy + k * rh + 2} width={rw} height={rh - 4} fill="url(#cipher-hatch)" className="art-ink-soft" />
                    <rect x={ox} y={oy + k * rh + 2} width={rw} height={rh - 4} className={k === match ? 'art-accent-outline' : 'art-frame'} />
                    {!glyph && <path d={dotsInRect(ox + 6, oy + k * rh + 6, rw - 12, rh - 12, 30, 90 + k)} className="art-dots" />}
                </g>
            ))}
            <path d={tree} className="art-line art-tree" />
            <rect x={x} y={out - (glyph ? 4 : 14)} width={glyph ? 8 : 28} height={glyph ? 8 : 28} className="art-accent" />
            {!glyph && (
                <>
                    <text x={ox} y={oy - 18} className="art-label art-label-muted">encrypted rows</text>
                    <text x={tx} y={oy - 18} className="art-label art-label-muted">OR, not Σ</text>
                    <text x={x + 40} y={out + 5} className="art-label">one answer</text>
                </>
            )}
        </svg>
    );
}

/* ------------------------------------------- robotics: parallel simulations */

function GaitArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 96 : 960;
    const h = glyph ? 64 : 540;
    const cols = glyph ? 6 : 16;
    const rows = glyph ? 4 : 8;
    const c = glyph ? 13 : 40;
    const ox = (w - cols * c) / 2;
    const oy = glyph ? 6 : 90;
    const rand = rng(23);
    const pick = glyph ? 9 : 53;
    let arrows = '';
    let cells = '';
    for (let k = 0; k < cols * rows; k++) {
        const x = ox + (k % cols) * c;
        const y = oy + Math.floor(k / cols) * c;
        cells += `M${x + 2} ${y + 2}h${c - 4}v${c - 4}h${-(c - 4)}Z`;
        if (k === pick) continue;
        const len = (0.2 + rand() * 0.5) * (c - 8);
        arrows += `M${r1(x + c / 2 - len / 2)} ${y + c / 2}h${r1(len)}`;
    }
    const px = ox + (pick % cols) * c;
    const py = oy + Math.floor(pick / cols) * c;
    const band = glyph ? null : { y: oy + rows * c + 60, x0: w / 2 - 170, x1: w / 2 + 170 };
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="A grid of parallel simulations, each with its own commanded velocity">
            <rect width={w} height={h} className="art-paper" />
            <path d={cells} className="art-line art-grid" />
            <path d={arrows} className="art-line art-packets" />
            <rect x={px + 2} y={py + 2} width={c - 4} height={c - 4} className="art-accent-outline" />
            <path d={`M${px + 6} ${py + c / 2}h${c - 12}`} className="art-accent-stroke" />
            {band && (
                <>
                    <path d={`M${ox} ${band.y}H${ox + cols * c}`} className="art-line" />
                    <rect x={band.x0} y={band.y - 6} width={band.x1 - band.x0} height={12} className="art-tile" />
                    <path d={`M${w / 2} ${band.y - 12}v24`} className="art-line" />
                    <text x={ox} y={band.y + 34} className="art-label art-label-muted">commanded velocity range, widening</text>
                    <text x={ox} y={oy - 18} className="art-label art-label-muted">parallel simulations</text>
                </>
            )}
        </svg>
    );
}


/* ------------------------------------------- MiniOS: a schedule, drawn in pen */

// The real CFS schedule for the default workload, from the scheduler port.
const CFS_SEGMENTS = segments(runToEnd(createSim('cfs')).timeline);

function SchedArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 64 : 960;
    const h = glyph ? 64 : 540;
    const ox = glyph ? 4 : 170;
    const oy = glyph ? 8 : 140;
    const span = glyph ? 56 : 700;
    const rowH = glyph ? 12 : 56;
    const barH = glyph ? 8 : 34;
    const x = (t) => ox + (t / 65) * span;
    let stipple = '';
    if (!glyph) CFS_SEGMENTS.forEach((sg, k) => {
        if (sg.id === 1) stipple += dotsInRect(x(sg.start) + 2, oy + rowH + 4, x(sg.end) - x(sg.start) - 4, barH - 8, 18, 70 + k);
    });
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="A schedule: four processes taking turns on one CPU, with the kernel and userspace drawn as separate layers">
            <defs>
                <pattern id="sched-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="5" style={{ stroke: "var(--ink)" }} strokeWidth="1" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            {[0, 1, 2, 3].map((r) => (
                <path key={r} d={`M${ox} ${oy + r * rowH + barH + (glyph ? 1 : 4)}H${ox + span}`} className="art-line art-grid" />
            ))}
            {CFS_SEGMENTS.map((sg) => {
                const props = { x: x(sg.start), y: oy + sg.id * rowH, width: Math.max(1, x(sg.end) - x(sg.start) - (glyph ? 0.6 : 2)), height: barH };
                if (sg.id === 3) return <rect key={sg.start} {...props} className="art-accent" />;
                if (sg.id === 2) return <rect key={sg.start} {...props} fill="url(#sched-hatch)" className="art-ink-soft art-frame" />;
                return <rect key={sg.start} {...props} className="art-frame" />;
            })}
            {!glyph && <path d={stipple} className="art-dots art-dots-strong" />}
            {!glyph && (
                <>
                    {['A', 'B', 'C', 'D'].map((n, r) => (
                        <text key={n} x={ox - 26} y={oy + r * rowH + 23} className="art-label">{n}</text>
                    ))}
                    <path d={`M${ox - 40} ${oy - 46}H${ox + span + 40}`} className="art-line art-dashed" />
                    <text x={ox + span + 40} y={oy - 56} className="art-label art-label-muted" textAnchor="end">user programs, EL0</text>
                    <text x={ox + span + 40} y={oy - 28} className="art-label art-label-muted" textAnchor="end">kernel, EL1</text>
                    <rect x={ox - 40} y={oy + 4 * rowH + 30} width={span + 80} height="58" className="art-frame" />
                    <text x={ox - 24} y={oy + 4 * rowH + 64} className="art-label">minios-core</text>
                    <text x={ox + span + 24} y={oy + 4 * rowH + 64} className="art-label art-label-muted" textAnchor="end">same scheduler on the Mac and in the kernel</text>
                    {[0, 20, 40, 65].map((t) => (
                        <text key={t} x={x(t)} y={oy + 4 * rowH + 10} className="art-label art-label-muted" textAnchor="middle">{t}</text>
                    ))}
                </>
            )}
        </svg>
    );
}

/* -------------------------------- Scribe: a paper with the section marked out */

function ScribeArt({ variant }) {
    const glyph = variant === 'glyph';
    const w = glyph ? 64 : 960;
    const h = glyph ? 64 : 540;
    const px = glyph ? 10 : 300;
    const py = glyph ? 4 : 40;
    const pw = glyph ? 44 : 360;
    const ph = glyph ? 56 : 460;
    const col = (pw - (glyph ? 10 : 70)) / 2;
    const lines = glyph ? 9 : 30;
    const lh = (ph - (glyph ? 8 : 80)) / lines;
    const top = py + (glyph ? 4 : 60);
    const from = glyph ? 4 : 13;
    const to = glyph ? 4 : 11;
    const lx = (c) => px + (glyph ? 3 : 35) + c * (col + (glyph ? 4 : 0));
    const region = [
        { x: lx(0) - 4, y: top + from * lh - 3, w: col + 8, h: (lines - from) * lh },
        { x: lx(1) - 4, y: top - 3, w: col + 8, h: to * lh + 2 },
    ];
    return (
        <svg viewBox={`0 0 ${w} ${h}`} className="art" role="img" aria-label="A two-column paper, with the related-work section marked from its first sentence to its last">
            <defs>
                <pattern id="scribe-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="5" stroke="currentColor" strokeWidth="0.7" />
                </pattern>
            </defs>
            <rect width={w} height={h} className="art-paper" />
            <rect x={px} y={py} width={pw} height={ph} className="art-frame" />
            {region.map((r, k) => (
                <rect key={k} x={r.x} y={r.y} width={r.w} height={r.h} fill="url(#scribe-hatch)" className="art-ink-soft" />
            ))}
            {[0, 1].map((c) =>
                Array.from({ length: lines }, (_, k) => {
                    const heading = (c === 0 && (k === 0 || k === from - 1)) || (c === 1 && k === to + 1);
                    if (c === 0 && k === from - 2) return null;
                    if (c === 1 && k === to) return null;
                    const lw = heading ? col * 0.45 : k % 7 === 6 ? col * 0.6 : col;
                    return <path key={`${c}-${k}`} d={`M${lx(c)} ${top + k * lh}h${lw}`} className={heading ? 'art-line art-heading' : 'art-line'} />;
                }),
            )}
            <path d={`M${lx(0) - (glyph ? 2 : 12)} ${region[0].y}v${glyph ? 6 : 26}M${lx(0) - (glyph ? 2 : 12)} ${region[0].y}h${glyph ? 4 : 18}`} className="art-accent-stroke" />
            <path d={`M${lx(1) + col + (glyph ? 2 : 12)} ${region[1].y + region[1].h}v-${glyph ? 6 : 26}M${lx(1) + col + (glyph ? 2 : 12)} ${region[1].y + region[1].h}h-${glyph ? 4 : 18}`} className="art-accent-stroke" />
            {!glyph && (
                <>
                    <rect x={px + 70} y={py + 18} width={pw - 140} height="10" className="art-tile" />
                    <text x={px - 26} y={region[0].y + 6} className="art-label" textAnchor="end">start snippet</text>
                    <text x={px + pw + 26} y={region[1].y + region[1].h} className="art-label">end snippet</text>
                    <text x={px + pw + 26} y={region[1].y + region[1].h + 26} className="art-label art-label-muted">found in the PDF? checked</text>
                    <text x={px - 26} y={region[0].y + 32} className="art-label art-label-muted" textAnchor="end">across the column break</text>
                </>
            )}
        </svg>
    );
}

const registry = {
    river: RiverArt,
    tiles: TilesArt,
    attention: AttentionArt,
    pages: PagesArt,
    vault: VaultArt,
    packets: PacketsArt,
    cipher: CipherArt,
    gait: GaitArt,
    sched: SchedArt,
    scribe: ScribeArt,
};

export default function ProjectArt({ art, variant = 'large' }) {
    const Art = registry[art];
    return Art ? <Art variant={variant} /> : null;
}
