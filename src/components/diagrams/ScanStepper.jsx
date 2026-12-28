import { useState } from 'react';
import { prefixScan } from '../../content/benchmarks';
import { blellochRounds, opCount, SCAN_INPUT, sequentialRounds } from '../../lib/scan';

/*
 * Eight numbers, scanned two ways, one round at a time. Every value is
 * computed by src/lib/scan.js. A "round" is the work that can happen at
 * once; on the CPU, each Blelloch round meant starting threads and joining
 * them before the next round could begin.
 */

const SEQ = sequentialRounds();
const BLE = blellochRounds();
const ROUNDS = Math.max(SEQ.length, BLE.length) - 1;
const CELL = 52;
const X0 = 14;
const cx = (i) => X0 + i * CELL + CELL / 2;

export default function ScanStepper() {
    const [r, setR] = useState(0);
    const go = (k) => setR(Math.max(0, Math.min(ROUNDS, k)));
    const seq = SEQ[Math.min(r, SEQ.length - 1)];
    const ble = BLE[Math.min(r, BLE.length - 1)];
    const seqOps = SEQ.slice(1, r + 1).reduce((a, x) => a + x.ops.length, 0);
    const bleRounds = BLE.slice(1, r + 1);
    const bleOps = opCount(bleRounds);
    const onKeyDown = (e) => {
        if (e.target.closest('button')) return;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            go(r + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            go(r - 1);
        } else if (e.key === 'Home') {
            e.preventDefault();
            go(0);
        } else if (e.key === 'End') {
            e.preventDefault();
            go(ROUNDS);
        }
    };

    return (
        <div className="figure-frame scan">
            <div className="figure-bar">
                <p className="meta">
                    Input <span className="mono">[{SCAN_INPUT.join(', ')}]</span>, inclusive prefix sum
                </p>
                <span className="tag-illustrative">Illustrative · computed live, not timed</span>
            </div>

            <div className="scan-body" tabIndex={0} onKeyDown={onKeyDown} aria-label="Prefix scan, step by round. Left and right arrows move between rounds.">
                <Lane
                    title="Sequential"
                    round={seq}
                    finished={r >= SEQ.length - 1}
                    stats={`${Math.min(r, SEQ.length - 1)} of ${SEQ.length - 1} rounds · ${seqOps} additions, each waiting on the one before`}
                />
                <Lane
                    title="Blelloch"
                    round={ble}
                    phase={ble.phase}
                    finished={r >= BLE.length - 1}
                    stats={`${Math.min(r, BLE.length - 1)} of ${BLE.length - 1} rounds · ${bleOps} operations · ${bleRounds.length} thread joins on the CPU version`}
                />
            </div>

            <div className="figure-foot pd-controls">
                <button type="button" className="btn" onClick={() => go(r - 1)} disabled={r === 0}>
                    ← Back
                </button>
                <span className="meta num">
                    round {r} / {ROUNDS}
                </span>
                <button type="button" className="btn btn-primary" onClick={() => go(r + 1)} disabled={r === ROUNDS}>
                    Next round →
                </button>
                <button type="button" className="btn" onClick={() => go(0)} disabled={r === 0}>
                    Reset
                </button>
            </div>
        </div>
    );
}

function Lane({ title, round, phase, finished, stats }) {
    const W = X0 * 2 + CELL * SCAN_INPUT.length;
    const touched = new Set(round.ops.map((o) => o.to));
    const read = new Set(round.ops.filter((o) => o.from !== o.to).map((o) => o.from));
    return (
        <section className="scan-lane" aria-label={title}>
            <p className="scan-head">
                <b>{title}</b> <span className="meta">{round.label}</span>
            </p>
            <svg viewBox={`0 0 ${W} 104`} role="img" aria-label={`${title}: ${round.values.join(', ')}`}>
                {round.ops
                    .filter((o) => o.from !== o.to)
                    .map((o) => {
                        const a = cx(o.from);
                        const b = cx(o.to);
                        const h = Math.min(44, 14 + Math.abs(b - a) / 5);
                        return (
                            <g key={`${o.from}-${o.to}`} className={`scan-arc kind-${o.kind || 'add'}`}>
                                <path d={`M${a} 52 C${a} ${52 - h}, ${b} ${52 - h}, ${b} 52`} />
                                <path d={`M${b - 4} 46 L${b} 52 L${b + 4} 46`} />
                            </g>
                        );
                    })}
                {round.values.map((v, i) => (
                    <g key={i} className={`scan-cell ${touched.has(i) ? 'is-write' : ''} ${read.has(i) ? 'is-read' : ''} ${finished ? 'is-final' : ''}`}>
                        <rect x={X0 + i * CELL + 3} y="56" width={CELL - 6} height="34" rx="2" />
                        <text x={cx(i)} y="78" textAnchor="middle" className="num">
                            {v}
                        </text>
                        <text x={cx(i)} y="102" textAnchor="middle" className="scan-idx">
                            {i}
                        </text>
                    </g>
                ))}
            </svg>
            <p className="meta scan-stats">
                {phase && phase !== 'input' && <span className="scan-phase">{phaseName[phase]}</span>} {stats}
            </p>
        </section>
    );
}

const phaseName = { up: 'upsweep', clear: 'clear', down: 'downsweep', inclusive: 'finish' };

// The measured CPU results, kept apart from the animation above.
export function ScanTimings() {
    const cols = prefixScan.columns;
    return (
        <div className="figure-frame scan-times">
            <div className="figure-bar">
                <p className="meta">Wall-clock time, {prefixScan.build}</p>
                <span className="tag-illustrative tag-measured">Measured · CPU</span>
            </div>
            {prefixScan.rows.map((row) => {
                const max = Math.max(...cols.map((c) => row[c.id]));
                return (
                    <table key={row.n} className="scan-chart">
                        <caption>
                            <span className="meta">{row.label} elements</span>
                        </caption>
                        <tbody>
                            {cols.map((c) => (
                                <tr key={c.id} className={c.id === 'blelloch' ? 'is-blelloch' : ''}>
                                    <th scope="row">{c.label}</th>
                                    <td>
                                        <div className="bc-track">
                                            <div className="bc-fill" style={{ width: `${(row[c.id] / max) * 82}%` }} />
                                            <span className="bc-val num" style={{ left: `${(row[c.id] / max) * 82}%` }}>
                                                {row[c.id].toFixed(2)} ms
                                            </span>
                                        </div>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                );
            })}
            <p className="figure-foot meta">Each size has its own axis starting at zero. Lower is faster.</p>
        </div>
    );
}

export function ScanPreview() {
    const vals = BLE[3].values;
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <text x="0" y="16" className="lab-axis">
                upsweep
            </text>
            {[1, 3, 5, 7].map((i) => (
                <path key={i} d={`M${i * 36 + 1} 52 C${i * 36 + 1} 32, ${(i + 1) * 36 - 18} 32, ${i * 36 + 18} 52`} className="lab-arc" />
            ))}
            {vals.map((v, i) => (
                <g key={i}>
                    <rect x={i * 36 + 4} y="56" width="30" height="30" className={i % 2 ? 'lab-cell is-active' : 'lab-cell is-live'} />
                    <text x={i * 36 + 19} y="76" textAnchor="middle" className="lab-axis">
                        {v}
                    </text>
                </g>
            ))}
        </svg>
    );
}
