import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { BURST, CARRYING, DEAD_LETTER, EDGES, FAILURE_EDGES, NODES, SCENARIOS, STAGES, burstTick, getNode } from '../../content/pipeline';
import { useReducedMotion } from '../../lib/motion';

/*
 * Follow one photo through the Commonwealth ingestion pipeline. Everything
 * here is generated from src/content/pipeline.js: node positions follow the
 * order of STAGES, playback walks a scenario's steps, and the transcript is
 * the same steps as a list. The architecture is the real one; the runs are
 * illustrative, and the burst view's rates are invented.
 */

const STEP_MS = 1600;
const TICK_MS = 180;

const LAYOUTS = {
    h: {
        vb: [940, 300],
        box: [118, 58],
        stage: (i) => [64 + i * 135.3, 92],
        dlq: (of) => [layoutX('h', of), 236],
    },
    v: {
        vb: [360, 640],
        box: [164, 56],
        stage: (i) => [118, 46 + i * 86],
        dlq: (of) => [298, layoutY('v', of)],
    },
};
function layoutX(l, id) {
    return LAYOUTS[l].stage(STAGES.findIndex((s) => s.id === id))[0];
}
function layoutY(l, id) {
    return LAYOUTS[l].stage(STAGES.findIndex((s) => s.id === id))[1];
}
const pos = (layout, id) => {
    const i = STAGES.findIndex((s) => s.id === id);
    if (i >= 0) return LAYOUTS[layout].stage(i);
    const d = DEAD_LETTER.find((n) => n.id === id);
    return LAYOUTS[layout].dlq(d.of);
};
const boxFor = (layout, node) => (node.kind === 'dlq' && layout === 'v' ? [112, 50] : LAYOUTS[layout].box);

/* ------------------------------------------------------------------ glyphs */

function Glyph({ type }) {
    if (type === 'photo') return <path d="M-7 4L-2 -2L1 1L3.5 -1.5L7 4Z M3 -4.5a1.4 1.4 0 1 0 0.01 0" className="pd-glyph" />;
    if (type === 'work') return <path d="M-7 -4.5H7V4.5H-7Z M-7 -4.5L0 1L7 -4.5" className="pd-glyph" />;
    if (type === 'result')
        return (
            <>
                <path d="M-7 -4.5H7V4.5H-7Z M-7 -4.5L0 1L7 -4.5" className="pd-glyph" />
                <circle cx="6.5" cy="4" r="3" className="pd-glyph-dot" />
            </>
        );
    return <path d="M-6 0L-2 4L6 -4" className="pd-glyph pd-glyph-check" />;
}

/* ------------------------------------------------------------------ diagram */

