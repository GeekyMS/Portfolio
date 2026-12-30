import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { schedulerCompare } from '../../content/benchmarks';
import { createSim, DEFAULT_CONFIG, DEFAULT_JOBS, isDone, metrics, readyQueue, segments, step } from '../../lib/scheduler';
import { usePauseWhenHidden, useReducedMotion } from '../../lib/motion';

/*
 * The MiniOS scheduling core, ported to JavaScript and run one 1 ms tick at a
 * time. Nothing here is scripted: the queue order, the slices, the
 * preemptions and the numbers all come out of src/lib/scheduler.js, which is
 * tested against the table recorded in MiniOS's EXPERIMENTS.md.
 */

const POLICIES = [
    { id: 'fifo', label: 'FIFO' },
    { id: 'rr', label: 'Round Robin' },
    { id: 'cfs', label: 'CFS' },
];
const TICK_MS = 130;
const SLICES = [2, 5, 10, 15, 20, 30];
const TOTAL = DEFAULT_JOBS.reduce((a, j) => a + j.burst, 0);
const PATTERN = ['solid', 'hatch', 'dots', 'cross'];

export default function SchedulerSim({ initialPolicy = 'cfs' }) {
    const [policy, setPolicy] = useState(initialPolicy);
    const [slice, setSlice] = useState(DEFAULT_CONFIG.rrSlice);
    const config = useMemo(() => ({ ...DEFAULT_CONFIG, rrSlice: slice }), [slice]);
    const simRef = useRef(null);
    if (!simRef.current) simRef.current = createSim(policy, DEFAULT_JOBS, config);
    const [, setVersion] = useState(0);
    const [playing, setPlaying] = useState(false);
    const reduced = useReducedMotion();
    const root = useRef(null);
    const sim = simRef.current;
    const done = isDone(sim);

    const bump = () => setVersion((v) => v + 1);
    const reset = useCallback(
        (p = policy, c = config) => {
            simRef.current = createSim(p, DEFAULT_JOBS, c);
            setPlaying(false);
            bump();
        },
        [policy, config],
    );
    const tick = useCallback(() => {
        if (isDone(simRef.current)) return false;
        step(simRef.current);
        setVersion((v) => v + 1);
        return !isDone(simRef.current);
    }, []);
    const pause = useCallback(() => setPlaying(false), []);
    usePauseWhenHidden(root, playing, pause);

    useEffect(() => {
        if (!playing) return undefined;
        const id = setInterval(() => {
            if (!tick()) setPlaying(false);
        }, TICK_MS);
        return () => clearInterval(id);
    }, [playing, tick]);

    const choosePolicy = (p) => {
        setPolicy(p);
        reset(p, config);
    };
    const chooseSlice = (s) => {
        setSlice(s);
        reset(policy, { ...config, rrSlice: s });
    };
    const onKeyDown = (e) => {
        if (e.target.closest('button, select')) return;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            setPlaying(false);
            tick();
        } else if (e.key === ' ' || e.key === 'k') {
            e.preventDefault();
            if (done) reset();
            else setPlaying((x) => !x);
        } else if (e.key === 'Home') {
            e.preventDefault();
            reset();
        }
    };

    const m = metrics(sim);
    const queue = readyQueue(sim);
    const finished = sim.procs.filter((p) => p.state === 'exited').sort((a, b) => a.finished - b.finished);
    const isDefault = policy !== 'rr' || slice === DEFAULT_CONFIG.rrSlice;
    const recorded = schedulerCompare.rows.find((r) => r.id === policy);
    const matches =
        done && isDefault && m.avgWait === recorded.wait && m.avgResponse === recorded.response && m.preemptions === recorded.preemptions;

    // Where each process card sits: in the queue, on the CPU, or finished.
    const slot = (p) => {
        if (p.state === 'running' || sim.running === p.id) return { col: 'cpu', i: 0 };
        if (p.state === 'exited') return { col: 'done', i: finished.indexOf(p) };
        return { col: 'queue', i: queue.findIndex((q) => q.id === p.id) };
    };
    const lastEvent = sim.last?.events.find((e) => e.type !== 'ran');
    const sliceInfo = sliceReadout(sim, policy, config);

    return (
        <div ref={root} className={`figure-frame ss ${reduced ? 'is-reduced' : ''}`}>
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Scheduling policy">
                    {POLICIES.map((p) => (
                        <button key={p.id} type="button" aria-pressed={policy === p.id} onClick={() => choosePolicy(p.id)}>
                            {p.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative">Simulated CPU · real scheduling logic</span>
            </div>

            <div
                className="ss-canvas"
                tabIndex={0}
                onKeyDown={onKeyDown}
                aria-label="Scheduler simulation. Space plays or pauses, the right arrow advances one millisecond, Home resets."
            >
                <div className="ss-stage" aria-hidden="true">
                    <p className="ss-col-label meta" style={{ left: 0 }}>
                        Ready queue <span className="ss-dim">{policy === 'cfs' ? 'lowest vruntime first' : 'front first'}</span>
                    </p>
                    <p className="ss-col-label meta" style={{ left: 'var(--ss-cpu-x)' }}>
                        CPU
                    </p>
                    <p className="ss-col-label meta" style={{ left: 'var(--ss-done-x)' }}>
                        Finished
                    </p>
                    <div className="ss-cpu-box" />
                    {sim.procs.map((p) => {
                        const s = slot(p);
                        return (
                            <div
                                key={p.id}
                                className={`ss-card is-${s.col} ${lastEvent?.id === p.id ? `just-${lastEvent.type}` : ''}`}
                                style={{ '--ss-i': s.i }}
                                data-col={s.col}
                            >
                                <span className={`ss-swatch pat-${PATTERN[p.id]}`} />
                                <b>{p.name}</b>
                                <span className="ss-card-meta num">
                                    {p.state === 'exited' ? `done at ${p.finished}` : `${p.remaining} ms left`}
                                    {policy === 'cfs' && p.state !== 'exited' && <span className="ss-vr"> · vr {Math.round(p.vruntime / 1000)}</span>}
                                </span>
                            </div>
                        );
                    })}
                    {sliceInfo && (
                        <div className="ss-slice">
                            <span className="meta">{sliceInfo.label}</span>
                            <span className="ss-slice-track">
                                <span style={{ width: `${Math.min(1, sliceInfo.used / sliceInfo.of) * 100}%` }} />
                            </span>
                            <span className="meta num">
                                {sliceInfo.used} / {sliceInfo.of} ms
                            </span>
                        </div>
                    )}
                </div>

                <Gantt sim={sim} />

                <p className="ss-status" aria-live="polite">
                    <span className="meta num">t = {sim.now} ms</span> {describe(sim, policy)}
                </p>
            </div>

            <div className="ss-stats">
                <Stat label="Average wait" value={m.avgWait} />
                <Stat label="Average response" value={m.avgResponse} />
                <Stat label="Average turnaround" value={m.avgTurnaround} />
                <Stat label="Preemptions" value={m.preemptions} unit="" always />
            </div>

            <div className="figure-foot pd-controls ss-controls">
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => (done ? reset() : setPlaying((x) => !x))}
                >
                    {done ? 'Replay' : playing ? 'Pause' : sim.now === 0 ? 'Play' : 'Resume'}
                </button>
                <button type="button" className="btn" onClick={() => (setPlaying(false), tick())} disabled={done}>
                    Step 1 ms
                </button>
                <button type="button" className="btn" onClick={() => reset()} disabled={sim.now === 0}>
                    Reset
                </button>
                {policy === 'rr' && (
                    <label className="ss-quantum meta">
                        Slice
                        <select value={slice} onChange={(e) => chooseSlice(Number(e.target.value))}>
                            {SLICES.map((s) => (
                                <option key={s} value={s}>
                                    {s} ms
                                </option>
                            ))}
                        </select>
                    </label>
                )}
                {done && (
                    <span className={`ss-check meta ${matches ? 'is-match' : ''}`}>
                        {matches
                            ? `Matches the recorded ${recorded.policy} row`
                            : isDefault
                              ? 'Differs from the recorded row'
                              : `Slice changed from ${DEFAULT_CONFIG.rrSlice} ms, so there’s no recorded row to compare`}
                    </span>
                )}
            </div>
        </div>
    );
}

function Stat({ label, value, unit = ' ms', always = false }) {
    return (
        <div>
            <p className="meta">{label}</p>
            <p className="ss-stat num">{value == null && !always ? '—' : `${value}${unit}`}</p>
        </div>
    );
}

function sliceReadout(sim, policy, config) {
    if (sim.running == null) return null;
    if (policy === 'rr') return { label: 'Slice used', used: sim.sched.sliceUsed(), of: config.rrSlice };
    if (policy === 'cfs') {
        const cur = sim.sched.current();
        if (!cur) return null;
        const waiting = sim.sched.queued().length;
        if (waiting === 0) return null;
        return { label: 'This slice', used: cur.ran, of: sim.sched.sliceFor(cur.weight) };
    }
    return null;
}

function describe(sim, policy) {
    if (sim.now === 0) return 'Four processes arrive at t = 0. Press play, or step one millisecond at a time.';
    if (isDone(sim)) return `All four finished at ${sim.now} ms. The CPU was busy the whole time.`;
    const e = sim.last?.events.find((x) => x.type !== 'ran');
    const name = (id) => sim.procs[id].name;
    if (e?.type === 'preempt') {
        return policy === 'rr'
            ? `${name(e.id)} used its whole slice and goes to the back of the queue.`
            : `${name(e.id)} has had its share for now and goes back in the queue, ordered by vruntime.`;
    }
    if (e?.type === 'exit') return `${name(e.id)} finished. The next process gets the CPU on the next tick.`;
    const d = sim.last?.events.find((x) => x.type === 'dispatch');
    if (d) return `${name(d.id)} is picked from the queue and starts running.`;
    const r = sim.procs[sim.running];
    return r ? `${r.name} is running.` : '';
}

function Gantt({ sim }) {
    // The SVG's coordinate width follows the box it sits in, so its labels
    // stay at real pixel sizes on a phone instead of shrinking with the chart.
    const box = useRef(null);
    const [W, setW] = useState(650);
    useEffect(() => {
        const el = box.current;
        if (!el || typeof ResizeObserver === 'undefined') return;
        const ro = new ResizeObserver(([e]) => setW(Math.max(280, Math.round(e.contentRect.width))));
        ro.observe(el);
        return () => ro.disconnect();
    }, []);
    const rowH = 22;
    const left = 26;
    const x = (t) => left + (t / TOTAL) * (W - left - 16);
    const segs = segments(sim.timeline);
    const preempts = sim.log.filter((e) => e.type === 'preempt');
    const rows = sim.procs.length;
    const H = rows * rowH + 26;
    return (
        <figure className="ss-gantt" ref={box}>
            <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={ganttLabel(sim)}>
                <defs>
                    <pattern id="ss-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                        <line x1="0" y1="0" x2="0" y2="5" className="ss-pat-line" strokeWidth="2" />
                    </pattern>
                    <pattern id="ss-dots" width="4" height="4" patternUnits="userSpaceOnUse">
                        <circle cx="2" cy="2" r="1" className="ss-pat-dot" />
                    </pattern>
                    <pattern id="ss-cross" width="6" height="6" patternUnits="userSpaceOnUse">
                        <path d="M0 3h6M3 0v6" className="ss-pat-line" strokeWidth="1" />
                    </pattern>
                </defs>
                {sim.procs.map((p, i) => (
                    <g key={p.id}>
                        <text x="0" y={i * rowH + 15} className="ss-g-label">
                            {p.name}
                        </text>
                        <line x1={left} x2={W - 16} y1={i * rowH + 20} y2={i * rowH + 20} className="ss-g-rule" />
                    </g>
                ))}
                {segs
                    .filter((s) => s.id != null)
                    .map((s) => (
                        <rect
                            key={`${s.id}-${s.start}`}
                            x={x(s.start)}
                            y={s.id * rowH + 4}
                            width={Math.max(0.5, x(s.end) - x(s.start))}
                            height={rowH - 8}
                            className={`ss-g-bar pat-${PATTERN[s.id]}`}
                        />
                    ))}
                {preempts.map((e, k) => (
                    <line key={k} x1={x(e.t)} x2={x(e.t)} y1={e.id * rowH + 1} y2={e.id * rowH + rowH - 1} className="ss-g-preempt" />
                ))}
                {[0, 10, 20, 30, 40, 50, 60, 65].map((t) => (
                    <text key={t} x={x(t)} y={H - 4} className="ss-g-tick" textAnchor="middle">
                        {t}
                    </text>
                ))}
                <line x1={x(sim.now)} x2={x(sim.now)} y1="0" y2={rows * rowH + 4} className="ss-g-now" />
            </svg>
            <figcaption className="meta ss-g-legend">
                One row per process, time in ms. <span className="ss-g-key" /> preemption
            </figcaption>
        </figure>
    );
}

function ganttLabel(sim) {
    const segs = segments(sim.timeline).filter((s) => s.id != null);
    if (!segs.length) return 'Nothing has run yet.';
    return `Who ran when: ${segs.map((s) => `${sim.procs[s.id].name} ${s.start}–${s.end} ms`).join(', ')}.`;
}

// A small static picture for the Lab index.
export function SchedulerPreview() {
    const sim = createSim('cfs');
    while (!isDone(sim)) step(sim);
    const segs = segments(sim.timeline);
    const x = (t) => (t / TOTAL) * 296 + 2;
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <text x="0" y="16" className="lab-axis">
                CFS · A B C D
            </text>
            {segs.map((s) => (
                <rect key={s.start} x={x(s.start)} y={28 + s.id * 20} width={x(s.end) - x(s.start)} height="14" className={s.id === 3 ? 'lab-cell is-active' : 'lab-cell is-live'} />
            ))}
            <text x="0" y="116" className="lab-axis">
                0
            </text>
            <text x="298" y="116" className="lab-axis" textAnchor="end">
                65 ms
            </text>
        </svg>
    );
}
