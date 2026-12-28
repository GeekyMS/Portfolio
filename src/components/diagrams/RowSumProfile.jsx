import { useState } from 'react';
import { archFilter } from '../../content/benchmarks';

/*
 * Three parts, each labeled for what it is: the measured share of filter time
 * spent summing rows, a toy picture of why OR gives the same answer for unique
 * keys, and the measured speedups, each kept next to its own workload.
 */

const FLAGS = [0, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0];
const MAX_X = 8;

export default function RowSumProfile() {
    const [mode, setMode] = useState('sum');
    const share = Math.round(archFilter.rowSumShare * 100);
    const sum = FLAGS.reduce((a, b) => a + b, 0);
    const or = FLAGS.some(Boolean) ? 1 : 0;

    return (
        <div className="figure-frame rs">
            <div className="figure-bar">
                <span className="meta">Encrypted unique-key lookup, GPU filter</span>
                <div className="seg" role="group" aria-label="Reduction">
                    <button type="button" aria-pressed={mode === 'sum'} onClick={() => setMode('sum')}>
                        Before: sum rows
                    </button>
                    <button type="button" aria-pressed={mode === 'or'} onClick={() => setMode('or')}>
                        After: OR reduction
                    </button>
                </div>
            </div>

            <section className="rs-part" aria-labelledby="rs-profile">
                <div className="rs-head">
                    <h4 id="rs-profile">Where the filter’s time went</h4>
                    <span className="tag-illustrative tag-measured">Measured, profiled before the change</span>
                </div>
                <div className="rs-bar" role="img" aria-label={`${share}% of the profiled filter time was summing rows; the other ${100 - share}% was everything else.`}>
                    <div className={`rs-seg rs-sum ${mode === 'or' ? 'is-replaced' : ''}`} style={{ width: `${share}%` }}>
                        <b className="num">{share}%</b> {mode === 'or' ? 'replaced by an OR reduction' : 'summing rows'}
                    </div>
                    <div className="rs-seg rs-rest" style={{ width: `${100 - share}%` }}>
                        <b className="num">{100 - share}%</b> everything else
                    </div>
                </div>
            </section>

            <section className="rs-part" aria-labelledby="rs-why">
                <div className="rs-head">
                    <h4 id="rs-why">Why OR gives the same answer here</h4>
                    <span className="tag-illustrative">Toy bits · the real values are encrypted</span>
                </div>
                <div className="rs-flags">
                    <ol aria-label="Match flag per row">
                        {FLAGS.map((f, i) => (
                            <li key={i} className={f ? 'is-match' : ''}>
                                <span className="sr-only">Row {i + 1}: {f ? 'matches' : 'no match'}</span>
                                <span aria-hidden="true">{f}</span>
                            </li>
                        ))}
                    </ol>
                    <p className="rs-op mono" aria-live="polite">
                        {mode === 'sum' ? `Σ rows = ${sum}` : `OR rows = ${or}`}
                    </p>
                </div>
                <p className="rs-note">
                    The keys are unique, so at most one row can match. The sum can only ever be 0 or 1, which is exactly what an OR returns.
                </p>
            </section>

            <section className="rs-part" aria-labelledby="rs-results">
                <div className="rs-head">
                    <h4 id="rs-results">Measured speedups, by workload</h4>
                    <span className="tag-illustrative tag-measured">Measured</span>
                </div>
                <table className="rs-results">
                    <caption className="sr-only">GPU speedup by table size. No measurements in between are shown.</caption>
                    <tbody>
                        {archFilter.results.map((r) => (
                            <tr key={r.id}>
                                <th scope="row">{r.workload}</th>
                                <td className="rs-plot">
                                    <div className="rs-track">
                                        <span className="rs-one" style={{ left: `${(1 / MAX_X) * 100}%` }} aria-hidden="true" />
                                        <span
                                            className={r.low === r.high ? 'rs-dot' : 'rs-range'}
                                            style={{ left: `${(r.low / MAX_X) * 100}%`, width: r.low === r.high ? undefined : `${((r.high - r.low) / MAX_X) * 100}%` }}
                                        />
                                    </div>
                                </td>
                                <td className="n num">{r.speedup}</td>
                            </tr>
                        ))}
                        <tr aria-hidden="true">
                            <th />
                            <td className="rs-plot">
                                <div className="rs-axis">
                                    {[0, 1, 2, 4, 6, 8].map((t) => (
                                        <span key={t} style={{ left: `${(t / MAX_X) * 100}%` }} className="num">
                                            {t}×
                                        </span>
                                    ))}
                                </div>
                            </td>
                            <td />
                        </tr>
                    </tbody>
                </table>
            </section>

            <div className="figure-foot">
                <p className="pd-legend meta" style={{ marginTop: 0 }}>
                    Two separate workloads. There’s nothing measured between them, so there’s no line joining them, and neither number says anything about the other.
                </p>
            </div>
        </div>
    );
}
