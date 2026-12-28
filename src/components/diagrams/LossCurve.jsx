import { useState } from 'react';
import { lossLog } from '../../content/benchmarks';

/*
 * The recorded loss log, every 100 steps, drawn as it was logged. Nothing is
 * smoothed or filled in between rows. Hover, or focus the chart and use the
 * arrow keys, to read any logged step.
 */

const VIEWS = {
    full: { label: 'Whole run', y0: 0.8, y1: 4.4, ticks: [1, 2, 3, 4] },
    late: { label: 'From step 1,000', y0: 0.9, y1: 1.8, ticks: [1, 1.2, 1.4, 1.6, 1.8], from: 1000 },
};
const VW = 640;
const VH = 280;
const PAD = { l: 44, r: 92, t: 16, b: 34 };
const BEST = lossLog.reduce((m, r) => (r[2] < m[2] ? r : m));

export default function LossCurve() {
    const [view, setView] = useState('full');
    const v = VIEWS[view];
    const rows = lossLog.filter((r) => r[0] >= (v.from || 0));
    const [sel, setSel] = useState(null);
    const xMax = 5000;
    const xMin = v.from || 0;
    const x = (s) => PAD.l + ((s - xMin) / (xMax - xMin)) * (VW - PAD.l - PAD.r);
    const y = (l) => PAD.t + (1 - (l - v.y0) / (v.y1 - v.y0)) * (VH - PAD.t - PAD.b);
    const line = (k) => rows.map((r, i) => `${i ? 'L' : 'M'}${x(r[0]).toFixed(1)} ${y(r[k]).toFixed(1)}`).join(' ');
    const active = sel != null ? rows[Math.min(sel, rows.length - 1)] : null;
    const last = rows.at(-1);

    const onMove = (e) => {
        const svg = e.currentTarget;
        const pt = svg.createSVGPoint();
        pt.x = e.clientX;
        pt.y = e.clientY;
        const p = pt.matrixTransform(svg.getScreenCTM().inverse());
        const step = xMin + ((p.x - PAD.l) / (VW - PAD.l - PAD.r)) * (xMax - xMin);
        let best = 0;
        rows.forEach((r, i) => {
            if (Math.abs(r[0] - step) < Math.abs(rows[best][0] - step)) best = i;
        });
        setSel(best);
    };
    const onKeyDown = (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
            e.preventDefault();
            const d = e.key === 'ArrowRight' ? 1 : -1;
            setSel((s) => Math.max(0, Math.min(rows.length - 1, (s ?? (d > 0 ? -1 : rows.length)) + d)));
        } else if (e.key === 'Escape') setSel(null);
    };
    const choose = (k) => {
        setView(k);
        setSel(null);
    };

    return (
        <div className="figure-frame lc">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Range">
                    {Object.entries(VIEWS).map(([k, o]) => (
                        <button key={k} type="button" aria-pressed={view === k} onClick={() => choose(k)}>
                            {o.label}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative tag-measured">Measured · NumPy run, logged every 100 steps</span>
            </div>

            <div className="lc-body">
                <svg
                    viewBox={`0 0 ${VW} ${VH}`}
                    className="lc-svg"
                    tabIndex={0}
                    role="img"
                    aria-label={`Training and validation loss from step ${xMin} to 4,900. Validation loss was lowest at step ${BEST[0]}, ${BEST[2].toFixed(3)}, then rose to ${last[2].toFixed(3)} while training loss kept falling to ${last[1].toFixed(3)}. Arrow keys read individual steps.`}
                    onPointerMove={onMove}
                    onPointerLeave={() => setSel(null)}
                    onKeyDown={onKeyDown}
                    onBlur={() => setSel(null)}
                >
                    {v.ticks.map((t) => (
                        <g key={t}>
                            <line x1={PAD.l} x2={VW - PAD.r} y1={y(t)} y2={y(t)} className="lc-grid" />
                            <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="lc-tick">
                                {t.toFixed(1)}
                            </text>
                        </g>
                    ))}
                    {[xMin, 2000, 3000, 4000, 5000]
                        .filter((s, i, a) => a.indexOf(s) === i && s >= xMin)
                        .map((s) => (
                            <text key={s} x={x(s)} y={VH - 12} textAnchor="middle" className="lc-tick">
                                {s.toLocaleString('en-US')}
                            </text>
                        ))}
                    <text x={VW - PAD.r} y={VH - 12} dx="30" className="lc-tick">
                        step
                    </text>
                    <line x1={x(BEST[0])} x2={x(BEST[0])} y1={PAD.t} y2={VH - PAD.b} className="lc-best" />
                    <text x={x(BEST[0]) + 6} y={PAD.t + 12} className="lc-note">
                        lowest validation loss, step {BEST[0].toLocaleString('en-US')}
                    </text>
                    <path d={line(1)} className="lc-train" />
                    <path d={line(2)} className="lc-val" />
                    <text x={x(last[0]) + 8} y={y(last[2]) + (view === 'full' ? -2 : 4)} className="lc-end lc-end-val">
                        validation
                    </text>
                    <text x={x(last[0]) + 8} y={y(last[1]) + (view === 'full' ? 12 : 4)} className="lc-end">
                        training
                    </text>
                    {active && (
                        <g className="lc-cross">
                            <line x1={x(active[0])} x2={x(active[0])} y1={PAD.t} y2={VH - PAD.b} />
                            <circle cx={x(active[0])} cy={y(active[1])} r="4" className="lc-dot-train" />
                            <circle cx={x(active[0])} cy={y(active[2])} r="4" className="lc-dot-val" />
                        </g>
                    )}
                </svg>
                <p className="lc-readout meta num" aria-live="polite">
                    {active ? (
                        <>
                            step {active[0].toLocaleString('en-US')} · training <b>{active[1].toFixed(3)}</b> · validation <b>{active[2].toFixed(3)}</b>
                        </>
                    ) : (
                        <>
                            lowest validation {BEST[2].toFixed(3)} at step {BEST[0].toLocaleString('en-US')} · last logged step 4,900: training {last[1].toFixed(3)}, validation {last[2].toFixed(3)}
                        </>
                    )}
                </p>
            </div>

            <details className="figure-foot lc-table">
                <summary className="meta">The whole log as a table</summary>
                <table>
                    <thead>
                        <tr>
                            <th scope="col">Step</th>
                            <th scope="col">Training</th>
                            <th scope="col">Validation</th>
                        </tr>
                    </thead>
                    <tbody>
                        {lossLog.map((r) => (
                            <tr key={r[0]} className={r[0] === BEST[0] ? 'is-best' : ''}>
                                <td className="num">{r[0].toLocaleString('en-US')}</td>
                                <td className="num">{r[1].toFixed(3)}</td>
                                <td className="num">{r[2].toFixed(3)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </details>
        </div>
    );
}
