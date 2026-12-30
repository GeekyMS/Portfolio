import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { milestones } from '../content/milestones';
import { getProject } from '../content/projects';
import { clamp01, ease, pts, r1, rng, span } from '../lib/draw';
import { useReducedMotion } from '../lib/motion';

/*
 * An exploded, isometric stack of memory layers, one per milestone.
 *
 * Everything on screen is a pure function of one number, `progress`, from 0
 * (only main() exists) to LAST (every layer built). Integer values are the
 * resting states; fractions are the build animation between them. Playback,
 * the scrubber, the step buttons, the arrow keys and clicking a layer all
 * write to that one value, so they can interrupt each other at any time.
 */

const N = milestones.length;
const LAST = N - 1;

// Isometric projection. One unit is one memory cell.
const U = 18;
const C = Math.cos(Math.PI / 6);
const S = 0.5;
const W = 8;
const D = 5;
// Six layers fill the same height five used to: 5 × 2.32 ≈ 4 × 2.9.
const GAP = 2.32;
const thickness = (i) => (i === 0 ? 0.75 : 0.42);
const zBottom = (i) => i * GAP;
const zTop = (i) => zBottom(i) + thickness(i);

const VB_W = 440;
const VB_H = 372;
const OX = 116;
const OY = 246;
const LABEL_X = OX + W * C * U + 38;

const P = (x, y, z) => [OX + (x - y) * C * U, OY + (x + y) * S * U - z * U];
const quad = (x0, y0, x1, y1, z) => [P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)];

// Where the orange band of active cells sits on each layer: row 0-3, first column 0-3, four cells wide.
const BANDS = [
    { row: 1, col: 2 },
    { row: 2, col: 1 },
    { row: 1, col: 3 },
    { row: 2, col: 2 },
    { row: 1, col: 1 },
    { row: 2, col: 3 },
];
const BAND_LEN = 4;
const cellX = (c) => 0.5 + c;
const cellY = (r) => 0.5 + r;

// Timeline for Replay: a short hold on main(), then one step per layer.
const HOLD_MS = 700;
const STEP_MS = 1850;
const TOTAL_MS = HOLD_MS + LAST * STEP_MS;
const progressAt = (ms) => (ms < HOLD_MS ? 0 : Math.min(LAST, (ms - HOLD_MS) / STEP_MS));

const selectedFor = (p) => Math.min(LAST, Math.max(0, Math.ceil(p - 1e-6)));

/* --------------------------------------------------------------- geometry */