function Diagram({ layout, scenario, index, selected, onSelect, burst }) {
    const { vb } = LAYOUTS[layout];
    const steps = scenario?.steps || [];
    const step = steps[index];
    const visited = new Set(steps.slice(0, index + 1).map((s) => s.at));
    const arrowId = `pd-arrow-${layout}`;

    const edge = (a, b, cls = '') => {
        const [x1, y1] = pos(layout, a);
        const [x2, y2] = pos(layout, b);
        const [w1, h1] = boxFor(layout, getNode(a));
        const [w2, h2] = boxFor(layout, getNode(b));
        const horizontal = Math.abs(x2 - x1) > Math.abs(y2 - y1);
        const sx = horizontal ? Math.sign(x2 - x1) : 0;
        const sy = horizontal ? 0 : Math.sign(y2 - y1);
        const d = `M${x1 + (sx * w1) / 2} ${y1 + (sy * h1) / 2}L${x2 - (sx * w2) / 2 - sx * 3} ${y2 - (sy * h2) / 2 - sy * 3}`;
        return <path key={a + b} d={d} className={`pd-edge ${cls}`} markerEnd={`url(#${arrowId})`} />;
    };

    const markerAt = step && pos(layout, step.at);
    const markerBox = step && boxFor(layout, getNode(step.at));
    const markerXY =
        step &&
        (layout === 'h'
            ? [markerAt[0], markerAt[1] - markerBox[1] / 2 - 17]
            : [markerAt[0] - markerBox[0] / 2 - 22, markerAt[1]]);

    return (
        <svg viewBox={`0 0 ${vb[0]} ${vb[1]}`} className={`pd-svg pd-${layout}`} role="group" aria-label="Stages. Select one to read what happens there.">
            <defs>
                <marker id={arrowId} viewBox="0 0 8 8" refX="7" refY="4" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                    <path d="M0 0L8 4L0 8" fill="none" stroke="currentColor" strokeWidth="1.2" />
                </marker>
                <pattern id={`pd-hatch-${layout}`} width="4" height="4" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="4" stroke="currentColor" strokeWidth="0.7" />
                </pattern>
            </defs>

            {EDGES.map(([a, b]) => edge(a, b))}
            {FAILURE_EDGES.map(([a, b]) => edge(a, b, 'pd-edge-dlq'))}

            {NODES.map((n) => {
                const [x, y] = pos(layout, n.id);
                const [w, h] = boxFor(layout, n);
                const isHere = step?.at === n.id;
                const cls = [
                    'pd-node',
                    `pd-kind-${n.kind}`,
                    isHere ? 'is-here' : '',
                    visited.has(n.id) ? 'is-visited' : '',
                    selected === n.id ? 'is-selected' : '',
                    isHere && step.failed ? 'is-failed' : '',
                ].join(' ');
                const count = burst && (n.id === 'sqs-ingest' ? burst.queued1 : n.id === 'sqs-results' ? burst.queued2 : n.id === 'aurora' ? burst.written : null);
                return (
                    <g
                        key={n.id}
                        className={cls}
                        data-node={n.id}
                        role="button"
                        tabIndex={0}
                        aria-pressed={selected === n.id}
                        aria-label={`${n.label}, ${n.role}${n.kind === 'dlq' ? ', failure path' : ''}`}
                        onClick={() => onSelect(n.id)}
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                e.stopPropagation();
                                onSelect(n.id);
                            }
                        }}
                    >
                        <rect x={x - w / 2} y={y - h / 2} width={w} height={h} className="pd-box" rx={n.kind === 'model' ? 10 : 0} />
                        {n.kind === 'dlq' && <rect x={x - w / 2} y={y - h / 2} width={w} height={h} fill={`url(#pd-hatch-${layout})`} className="pd-hatch" />}
                        {n.kind === 'queue' && (
                            <path
                                d={[0, 1, 2, 3].map((k) => `M${x + w / 2 - 8 - k * 6} ${y - h / 2 + 6}V${y + h / 2 - 6}`).join('')}
                                className="pd-slots"
                            />
                        )}
                        {n.kind === 'store' && <path d={`M${x - w / 2} ${y - h / 2 + 5}H${x + w / 2}`} className="pd-slots" />}
                        <text x={x - (n.kind === 'queue' ? 10 : 0)} y={y - 3} textAnchor="middle" className="pd-label">
                            {n.label}
                        </text>
                        <text x={x - (n.kind === 'queue' ? 10 : 0)} y={y + 13} textAnchor="middle" className="pd-sub">
                            {n.role}
                        </text>
                        {n.id === 's3' && (
                            <g transform={`translate(${x - w / 2 + 13} ${y - h / 2 + 15})`} className="pd-photo">
                                <Glyph type="photo" />
                            </g>
                        )}
                        {count != null && (
                            <g className="pd-depth">
                                <rect x={x - w / 2} y={y + h / 2 + 6} width={w} height={5} className="pd-depth-track" />
                                <rect x={x - w / 2} y={y + h / 2 + 6} width={(w * count) / BURST.size} height={5} className="pd-depth-fill" />
                                <text x={x} y={y + h / 2 + 26} textAnchor="middle" className="pd-count num">
                                    {count}
                                </text>
                            </g>
                        )}
                        <rect x={x - w / 2 - 4} y={y - h / 2 - 4} width={w + 8} height={h + 8} className="pd-hit" />
                    </g>
                );
            })}

            {step && (
                <g
                    aria-hidden="true"
                    className={`pd-marker ${step.failed ? 'is-failed' : ''} ${step.done ? 'is-done' : ''} ${step.parked ? 'is-parked' : ''}`}
                    style={{ transform: `translate(${markerXY[0]}px, ${markerXY[1]}px)` }}
                >
                    <rect x="-12" y="-9" width="24" height="18" rx="2" />
                    <Glyph type={step.carrying} />
                    {step.failed && <path d="M14 -16l7 7M21 -16l-7 7" className="pd-x" />}
                </g>
            )}
        </svg>
    );
}

/* ------------------------------------------------------------------ component */

const VIEWS = [...SCENARIOS.map((s) => ({ id: s.id, label: s.label, kind: s.kind })), { id: 'burst', label: '300 at once', kind: 'burst' }];
const EMPTY_BURST = { queued1: 0, queued2: 0, written: 0 };

