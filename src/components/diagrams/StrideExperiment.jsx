import { useId, useState } from 'react';
import { matmulCpu, matmulCuda } from '../../content/benchmarks';
import { COLS, LANES, REGION, ROWS, strideAccess } from '../../lib/stride';

// Eight lanes each read one float from an 8 × 8 row-major matrix. Every value
// shown is calculated from the addresses in lib/stride.js. Nothing is timed.

const PATTERNS = [
    { id: 1, label: 'Adjacent' },
    { id: 2, label: 'Stride 2' },
    { id: 8, label: 'Stride 8' },
];

const maxStart = (stride) => ROWS * COLS - 1 - (LANES - 1) * stride;
const hex = (n) => '0x' + n.toString(16).toUpperCase().padStart(3, '0');

const CELL = 44;
const PAD_L = 74;
const PAD_T = 30;
const W = PAD_L + COLS * CELL + 16;
const H = PAD_T + ROWS * CELL + 12;

function Matrix({ access, compact = false }) {
    const laneOf = new Map(access.elements.map((e, lane) => [e, lane]));
    const touched = new Set(access.regions);
    return (
        <svg viewBox={`0 0 ${W} ${H}`} className="lab-matrix" role="img" aria-label={`Matrix with ${access.regions.length} of 8 rows touched`}>
            <defs>
                <pattern id="lab-hatch" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                    <line x1="0" y1="0" x2="0" y2="5" className="lab-hatch-line" />
                </pattern>
            </defs>
            {Array.from({ length: COLS }, (_, c) => (
                <text key={c} x={PAD_L + c * CELL + CELL / 2} y={PAD_T - 10} className="lab-axis" textAnchor="middle">
                    {c}
                </text>
            ))}
            {Array.from({ length: ROWS }, (_, r) => {
                const y = PAD_T + r * CELL;
                const isTouched = touched.has(r);
                return (
                    <g key={r}>
                        {!compact && (
                            <text x={PAD_L - 12} y={y + CELL / 2 + 4} className="lab-axis" textAnchor="end">
                                {hex(r * REGION)}
                            </text>
                        )}
                        <rect
                            x={PAD_L}
                            y={y}
                            width={COLS * CELL}
                            height={CELL}
                            fill="url(#lab-hatch)"
                            className="lab-region"
                            style={{ opacity: isTouched ? 1 : 0 }}
                        />
                        {Array.from({ length: COLS }, (_, c) => {
                            const e = r * COLS + c;
                            const lane = laneOf.get(e);
                            const active = lane !== undefined;
                            return (
                                <g key={c}>
                                    <rect
                                        x={PAD_L + c * CELL + 4}
                                        y={y + 4}
                                        width={CELL - 8}
                                        height={CELL - 8}
                                        className={active ? 'lab-cell is-active' : 'lab-cell'}
                                    />
                                    {active && (
                                        <text x={PAD_L + c * CELL + CELL / 2} y={y + CELL / 2 + 4} className="lab-lane" textAnchor="middle">
                                            {lane}
                                        </text>
                                    )}
                                </g>
                            );
                        })}
                        <rect x={PAD_L} y={y} width={COLS * CELL} height={CELL} className={isTouched ? 'lab-row is-touched' : 'lab-row'} />
                    </g>
                );
            })}
        </svg>
    );
}

export function StridePreview() {
    return <Matrix access={strideAccess(8, 2)} compact />;
}

export default function StrideExperiment({ showMeasured = true }) {
    const [stride, setStride] = useState(1);
    const [start, setStart] = useState(0);
    const access = strideAccess(stride, start);
    const id = useId();
    const limit = maxStart(stride);

    const choose = (s) => {
        setStride(s);
        setStart((v) => Math.min(v, maxStart(s)));
    };
    const reset = () => {
        setStride(1);
        setStart(0);
    };

    return (
        <div className="figure-frame lab">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Access pattern">
                    {PATTERNS.map((p) => (
                        <button key={p.id} type="button" aria-pressed={stride === p.id} onClick={() => choose(p.id)}>
                            {p.label}
                        </button>
                    ))}
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <label htmlFor={`${id}-start`} className="meta">
                        Lane 0 reads element
                    </label>
                    <button type="button" className="btn" onClick={() => setStart((v) => Math.max(0, v - 1))} disabled={start <= 0} aria-label="Start one element earlier">
                        −
                    </button>
                    <output id={`${id}-start`} className="mono num" style={{ minWidth: '2ch', textAlign: 'center' }} aria-live="polite">
                        {start}
                    </output>
                    <button type="button" className="btn" onClick={() => setStart((v) => Math.min(limit, v + 1))} disabled={start >= limit} aria-label="Start one element later">
                        +
                    </button>
                    <button type="button" className="btn" onClick={reset}>
                        Reset
                    </button>
                </div>
            </div>

            <div className="lab-body">
                <div className="lab-matrix-wrap">
                    <Matrix access={access} />
                    <p className="caption">
                        8 × 8 floats, row-major, starting on a 32-byte boundary. One row is 32 bytes, so each
                        row is exactly one aligned region. Numbers in cells are lane IDs. A real warp has 32
                        lanes; this one has 8 so it fits.
                    </p>
                </div>

                <div className="lab-readout" aria-live="polite">
                    <p className="tag-illustrative">Calculated</p>
                    <dl className="lab-stats">
                        <div>
                            <dt>Regions touched</dt>
                            <dd className="num">{access.regions.length}</dd>
                        </div>
                        <div>
                            <dt>Bytes moved</dt>
                            <dd className="num">{access.moved}</dd>
                        </div>
                        <div>
                            <dt>Bytes the lanes asked for</dt>
                            <dd className="num">{access.used}</dd>
                        </div>
                        <div>
                            <dt>Useful</dt>
                            <dd className="num">{Math.round(access.efficiency * 1000) / 10}%</dd>
                        </div>
                    </dl>
                    <details className="lab-addresses">
                        <summary className="meta">Addresses</summary>
                        <ol className="mono num">
                            {access.addresses.map((a, lane) => (
                                <li key={lane}>
                                    lane {lane} → element {access.elements[lane]} → {hex(a)} → region {Math.floor(a / REGION)}
                                </li>
                            ))}
                        </ol>
                    </details>
                </div>
            </div>

            {showMeasured && (
                <div className="figure-foot lab-measured">
                    <p className="tag-illustrative tag-measured">Measured, separately</p>
                    <p className="meta" style={{ marginTop: 8, maxWidth: '62em' }}>
                        These come from my matrix-multiply kernels, not from this diagram. On one CPU thread at N = 1024,
                        walking B down a column ran at {matmulCpu.rows[0].gflops} GFLOP/s and the tuned version at{' '}
                        {matmulCpu.rows[2].gflops} GFLOP/s. The untiled CUDA kernel reached {matmulCuda.gflops} GFLOP/s.
                        The diagram explains a mechanism; it doesn't predict those numbers.
                    </p>
                </div>
            )}
        </div>
    );
}
