import { useState } from 'react';
import { transformerFullRun as full, transformerTraining as tt } from '../../content/benchmarks';

/*
 * Two separate experiments, never on the same axis. Each has its own zero
 * baseline, its own units and its own caveats. The toggle swaps the whole
 * chart rather than mixing the two.
 */

const hm = (s) => {
    const h = Math.floor(s / 3600);
    const m = Math.round((s % 3600) / 60);
    return `${h}h ${String(m).padStart(2, '0')}m`;
};

const EXPERIMENTS = {
    first: {
        tab: 'First update: OpenMP vs OpenBLAS',
        unit: 'seconds',
        max: 180,
        ticks: [0, 30, 60, 90, 120, 150, 180],
        tick: (t) => t,
        runs: tt.runs.map((r) => ({ ...r, value: r.seconds, text: `${r.seconds.toFixed(1)} s` })),
        fast: 'openblas',
        headline: (r) => `${r.seconds.toFixed(1)} s`,
        headlineNote: (r) => `first training update, ${r.label}`,
        facts: [
            ['Speedup', `${tt.speedup}×`, `derived: ${tt.runs[0].seconds} s ÷ ${tt.runs[1].seconds} s`],
            ['Hardware', tt.hardware, '4 CPUs on a Slurm allocation'],
        ],
        note: `${tt.setup[0].toUpperCase()}${tt.setup.slice(1)}. ${tt.note} ${tt.scope}`,
        tag: 'Measured · one update · CPU',
    },
    full: {
        tab: `${full.updates.toLocaleString('en-US')} updates: NumPy vs C++`,
        unit: 'hours',
        max: 72000,
        ticks: [0, 14400, 28800, 43200, 57600, 72000],
        tick: (t) => t / 3600,
        runs: full.runs.map((r) => ({
            ...r,
            value: r.seconds,
            text: hm(r.seconds),
            sub: `${r.precision} · ${r.seconds.toLocaleString('en-US')} s · ${r.perUpdate} s per update`,
        })),
        fast: 'cpp',
        headline: (r) => hm(r.seconds),
        headlineNote: (r) => `timed training loop, ${r.label} (${r.precision})`,
        facts: [
            ['Faster', `${full.speedup}×`, `derived: ${full.runs[0].seconds.toLocaleString('en-US')} s ÷ ${full.runs[1].seconds.toLocaleString('en-US')} s`],
            ['Less time', `${full.reduction}%`, `≈ ${hm(full.saved)} saved`],
        ],
        note: `Includes ${full.includes}. ${full.limits}`,
        tag: 'Measured · whole pipelines',
    },
};

export default function BlasCompare({ initial = 'first' }) {
    const [exp, setExp] = useState(initial);
    const [selByExp, setSelByExp] = useState({ first: 'openblas', full: 'cpp' });
    const e = EXPERIMENTS[exp];
    const sel = selByExp[exp];
    const run = e.runs.find((r) => r.id === sel);
    const pick = (id) => setSelByExp((s) => ({ ...s, [exp]: id }));

    return (
        <div className="figure-frame bc">
            <div className="figure-bar">
                <div className="seg seg-wrap bc-tabs" role="group" aria-label="Experiment">
                    {Object.entries(EXPERIMENTS).map(([k, o]) => (
                        <button key={k} type="button" aria-pressed={exp === k} onClick={() => setExp(k)}>
                            {o.tab}
                        </button>
                    ))}
                </div>
                <span className="tag-illustrative tag-measured">{e.tag}</span>
            </div>

            <div className="bc-body">
                <p className="bc-readout" aria-live="polite">
                    <span className="bc-big num">{e.headline(run)}</span>
                    <span className="meta">{e.headlineNote(run)}</span>
                </p>

                <table className="bc-chart">
                    <caption className="sr-only">
                        {e.tab}: {e.runs.map((r) => `${r.label} ${r.text}`).join(', ')}.
                    </caption>
                    <tbody>
                        {e.runs.map((r) => (
                            <tr key={r.id} className={`${r.id === e.fast ? 'bc-fast' : ''} ${r.id === sel ? 'is-sel' : ''}`}>
                                <th scope="row">
                                    <button type="button" className="bc-pick" aria-pressed={r.id === sel} onClick={() => pick(r.id)}>
                                        {r.label}
                                    </button>
                                    {r.sub && <span className="meta bc-sub">{r.sub}</span>}
                                </th>
                                <td>
                                    <div className="bc-track">
                                        <div className="bc-fill" style={{ width: `${(r.value / e.max) * 100}%` }} />
                                        <span className="bc-val num" style={{ left: `${(r.value / e.max) * 100}%` }}>
                                            {r.text}
                                        </span>
                                    </div>
                                </td>
                            </tr>
                        ))}
                        <tr aria-hidden="true" className="bc-axis-row">
                            <th />
                            <td>
                                <div className="bc-axis">
                                    {e.ticks.map((t) => (
                                        <span key={t} style={{ left: `${(t / e.max) * 100}%` }} className="num">
                                            {e.tick(t)}
                                        </span>
                                    ))}
                                    <em>{e.unit}</em>
                                </div>
                            </td>
                        </tr>
                    </tbody>
                </table>

                <dl className="bc-facts">
                    {e.facts.map(([k, v, d]) => (
                        <div key={k}>
                            <dt className="meta">{k}</dt>
                            <dd>
                                <b className="num">{v}</b> <span className="meta">{d}</span>
                            </dd>
                        </div>
                    ))}
                </dl>
            </div>
            <div className="figure-foot">
                <p className="pd-legend meta" style={{ marginTop: 0 }}>
                    {e.note}
                </p>
            </div>
        </div>
    );
}
