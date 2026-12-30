import { useState } from 'react';

/*
 * Three characters through one attention head, forward and backward, with
 * every number computed here. The weights are tiny and chosen by hand so the
 * arithmetic stays readable, but every value follows from the line before
 * it. The arena and the tape underneath are sketches of the ideas (bump
 * allocation released at the end of the step; operations recorded going
 * forward and replayed in reverse), not reproductions of my C++ code.
 */

const TOKENS = ['c', 'a', 't'];
const IDS = [2, 0, 19];
// Embedding rows for those three ids. Real rows are 256 wide; these are 2.
const X = [
    [1, 0],
    [0, 1],
    [1, 1],
];
const Wq = [
    [1, 0],
    [0, 0],
];
const Wk = [
    [1, 0],
    [0, 1],
];
const Wv = [[1], [2]];
const d = 2;
const scale = 1 / Math.sqrt(d);

const matvec = (x, W) => W[0].map((_, c) => x.reduce((acc, xi, r) => acc + xi * W[r][c], 0));
const q = matvec(X[2], Wq);
const K = X.map((x) => matvec(x, Wk));
const v = X.map((x) => matvec(x, Wv)[0]);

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
// Wq's gradient: the last token's embedding times dq (an outer product).
const dWq = X[2].map((xi) => dq.map((g) => xi * g));
const mat = (m) => `[${m.map(vec).join(' ')}]`;

const f = (x) => (Math.abs(x) < 5e-5 ? '0.000' : x.toFixed(3));
const vec = (a) => `[${a.map(f).join(', ')}]`;

// Tensors in the order the arena hands them out. size is the element count.
const TENSORS = {
    ids: { size: 3, kind: 'input' },
    x: { size: 6, kind: 'act' },
    q: { size: 2, kind: 'act' },
    K: { size: 6, kind: 'act' },
    v: { size: 3, kind: 'act' },
    s: { size: 3, kind: 'act' },
    p: { size: 3, kind: 'act' },
    out: { size: 1, kind: 'act' },
    dout: { size: 1, kind: 'grad' },
    dp: { size: 3, kind: 'grad' },
    dv: { size: 3, kind: 'grad' },
    ds: { size: 3, kind: 'grad' },
    dq: { size: 2, kind: 'grad' },
    dWq: { size: 4, kind: 'grad' },
};

// What the autograd tape records going forward, in order.
const TAPE = ['embed', 'project', 'scores', 'softmax', 'weighted sum'];
const ORDER = Object.keys(TENSORS);