export default function PipelineDiagram() {
    const reduced = useReducedMotion();
    const [view, setView] = useState('ok');
    const [index, setIndex] = useState(0);
    const [playing, setPlaying] = useState(false);
    const [selected, setSelected] = useState(null);
    const [burst, setBurst] = useState(EMPTY_BURST);
    const rootRef = useRef(null);
    const autoPaused = useRef(false);
    const id = useId();

    const isBurst = view === 'burst';
    const scenario = isBurst ? null : SCENARIOS.find((s) => s.id === view);
    const steps = scenario?.steps || [];
    const last = steps.length - 1;
    const step = steps[index];
    const burstDone = burst.written === BURST.size;
    const burstEmpty = burst.queued1 + burst.queued2 + burst.written === 0;

    /* ----- playback ----- */

    useEffect(() => {
        if (!playing) return undefined;
        if (isBurst) {
            const t = setTimeout(() => {
                const next = burstTick(burst);
                setBurst(next);
                if (next.written === BURST.size) setPlaying(false);
            }, TICK_MS);
            return () => clearTimeout(t);
        }
        if (index >= last) {
            setPlaying(false);
            return undefined;
        }
        const t = setTimeout(() => setIndex((i) => Math.min(last, i + 1)), STEP_MS);
        return () => clearTimeout(t);
    }, [playing, index, last, isBurst, burst]);

    // Pause while scrolled away or in a background tab, and carry on when it comes back.
    useEffect(() => {
        const el = rootRef.current;
        let visible = true;
        const sync = () => {
            const run = visible && !document.hidden;
            setPlaying((p) => {
                if (!run && p) {
                    autoPaused.current = true;
                    return false;
                }
                if (run && !p && autoPaused.current) {
                    autoPaused.current = false;
                    return true;
                }
                return p;
            });
        };
        const io = new IntersectionObserver(([e]) => {
            visible = e.isIntersecting;
            sync();
        });
        io.observe(el);
        document.addEventListener('visibilitychange', sync);
        return () => {
            io.disconnect();
            document.removeEventListener('visibilitychange', sync);
        };
    }, []);

    const stop = () => {
        autoPaused.current = false;
        setPlaying(false);
    };

    const choose = (v) => {
        stop();
        setView(v);
        setIndex(0);
        setSelected(null);
        setBurst(v === 'burst' ? { queued1: BURST.size, queued2: 0, written: 0 } : EMPTY_BURST);
    };

    const go = useCallback(
        (i) => {
            autoPaused.current = false;
            setPlaying(false);
            setSelected(null);
            setIndex(Math.max(0, Math.min(last, i)));
        },
        [last],
    );

    const primary = () => {
        autoPaused.current = false;
        if (playing) return setPlaying(false);
        if (isBurst) {
            if (burstDone || burstEmpty) setBurst({ queued1: BURST.size, queued2: 0, written: 0 });
            return setPlaying(true);
        }
        setSelected(null);
        if (index >= last) setIndex(0);
        setPlaying(true);
    };
    const primaryLabel = playing ? 'Pause' : isBurst ? (burstDone ? 'Replay' : burst.queued1 === BURST.size ? 'Play' : 'Resume') : index >= last ? 'Replay' : index > 0 ? 'Resume' : 'Play';

    const selectNode = (nodeId) => {
        stop();
        setSelected(nodeId);
        const at = steps.findIndex((s) => s.at === nodeId);
        if (at >= 0) setIndex(at);
    };

    const onKeyDown = (e) => {
        if (e.target.closest('button, details')) return;
        if (isBurst) return;
        const keys = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };
        if (e.key in keys) {
            e.preventDefault();
            go(index + keys[e.key]);
        } else if (e.key === 'Home') {
            e.preventDefault();
            go(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            go(last);
        } else if (e.key === ' ' || e.key === 'k') {
            e.preventDefault();
            primary();
        }
    };

    const here = step && getNode(step.at);
    const inspected = selected && getNode(selected);

    return (
        <div ref={rootRef} className={`figure-frame pd ${reduced ? 'is-reduced' : ''}`}>
            <div className="figure-bar">
                <div className="seg seg-wrap" role="group" aria-label="Scenario">
                    {VIEWS.map((v) => (
                        <button key={v.id} type="button" aria-pressed={v.id === view} onClick={() => choose(v.id)} className={v.kind !== 'success' ? 'is-optional' : ''}>
                            {v.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">{isBurst ? 'Toy model · invented rates' : 'Real architecture · illustrative run'}</span>
            </div>

            <div
                className="pd-canvas"
                tabIndex={0}
                role="group"
                aria-roledescription="pipeline diagram"
                aria-label={isBurst ? 'Burst view. Use the buttons to play or step.' : 'Ingestion pipeline. Left and right arrow keys step through it, space plays and pauses.'}
                aria-describedby={`${id}-now`}
                onKeyDown={onKeyDown}
            >
                {['h', 'v'].map((layout) => (
                    <Diagram key={layout} layout={layout} scenario={scenario} index={index} selected={selected} onSelect={selectNode} burst={isBurst ? burst : null} />
                ))}
            </div>

            <div className="figure-foot pd-foot">
                <div className="pd-controls">
                    <button type="button" className="btn btn-primary" onClick={primary}>
                        <PlayGlyph playing={playing} replay={primaryLabel === 'Replay'} />
                        {primaryLabel}
                    </button>
                    {isBurst ? (
                        <button type="button" className="btn" onClick={() => { stop(); setBurst((b) => burstTick(b)); }} disabled={burstDone}>
                            Next tick →
                        </button>
                    ) : (
                        <>
                            <button type="button" className="btn" onClick={() => go(index - 1)} disabled={index === 0} aria-label="Previous step">
                                ← Back
                            </button>
                            <span className="meta num pd-count-label" aria-hidden="true">
                                {index + 1} / {last + 1}
                            </span>
                            <button type="button" className="btn" onClick={() => go(index + 1)} disabled={index === last} aria-label="Next step">
                                Next →
                            </button>
                        </>
                    )}
                </div>

                <div id={`${id}-now`} className="pd-text" aria-live="polite">
                    {isBurst ? (
                        <p>
                            <span className="pd-where">
                                Queue 1 <b className="num">{burst.queued1}</b> · Queue 2 <b className="num">{burst.queued2}</b> · Written <b className="num">{burst.written}</b>/{BURST.size}
                            </span>
                            {burst.queued1 === BURST.size
                                ? ' 300 photos are confirmed at once. Their work messages all wait in queue 1; nobody’s upload waits on the model.'
                                : burstDone
                                  ? ' Both queues have drained. Each photo went through both queues once.'
                                  : ' Queue 1 drains at the speed of the model calls. Queue 2 fills with results and drains into Aurora.'}
                        </p>
                    ) : (
                        <p>
                            <span className="pd-where">
                                {here.label} · {here.role}
                                {step.attempt ? ` · receive ${step.attempt}` : ''} · <span className="pd-carry">{CARRYING[step.carrying]}</span>
                            </span>{' '}
                            {step.text}
                        </p>
                    )}
                    {inspected && (
                        <p className="pd-about">
                            <b>
                                {inspected.label} · {inspected.role}.
                            </b>{' '}
                            {inspected.about}
                        </p>
                    )}
                </div>

                <p className="pd-legend meta">
                    {isBurst
                        ? 'The rates are made up to show the shape of a burst, not the real concurrency. What we observed in testing: bursts of 300+ images with zero failed jobs.'
                        : 'Arrows show the order things happen in, not who calls whom. Dashed arrows are failure paths, off the normal route.'}
                </p>

                {!isBurst && (
                    <details className="pd-transcript">
                        <summary className="meta">The whole sequence as text</summary>
                        <ol>
                            {steps.map((s, i) => {
                                const n = getNode(s.at);
                                return (
                                    <li key={i} aria-current={i === index ? 'step' : undefined}>
                                        <b>
                                            {n.label} · {n.role}
                                            {s.attempt ? `, receive ${s.attempt}` : ''}.
                                        </b>{' '}
                                        {s.text}
                                    </li>
                                );
                            })}
                        </ol>
                    </details>
                )}
            </div>
        </div>
    );
}

function PlayGlyph({ playing, replay }) {
    if (playing)
        return (
            <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
                <rect x="1.5" y="1" width="2.2" height="8" fill="currentColor" />
                <rect x="6.3" y="1" width="2.2" height="8" fill="currentColor" />
            </svg>
        );
    if (replay)
        return (
            <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
                <path d="M10 6A4 4 0 1 1 8.6 3" />
                <path d="M8.9 0.8V3.3H6.4" />
            </svg>
        );
    return (
        <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden="true">
            <path d="M2 1L9 5L2 9Z" fill="currentColor" />
        </svg>
    );
}

// A small static version for Lab cards.
export function PipelinePreview() {
    const ok = SCENARIOS[0];
    return (
        <div aria-hidden="true" inert>
            <Diagram layout="h" scenario={ok} index={4} selected={null} onSelect={() => {}} burst={null} />
        </div>
    );
}
