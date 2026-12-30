import { useState } from 'react';
import { matmulCpu } from '../../content/benchmarks';

const N = 8;
const CELL = 30;
const PAD = 26;
const SIZE = N * CELL;

const MODES = {
    naive: {
        caption: 'For one element of C, k walks down a column of B. Every step lands in a different row, so a different cache line, and uses one value out of it.',
        cells: (r, c) => c === 5,
        lines: () => [0, 1, 2, 3, 4, 5, 6, 7],
    },
    transposed: {
        caption: 'With B transposed up front, the same values sit along one row of Bᵀ. One cache line now serves several steps of k in a row.',
        cells: (r) => r === 5,
        lines: () => [5],
    },
    tiled: {
        caption: 'Tiling works on a block small enough to stay in L1, so values are reused from cache many times before they are evicted.',
        cells: (r, c) => r < 4 && c < 4,
        lines: () => [0, 1, 2, 3],
        tile: true,
    },
};

export function CpuTable({ selected, onSelect }) {
    const max = Math.max(...matmulCpu.rows.map((r) => r.gflops));
    return (
        <table className="data-table">
            <caption className="sr-only">
                {matmulCpu.title}, {matmulCpu.size}
            </caption>
            <thead>
                <tr>
                    <th scope="col">Version</th>
                    <th scope="col" className="n">GFLOP/s</th>
                    <th scope="col" className="n">vs naive</th>
                    <th scope="col" className="bar-cell">
                        <span className="sr-only">Bar</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                {matmulCpu.rows.map((row, k) => {
                    const isSel = selected === row.id;
                    return (
                        <tr key={row.id} className={onSelect ? `selectable ${isSel ? 'is-selected' : ''}` : ''} onClick={onSelect ? () => onSelect(row.id) : undefined}>
                            <th scope="row" style={{ fontWeight: 500 }}>
                                {onSelect ? (
                                    <button type="button" className="row-button" aria-pressed={isSel} onClick={() => onSelect(row.id)}>
                                        {row.label}
                                    </button>
                                ) : (
                                    row.label
                                )}
                                <span className="meta" style={{ display: 'block' }}>
                                    {row.detail}
                                </span>
                            </th>
                            <td className="n">
                                {row.gflops.toFixed(2)}
                                {row.kind === 'derived' && <sup title={row.note}>*</sup>}
                            </td>
                            <td className="n">{row.speedup.toFixed(2)}×</td>
                            <td className="bar-cell">
                                <div className="bar-track">
                                    <div
                                        className={`bar-fill ${row.kind === 'derived' ? 'derived' : ''} ${k === matmulCpu.rows.length - 1 ? 'best' : ''}`}
                                        style={{ width: `${(row.gflops / max) * 100}%` }}
                                    />
                                </div>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}

export default function CpuAccess() {
    const [mode, setMode] = useState('naive');
    const m = MODES[mode];
    const lines = new Set(m.lines());
    const derived = matmulCpu.rows.find((r) => r.kind === 'derived');

    return (
        <div className="figure-frame">
            <div className="figure-bar">
                <span className="meta">
                    {matmulCpu.title} · {matmulCpu.size}
                </span>
                <span className="tag-illustrative tag-measured">Measured</span>
            </div>
            <div className="cpu-grid">
                <div style={{ padding: '6px 16px 0' }}>
                    <CpuTable selected={mode} onSelect={setMode} />
                    {derived && <p className="caption">* {derived.note}</p>}
                </div>
                <div className="cpu-diagram">
                    <svg viewBox={`0 0 ${SIZE + PAD * 2} ${SIZE + PAD * 2}`} className="cpu-svg" role="img" aria-label={m.caption}>
                        <text x={PAD} y={PAD - 9} className="lab-axis">
                            {mode === 'naive' ? 'B' : 'Bᵀ'}
                        </text>
                        {Array.from({ length: N }, (_, r) => (
                            <g key={r}>
                                <rect
                                    x={PAD - 6}
                                    y={PAD + r * CELL + 2}
                                    width={SIZE + 12}
                                    height={CELL - 4}
                                    className="cpu-line"
                                    style={{ opacity: lines.has(r) ? 1 : 0 }}
                                />
                                {Array.from({ length: N }, (_, c) => (
                                    <rect
                                        key={c}
                                        x={PAD + c * CELL + 3}
                                        y={PAD + r * CELL + 3}
                                        width={CELL - 6}
                                        height={CELL - 6}
                                        className={m.cells(r, c) ? 'lab-cell is-active' : 'lab-cell'}
                                    />
                                ))}
                            </g>
                        ))}
                        {m.tile && <rect x={PAD - 2} y={PAD - 2} width={CELL * 4 + 4} height={CELL * 4 + 4} className="art-tile" />}
                    </svg>
                    <p className="caption" aria-live="polite">
                        {m.caption} Drawn with 8 floats to a cache line for space; a typical 64-byte line holds 16.
                    </p>
                </div>
            </div>
        </div>
    );
}