const STEPS = [
    {
        phase: 'Forward',
        title: 'Input tokens',
        code: 'ids = encode("cat")',
        math: `"${TOKENS.join('')}" → ids ${vec(IDS).replace(/\.000/g, '')}`,
        alloc: ['ids'],
        reads: [],
        note: 'Character-level, so every character is one token. Position 3, the t, is the one asking the question.',
    },
    {
        phase: 'Forward',
        title: 'Embeddings',
        code: 'x = E[ids]',
        math: `x = ${mat(X)}`,
        alloc: ['x'],
        reads: ['ids'],
        tape: 'embed',
        note: 'Each id picks a row of the embedding table. The rows here are two numbers wide instead of 256.',
    },
    {
        phase: 'Forward',
        title: 'Projections',
        code: 'q, K, v = x[-1] @ Wq, x @ Wk, x @ Wv',
        math: `q = ${vec(q)}    K = ${mat(K)}    v = ${vec(v)}`,
        alloc: ['q', 'K', 'v'],
        reads: ['x'],
        saved: ['x'],
        tape: 'project',
        note: 'Three matrix multiplies. x is saved: the gradients for Wq, Wk and Wv are written in terms of it.',
    },
    {
        phase: 'Forward',
        title: 'Scores',
        code: 's = K @ q / np.sqrt(d)',
        math: `s = K·q / √${d} = ${vec(s)}`,
        alloc: ['s'],
        reads: ['q', 'K'],
        saved: ['K'],
        tape: 'scores',
        note: 'The last position can see all three, so the causal mask hides nothing here. K is read again on the way back, so it has to outlive this line.',
    },
    {
        phase: 'Forward',
        title: 'Softmax',
        code: 'p = softmax(s)',
        math: `p = softmax(s) = ${vec(p)}`,
        alloc: ['p'],
        reads: ['s'],
        saved: ['p'],
        tape: 'softmax',
        note: 'Softmax’s backward pass is written in terms of its own output, so p is saved.',
    },
    {
        phase: 'Forward',
        title: 'Weighted sum',
        code: 'out = p @ v',
        math: `out = p·v = ${f(out)}`,
        alloc: ['out'],
        reads: ['p', 'v'],
        saved: ['v'],
        tape: 'weighted sum',
        note: 'End of the forward pass. In NumPy, nothing here needs freeing; Python tracks who still refers to what.',
    },
    {
        phase: 'Backward',
        title: 'Gradient arrives',
        code: 'dout = 1.0',
        math: `∂L/∂out = ${f(dout)}`,
        alloc: ['dout'],
        reads: [],
        note: 'Pretend the loss is just out, so the incoming gradient is 1.',
    },
    {
        phase: 'Backward',
        title: 'Through the sum',
        code: 'dp, dv = v * dout, p * dout',
        math: `∂L/∂p = v·${f(dout)} = ${vec(dp)}    ∂L/∂v = p·${f(dout)} = ${vec(dv)}`,
        alloc: ['dp', 'dv'],
        reads: ['v', 'p', 'dout'],
        pop: 'weighted sum',
        note: 'Both inputs of the forward product come back: v for one gradient, p for the other.',
    },
    {
        phase: 'Backward',
        title: 'Through softmax',
        code: 'ds = p * (dp - (p * dp).sum())',
        math: `∂L/∂s = p ⊙ (∂L/∂p − ⟨p, ∂L/∂p⟩) = ${vec(ds)}`,
        alloc: ['ds'],
        reads: ['p', 'dp'],
        pop: 'softmax',
        note: 'This is the line that needs p. After it, nothing reads p again.',
    },
    {
        phase: 'Backward',
        title: 'Through the scores',
        code: 'dq = (K.T @ ds) / np.sqrt(d)',
        math: `∂L/∂q = Kᵀ·∂L/∂s / √${d} = ${vec(dq)}`,
        alloc: ['dq'],
        reads: ['K', 'ds'],
        pop: 'scores',
        note: 'K is read for the last time.',
    },
    {
        phase: 'Backward',
        title: 'Into the weights',
        code: 'dWq = np.outer(x[-1], dq)',
        math: `∂L/∂Wq = x₃ᵀ·∂L/∂q = ${mat(dWq)}`,
        alloc: ['dWq'],
        reads: ['x', 'dq'],
        pop: 'project',
        note: 'Here’s why x was saved. Wk and Wv get their gradients the same way; they’re left out to keep the strip short. Every tensor from this step has now had its last use.',
    },
    {
        phase: 'Reset',
        title: 'Release',
        code: 'arena.reset()',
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
    const go = (k) => setI(Math.max(0, Math.min(STEPS.length - 1, k)));
    const onKeyDown = (e) => {
        if (e.target.closest('button')) return;
        if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
            e.preventDefault();
            go(i + 1);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
            e.preventDefault();
            go(i - 1);
        }
    };
    const allocated = new Set(STEPS.slice(0, i + 1).flatMap((st) => st.alloc));
    const saved = new Set(STEPS.slice(0, i + 1).flatMap((st) => st.saved || []));
    const recorded = new Set(STEPS.slice(0, i + 1).map((st) => st.tape).filter(Boolean));
    const popped = new Set(STEPS.slice(0, i + 1).map((st) => st.pop).filter(Boolean));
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
                <span className="tag-illustrative">Numbers computed live · code and arena are sketches</span>
            </div>

            <div className="bs-split" tabIndex={0} onKeyDown={onKeyDown} aria-label="Attention forward and backward. Arrow keys step through it.">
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
                <ol className="bs-code code-lines" aria-label="The same steps as code">
                    {STEPS.map((st, k) => (
                        <li key={k} className={st.phase === 'Backward' ? 'is-back' : ''}>
                            <button type="button" aria-pressed={k === i} onClick={() => setI(k)}>
                                <code>{st.code}</code>
                            </button>
                        </li>
                    ))}
                </ol>
            </div>

            <div className="bs-tape" aria-label="Autograd tape">
                <span className="meta">Tape</span>
                <ol>
                    {TAPE.map((op) => {
                        const live = recorded.has(op) && !step.reset;
                        const cls = ['bs-op', live ? 'is-on' : '', popped.has(op) && live ? 'is-popped' : '', step.tape === op || step.pop === op ? 'is-now' : ''].join(' ');
                        return (
                            <li key={op} className={cls}>
                                <code>{op}</code>
                            </li>
                        );
                    })}
                </ol>
                <span className="meta bs-tape-hint">{step.pop ? `replaying ${step.pop}` : step.tape ? `recorded ${step.tape}` : step.phase === 'Backward' ? 'walked in reverse' : ''}</span>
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

// A small static picture for Lab cards.
export function ArenaPreview() {
    const blocks = [3, 6, 2, 6, 3, 3, 3, 1, 1, 3, 3, 3, 2, 4];
    const total = blocks.reduce((a, b) => a + b, 0);
    let x = 0;
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <text x="0" y="22" className="lab-axis">p = softmax(s)</text>
            {blocks.map((b, i) => {
                const w = (b / total) * 300;
                const r = <rect key={i} x={x + 1} y="44" width={w - 2} height="40" className={i === 6 ? 'lab-cell is-active' : i < 8 ? 'lab-cell is-live' : 'lab-cell'} />;
                x += w;
                return r;
            })}
            <text x="0" y="108" className="lab-axis">arena</text>
        </svg>
    );
}
