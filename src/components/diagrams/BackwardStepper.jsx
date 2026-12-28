import { useState } from 'react';

/*
 * One query attending over three keys, forward and backward, with every
 * number computed here. The arena underneath is a sketch of the idea (bump
 * allocation, everything released together at the end of the step), not a
 * reproduction of my allocator.
 */

const q = [1, 0];
const K = [
    [1, 0],
    [0, 1],
    [1, 1],
];
const v = [1, 2, 3];
const d = 2;
const scale = 1 / Math.sqrt(d);

const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
const s = K.map((k) => dot(q, k) * scale);
const e = s.map(Math.exp);
const Z = e.reduce((a, b) => a + b, 0);
const p = e.map((x) => x / Z);
const out = dot(p, v);
const dout = 1;
const dp = v.map((x) => x * dout);
const dv = p.map((x) => x * dout);
const pdp = dot(p, dp);
const ds = p.map((pi, i) => pi * (dp[i] - pdp));
const dq = [0, 1].map((c) => ds.reduce((acc, dsi, i) => acc + dsi * K[i][c] * scale, 0));

const f = (x) => (Math.abs(x) < 5e-5 ? '0.000' : x.toFixed(3));
const vec = (a) => `[${a.map(f).join(', ')}]`;

// Tensors in the order the arena hands them out. size is the element count.
const TENSORS = {
    q: { size: 2, kind: 'input' },
    K: { size: 6, kind: 'input' },
    v: { size: 3, kind: 'input' },
    s: { size: 3, kind: 'act' },
    p: { size: 3, kind: 'act' },
    out: { size: 1, kind: 'act' },
    dout: { size: 1, kind: 'grad' },
    dp: { size: 3, kind: 'grad' },
    dv: { size: 3, kind: 'grad' },
    ds: { size: 3, kind: 'grad' },
    dq: { size: 2, kind: 'grad' },
};
const ORDER = Object.keys(TENSORS);

const STEPS = [
    {
        phase: 'Forward',
        title: 'Inputs',
        math: `q = ${vec(q)}    K = ${K.map(vec).join(' ')}    v = ${vec(v)}`,
        alloc: ['q', 'K', 'v'],
        reads: [],
        note: 'One query, three keys, three scalar values. Already in the arena from earlier operations.',
    },
    {
        phase: 'Forward',
        title: 'Scores',
        math: `s = K·q / √${d} = ${vec(s)}`,
        alloc: ['s'],
        reads: ['q', 'K'],
        note: 'q and K are read here and read again on the way back. They have to outlive this line.',
    },
    {
        phase: 'Forward',
        title: 'Softmax',
        math: `p = softmax(s) = ${vec(p)}`,
        alloc: ['p'],
        reads: ['s'],
        saved: ['p'],
        note: 'Softmax’s backward pass is written in terms of its own output, so p is saved.',
    },
    {
        phase: 'Forward',
        title: 'Weighted sum',
        math: `out = p·v = ${f(out)}`,
        alloc: ['out'],
        reads: ['p', 'v'],
        note: 'End of the forward pass. In NumPy, nothing here needs freeing; Python tracks who still refers to what.',
    },
    {
        phase: 'Backward',
        title: 'Gradient arrives',
        math: `∂L/∂out = ${f(dout)}`,
        alloc: ['dout'],
        reads: [],
        note: 'Pretend the loss is just out, so the incoming gradient is 1.',
    },
    {
        phase: 'Backward',
        title: 'Through the sum',
        math: `∂L/∂p = v·${f(dout)} = ${vec(dp)}    ∂L/∂v = p·${f(dout)} = ${vec(dv)}`,
        alloc: ['dp', 'dv'],
        reads: ['v', 'p', 'dout'],
        note: 'Both inputs of the forward product come back: v for one gradient, p for the other.',
    },
    {
        phase: 'Backward',
        title: 'Through softmax',
        math: `∂L/∂s = p ⊙ (∂L/∂p − ⟨p, ∂L/∂p⟩) = ${vec(ds)}`,
        alloc: ['ds'],
        reads: ['p', 'dp'],
        note: 'This is the line that needs p. After it, nothing reads p again.',
    },
    {
        phase: 'Backward',
        title: 'Through the scores',
        math: `∂L/∂q = Kᵀ·∂L/∂s / √${d} = ${vec(dq)}`,
        alloc: ['dq'],
        reads: ['K', 'ds'],
        note: 'K is read one last time. Every tensor allocated this step has now had its final use.',
    },
    {
        phase: 'Reset',
        title: 'Release',
        math: 'arena.reset()',
        alloc: [],
        reads: [],
        reset: true,
        note: 'An arena gives memory out by bumping a pointer and takes it all back at once. The question it forces is when “at once” is safe.',
    },
];

