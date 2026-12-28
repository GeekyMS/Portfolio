import RiverArt from './RiverArt';
import { r1, rng } from '../../lib/draw';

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
                <text x={pages[2].x + pw + 20} y={pages[2].y + 40} className="art-label art-label-muted">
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

const registry = {
    river: RiverArt,
    tiles: TilesArt,
    attention: AttentionArt,
    pages: PagesArt,
    vault: VaultArt,
    packets: PacketsArt,
};

export default function ProjectArt({ art, variant = 'large' }) {
    const Art = registry[art];
    return Art ? <Art variant={variant} /> : null;
}