function buildLayer(i) {
    const zb = zBottom(i);
    const zt = zTop(i);
    const band = BANDS[i];
    const inBand = (x, y) =>
        x >= cellX(band.col) && x <= cellX(band.col + BAND_LEN) && y >= cellY(band.row) && y <= cellY(band.row + 1);

    const top = quad(0, 0, W, D, zt);
    const right = [P(W, 0, zb), P(W, D, zb), P(W, D, zt), P(W, 0, zt)];
    const front = [P(0, D, zb), P(W, D, zb), P(W, D, zt), P(0, D, zt)];
    const silhouette = [P(0, 0, zt), P(W, 0, zt), P(W, 0, zb), P(W, D, zb), P(0, D, zb), P(0, D, zt)];

    let grid = '';
    for (let k = 0; k <= W - 1; k++) {
        const [a, b] = [P(0.5 + k, 0.5, zt), P(0.5 + k, D - 0.5, zt)];
        grid += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
    }
    for (let k = 0; k <= D - 1; k++) {
        const [a, b] = [P(0.5, 0.5 + k, zt), P(W - 0.5, 0.5 + k, zt)];
        grid += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
    }

    // Stippling, heavier toward the front-right edge, the way light falls on the old sphere.
    const rand = rng(17 + i * 31);
    let dots = '';
    const count = i === 0 ? 150 : 110;
    for (let placed = 0, tries = 0; placed < count && tries < count * 10; tries++) {
        const x = 0.55 + rand() * (W - 1.1);
        const y = 0.55 + rand() * (D - 1.1);
        if (inBand(x, y) || (y > D - 1.5 && x < 3.6)) continue;
        if (rand() > 0.12 + 0.88 * ((x + y) / (W + D)) ** 1.4) continue;
        const [sx, sy] = P(x, y, zt);
        dots += `M${r1(sx)} ${r1(sy)}h0`;
        placed++;
    }

    // Pins hang off the two visible edges, like a chip package.
    const pinLen = i === 0 ? 0.55 : 0.3;
    let pins = '';
    for (let k = 0; k < W; k++) {
        const [a, b] = [P(0.5 + k, D, zb), P(0.5 + k, D, zb - pinLen)];
        pins += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
    }
    for (let k = 0; k < D; k++) {
        const [a, b] = [P(W, 0.5 + k, zb), P(W, 0.5 + k, zb - pinLen)];
        pins += `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
    }

    const bandQuad = quad(cellX(band.col), cellY(band.row), cellX(band.col + BAND_LEN), cellY(band.row + 1), zt);
    const printAt = P(0.62, D - 0.68, zt);
    const pin1 = P(0.32, 0.32, zt);
    const anchor = P(W, 0, (zb + zt) / 2);

    // Dashed outline used before the layer exists.
    const ghost =
        `M${pts(top).split(' ').join('L')}Z` +
        [P(0, D, zt), P(W, D, zt), P(W, 0, zt)]
            .map((pt, k) => {
                const low = [[0, D], [W, D], [W, 0]][k];
                const b = P(low[0], low[1], zb);
                return `M${r1(pt[0])} ${r1(pt[1])}L${r1(b[0])} ${r1(b[1])}`;
            })
            .join('') +
        `M${pts([P(0, D, zb), P(W, D, zb), P(W, 0, zb)]).split(' ').join('L')}`;

    return { top, right, front, silhouette, grid, dots, pins, bandQuad, printAt, pin1, anchor, ghost, zt };
}

const LAYERS = milestones.map((_, i) => buildLayer(i));

// The tiles that slide in along the assembly line and become the band.
function buildTiles(i) {
    const band = BANDS[i];
    const zt = zTop(i);
    const h = 0.26;
    return Array.from({ length: BAND_LEN }, (_, k) => {
        const x0 = cellX(band.col + k) + 0.06;
        const x1 = x0 + 0.88;
        const y0 = cellY(band.row) + 0.06;
        const y1 = y0 + 0.88;
        return {
            top: pts(quad(x0, y0, x1, y1, zt + h)),
            right: pts([P(x1, y0, zt), P(x1, y1, zt), P(x1, y1, zt + h), P(x1, y0, zt + h)]),
            front: pts([P(x0, y1, zt), P(x1, y1, zt), P(x1, y1, zt + h), P(x0, y1, zt + h)]),
        };
    });
}
const TILES = milestones.map((_, i) => buildTiles(i));

const guideFor = (i) => {
    const band = BANDS[i];
    const y = cellY(band.row) + 0.5;
    const z = zTop(i) + 0.9;
    const a = P(-7.5, y, z);
    const b = P(cellX(band.col + BAND_LEN) + 0.4, y, z);
    return { d: `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`, end: b };
};
const GUIDES = milestones.map((_, i) => guideFor(i));

// Dotted alignment guides between consecutive layers, at the three front corners.
const ALIGN = milestones.slice(0, -1).map((_, i) =>
    [[0, D], [W, D], [W, 0]]
        .map(([x, y]) => {
            const a = P(x, y, zTop(i));
            const b = P(x, y, zBottom(i + 1));
            return `M${r1(a[0])} ${r1(a[1])}L${r1(b[0])} ${r1(b[1])}`;
        })
        .join(''),
);

/* ---------------------------------------------------------------- drawing */

const LayerArt = memo(function LayerArt({ i }) {
    const L = LAYERS[i];
    const m = milestones[i];
    return (
        <>
            <polygon points={pts(L.front)} className="ms-face-front" />
            <polygon points={pts(L.front)} fill="url(#ms-hatch-light)" />
            <polygon points={pts(L.right)} className="ms-face-right" />
            <polygon points={pts(L.right)} fill="url(#ms-hatch)" />
            <polygon points={pts(L.top)} className="ms-face-top" />
            <path d={L.grid} className="ms-grid" />
            <path d={L.dots} className="ms-detail ms-dots" />
            <path d={L.pins} className="ms-detail ms-pins" />
            <circle cx={r1(L.pin1[0])} cy={r1(L.pin1[1])} r="1.6" className="ms-detail ms-pin1" />
            <text
                className="ms-detail ms-print"
                transform={`matrix(${C} ${S} ${-C} ${S} ${r1(L.printAt[0])} ${r1(L.printAt[1])})`}
            >
                {m.type}
            </text>
            <polygon points={pts(L.silhouette)} className="ms-outline" />
        </>
    );
});

const BandArt = memo(function BandArt({ i }) {
    return <polygon points={pts(LAYERS[i].bandQuad)} fill="url(#ms-hatch-band)" className="ms-band" />;
});

// Module flag: the settling movement plays once per page load, not on every visit to Home.
let hasSettled = false;

/* -------------------------------------------------------------- component */

export default function MemoryStack() {
    const reduced = useReducedMotion();
    const [progress, setProgress] = useState(LAST);
    const [phase, setPhase] = useState('idle'); // 'idle' | 'playing' | 'paused'
    const [isolated, setIsolated] = useState(false);
    const [settle] = useState(() => !hasSettled);

    const elapsed = useRef(0);
    const frame = useRef(0);
    const lastTick = useRef(0);
    const visible = useRef(true);
    const autoPaused = useRef(false);
    const rootRef = useRef(null);
    const trackRef = useRef(null);
    const dragging = useRef(false);

    useEffect(() => {
        hasSettled = true;
    }, []);

    const sel = selectedFor(progress);
    const m = milestones[sel];

    /* ----- playback ----- */

    const stopLoop = () => {
        cancelAnimationFrame(frame.current);
        frame.current = 0;
    };

    const tick = useCallback((now) => {
        const dt = lastTick.current ? Math.min(64, now - lastTick.current) : 16;
        lastTick.current = now;
        elapsed.current += dt;
        const p = progressAt(elapsed.current);
        setProgress(p);
        if (elapsed.current >= TOTAL_MS) {
            frame.current = 0;
            setPhase('idle');
            return;
        }
        frame.current = requestAnimationFrame(tick);
    }, []);

    useEffect(() => {
        if (phase !== 'playing') return undefined;
        lastTick.current = 0;
        frame.current = requestAnimationFrame(tick);
        return stopLoop;
    }, [phase, tick]);

    // Pause when scrolled away or when the tab is hidden; carry on when it comes back.
    useEffect(() => {
        const el = rootRef.current;
        const sync = () => {
            const shouldRun = visible.current && !document.hidden;
            setPhase((current) => {
                if (!shouldRun && current === 'playing') {
                    autoPaused.current = true;
                    return 'paused';
                }
                if (shouldRun && current === 'paused' && autoPaused.current) {
                    autoPaused.current = false;
                    return 'playing';
                }
                return current;
            });
        };
        const io = new IntersectionObserver(([entry]) => {
            visible.current = entry.isIntersecting;
            sync();
        });
        io.observe(el);
        document.addEventListener('visibilitychange', sync);
        return () => {
            io.disconnect();
            document.removeEventListener('visibilitychange', sync);
            stopLoop();
        };
    }, []);

    const takeControl = () => {
        autoPaused.current = false;
        stopLoop();
        setPhase('idle');
    };

    const goTo = (p, { isolate = false } = {}) => {
        takeControl();
        setIsolated(isolate);
        setProgress(Math.max(0, Math.min(LAST, p)));
    };

    const onPrimary = () => {
        autoPaused.current = false;
        setIsolated(false);
        if (phase === 'playing') {
            setPhase('paused');
            return;
        }
        if (phase === 'paused') {
            setPhase('playing');
            return;
        }
        if (reduced) {
            // No animation: start over at main() and let the visitor step through.
            setProgress(0);
            return;
        }
        elapsed.current = 0;
        setProgress(0);
        setPhase('playing');
    };

    const step = (dir) => {
        const base = dir > 0 ? Math.floor(progress + 1e-6) : Math.ceil(progress - 1e-6);
        goTo(base + dir);
    };

    /* ----- scrubber ----- */

    const fromPointer = (e) => {
        const rect = trackRef.current.getBoundingClientRect();
        return clamp01((e.clientX - rect.left) / rect.width) * LAST;
    };
    const onPointerDown = (e) => {
        if (e.button !== undefined && e.button !== 0) return;
        dragging.current = true;
        trackRef.current.setPointerCapture?.(e.pointerId);
        takeControl();
        setIsolated(false);
        setProgress(fromPointer(e));
    };
    const onPointerMove = (e) => {
        if (dragging.current) setProgress(fromPointer(e));
    };
    const onPointerUp = (e) => {
        if (!dragging.current) return;
        dragging.current = false;
        setProgress(Math.round(fromPointer(e)));
    };
    const onKeyDown = (e) => {
        const keys = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };
        if (e.key in keys) {
            e.preventDefault();
            step(keys[e.key]);
        } else if (e.key === 'Home') {
            e.preventDefault();
            goTo(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            goTo(LAST);
        }
    };

    /* ----- per-layer state, all derived from progress ----- */

    const resting = phase !== 'playing' && !dragging.current;
    const layerState = milestones.map((_, i) => {
        const t = i === 0 ? 1 : clamp01(progress - (i - 1));
        const solid = i === 0 ? 1 : span(t, 0.56, 0.8);
        const slide = ease(span(t, 0.1, 0.6));
        const drop = ease(span(t, 0.6, 0.8));
        const tiles = i === 0 ? 0 : span(t, 0.04, 0.14) * (1 - span(t, 0.8, 0.86));
        const band = i === 0 ? 1 : span(t, 0.8, 0.84);
        const guide = i === 0 ? 0 : span(t, 0.02, 0.12) * (1 - span(t, 0.78, 0.92));
        const accentOn = i === 0 ? 1 : span(t, 0.8, 0.92);
        const accentOff = i === LAST ? 0 : span(progress - i, 0.02, 0.14);
        const isSel = i === sel;
        return {
            t,
            solid,
            slide,
            drop,
            tiles,
            band,
            guide,
            accent: accentOn * (1 - accentOff),
            lift: isolated && resting && isSel ? -7 : 0,
            dim: isolated && resting && !isSel && solid > 0.5 ? 0.5 : 1,
        };
    });

    const primaryLabel = phase === 'playing' ? 'Pause' : phase === 'paused' ? 'Resume' : 'Replay';

    return (
        <figure ref={rootRef} className={`ms ${phase === 'playing' ? 'is-playing' : ''}`}>
            <div className="ms-canvas">
                <svg
                    viewBox={`0 0 ${VB_W} ${VB_H}`}
                    preserveAspectRatio="xMinYMid slice"
                    className={`ms-svg ${settle ? 'ms-settle' : ''}`}
                    role="img"
                    aria-labelledby="ms-desc"
                >
                    <desc id="ms-desc">
                        An exploded isometric stack of memory layers, drawn like a page from an old chip
                        manual. One layer per milestone, from {milestones[0].label} at the bottom to{' '}
                        {milestones[LAST].label} at the top. The selected layer is {m.title}.
                    </desc>
                    <defs>
                        <pattern id="ms-hatch" width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(-30)">
                            <line x1="0" y1="0" x2="0" y2="4" className="ms-hatch-line" />
                        </pattern>
                        <pattern id="ms-hatch-light" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                            <line x1="0" y1="0" x2="0" y2="6" className="ms-hatch-line ms-hatch-soft" />
                        </pattern>
                        <pattern id="ms-hatch-band" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(30)">
                            <line x1="0" y1="0" x2="0" y2="3" className="ms-hatch-line" />
                        </pattern>
                    </defs>

                    {milestones.map((ms, i) => {
                        const s = layerState[i];
                        const L = LAYERS[i];
                        const g = GUIDES[i];
                        const offsets = TILES[i].map((_, k) => {
                            const ox = -(1 - s.slide) * (6.5 + (BAND_LEN - 1 - k) * 1.5);
                            const lift = (1 - s.drop) * 0.9;
                            return [ox * C * U, ox * S * U - lift * U];
                        });
                        return (
                            <g key={ms.id} className="ms-settle-layer" style={{ '--i': i }}>
                                {i > 0 && (
                                    <path
                                        d={ALIGN[i - 1]}
                                        className="ms-align"
                                        style={{ opacity: 0.35 + 0.65 * s.solid }}
                                    />
                                )}
                                <g
                                    className="ms-layer"
                                    style={{ transform: `translateY(${s.lift}px)`, opacity: s.dim }}
                                    onClick={() => goTo(i, { isolate: true })}
                                >
                                    <path d={L.ghost} className="ms-ghost" style={{ opacity: 1 - s.solid }} />
                                    <g style={{ opacity: s.solid }}>
                                        <LayerArt i={i} />
                                    </g>
                                    <g style={{ opacity: s.solid * s.band }}>
                                        <BandArt i={i} />
                                    </g>
                                    <polygon
                                        points={pts(L.bandQuad)}
                                        className="ms-accent"
                                        style={{ opacity: s.accent * s.solid }}
                                    />
                                    <polygon points={pts(L.silhouette)} className="ms-hit" />
                                </g>

                                {i > 0 && s.guide > 0 && (
                                    <g className="ms-guide" style={{ opacity: s.guide }}>
                                        <path d={g.d} />
                                        <circle cx={r1(g.end[0])} cy={r1(g.end[1])} r="2" />
                                    </g>
                                )}
                                {i > 0 && s.tiles > 0 && (
                                    <g style={{ opacity: s.tiles }}>
                                        {TILES[i].map((t, k) => (
                                            <g
                                                key={k}
                                                style={{ transform: `translate(${r1(offsets[k][0])}px, ${r1(offsets[k][1])}px)` }}
                                            >
                                                <polygon points={t.front} className="ms-tile-side" />
                                                <polygon points={t.right} className="ms-tile-side ms-tile-dark" />
                                                <polygon points={t.top} className="ms-tile-top" />
                                            </g>
                                        ))}
                                    </g>
                                )}

                                <g
                                    className={`ms-label ${i === sel ? 'is-selected' : ''}`}
                                    style={{ opacity: 0.45 + 0.55 * Math.max(s.solid, i === sel ? 1 : 0) }}
                                    onClick={() => goTo(i, { isolate: true })}
                                >
                                    <path
                                        d={`M${r1(L.anchor[0] + 6)} ${r1(L.anchor[1])}H${LABEL_X - 8}`}
                                        className="ms-leader"
                                    />
                                    <text x={LABEL_X} y={r1(L.anchor[1]) + 3.5}>
                                        <tspan className="ms-label-index">{String(i + 1).padStart(2, '0')}</tspan>
                                        <tspan dx="8">{ms.label}</tspan>
                                    </text>
                                </g>
                            </g>
                        );
                    })}
                </svg>
            </div>

            <div className="ms-controls">
                <button type="button" className="btn ms-play" onClick={onPrimary} aria-label={`${primaryLabel} the build-up`}>
                    <PlayIcon phase={phase} />
                    {primaryLabel}
                </button>
                <div
                    ref={trackRef}
                    className="ms-track"
                    role="slider"
                    tabIndex={0}
                    aria-label="Milestone"
                    aria-valuemin={1}
                    aria-valuemax={N}
                    aria-valuenow={sel + 1}
                    aria-valuetext={`${sel + 1} of ${N}: ${m.title}`}
                    onPointerDown={onPointerDown}
                    onPointerMove={onPointerMove}
                    onPointerUp={onPointerUp}
                    onPointerCancel={onPointerUp}
                    onKeyDown={onKeyDown}
                >
                    <div className="ms-track-line" />
                    <div className="ms-track-fill" style={{ transform: `scaleX(${progress / LAST})` }} />
                    {milestones.map((ms, i) => (
                        <span
                            key={ms.id}
                            className={`ms-tick ${i <= progress + 1e-6 ? 'is-built' : ''} ${i === sel ? 'is-selected' : ''}`}
                            style={{ left: `${(i / LAST) * 100}%` }}
                        />
                    ))}
                    <span className="ms-thumb" style={{ left: `${(progress / LAST) * 100}%` }} />
                </div>
                <div className="ms-steps">
                    <button type="button" className="icon-btn" onClick={() => step(-1)} disabled={progress <= 0} aria-label="Previous milestone">
                        <Chevron dir={-1} />
                    </button>
                    <button type="button" className="icon-btn" onClick={() => step(1)} disabled={progress >= LAST} aria-label="Next milestone">
                        <Chevron dir={1} />
                    </button>
                </div>
            </div>

            <figcaption className="ms-caption" aria-live={phase === 'playing' ? 'off' : 'polite'}>
                <div className="ms-caption-head">
                    <span className="meta num">
                        {String(sel + 1).padStart(2, '0')} / {String(N).padStart(2, '0')}
                    </span>
                    <Link to={m.href} className="ms-title">
                        {m.title}
                    </Link>
                    <code className="ms-code" title="An illustrative C-style metaphor, not code from the project">
                        {m.code}
                    </code>
                </div>
                <p className="ms-question">{m.question}</p>
                <p className="ms-note">
                    {m.note}{' '}
                    <span className="ms-links">
                        <Link to={m.href}>{projectName(m.href)}</Link>
                        {m.related?.map((r) => (
                            <Link key={r.href} to={r.href}>
                                {r.label}
                            </Link>
                        ))}
                    </span>
                </p>
            </figcaption>
        </figure>
    );
}

const projectName = (href) => {
    const p = getProject(href.replace('/work/', ''));
    return p ? p.shortTitle || p.title : 'Read more';
};

function PlayIcon({ phase }) {
    if (phase === 'playing') {
        return (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect x="1.5" y="1" width="2.2" height="8" fill="currentColor" />
                <rect x="6.3" y="1" width="2.2" height="8" fill="currentColor" />
            </svg>
        );
    }
    if (phase === 'paused') {
        return (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <path d="M2 1L9 5L2 9Z" fill="currentColor" />
            </svg>
        );
    }
    return (
        <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
            <path d="M10 6A4 4 0 1 1 8.6 3" />
            <path d="M8.9 0.8V3.3H6.4" />
        </svg>
    );
}

function Chevron({ dir }) {
    return (
        <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.4">
            <path d={dir < 0 ? 'M7.5 2.5L4 6l3.5 3.5' : 'M4.5 2.5L8 6l-3.5 3.5'} />
        </svg>
    );
}