export default function BackwardStepper() {
    const [i, setI] = useState(0);
    const step = STEPS[i];
    const allocated = new Set(STEPS.slice(0, i + 1).flatMap((st) => st.alloc));
    const saved = new Set(STEPS.slice(0, i + 1).flatMap((st) => st.saved || []));
    const total = ORDER.reduce((a, k) => a + TENSORS[k].size, 0);

    return (
        <div className="figure-frame bs">
            <div className="figure-bar">
                <div className="bs-steps" role="group" aria-label="Steps">
                    {STEPS.map((st, k) => (
                        <button
                            key={k}
                            type="button"
                            className={`bs-dot ${k === i ? 'is-current' : ''} ${st.phase === 'Backward' ? 'is-back' : ''}`}
                            aria-label={`Step ${k + 1}: ${st.title}`}
                            aria-current={k === i ? 'step' : undefined}
                            onClick={() => setI(k)}
                        />
                    ))}
                </div>
                <span className="tag-illustrative">Numbers computed live · arena is a sketch</span>
            </div>

            <div className="bs-body">
                <p className="meta">
                    {step.phase} · step {i + 1} of {STEPS.length}
                </p>
                <h3 className="bs-title">{step.title}</h3>
                <p className="bs-math mono">{step.math}</p>
                <p className="bs-note" aria-live="polite">
                    {step.note}
                </p>
            </div>

            <div className="bs-arena" aria-label="Arena">
                <div className="bs-arena-head meta">
                    <span>Arena</span>
                    <span className="num">
                        {step.reset ? 0 : ORDER.filter((k) => allocated.has(k)).reduce((a, k) => a + TENSORS[k].size, 0)} / {total} floats in use
                    </span>
                </div>
                <div className="bs-blocks" style={{ gridTemplateColumns: ORDER.map((k) => `${TENSORS[k].size}fr`).join(' ') }}>
                    {ORDER.map((k) => {
                        const live = allocated.has(k) && !step.reset;
                        const cls = [
                            'bs-block',
                            `kind-${TENSORS[k].kind}`,
                            live ? 'is-live' : '',
                            step.alloc.includes(k) ? 'is-new' : '',
                            step.reads.includes(k) ? 'is-read' : '',
                            saved.has(k) && live ? 'is-saved' : '',
                        ].join(' ');
                        return (
                            <div key={k} className={cls}>
                                <span className="mono">{k}</span>
                            </div>
                        );
                    })}
                </div>
                <p className="bs-legend meta">
                    <span className="lg lg-read" /> read in this step <span className="lg lg-new" /> allocated in this step <span className="lg lg-saved" /> saved for backward
                </p>
            </div>

            <div className="figure-foot pd-controls">
                <button type="button" className="btn" onClick={() => setI((k) => Math.max(0, k - 1))} disabled={i === 0}>
                    ← Back
                </button>
                <button type="button" className="btn" onClick={() => setI((k) => Math.min(STEPS.length - 1, k + 1))} disabled={i === STEPS.length - 1}>
                    Next step →
                </button>
                {i === STEPS.length - 1 && (
                    <button type="button" className="btn" onClick={() => setI(0)}>
                        Start over
                    </button>
                )}
            </div>
        </div>
    );
}
