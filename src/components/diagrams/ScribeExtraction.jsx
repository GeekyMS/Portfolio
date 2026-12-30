import { useState } from 'react';

/*
 * A made-up two-column paper, and one pass through Scribe's loop: the
 * extractor proposes start and end snippets, the gate looks for them in the
 * page's text blocks, the verifier checks the section, and its feedback goes
 * into a second attempt. The stages follow the v4 pipeline in the Project
 * Scribe README; the paper, the snippets and the feedback are invented.
 */

const PAGE_W = 420;
const COL = [{ x: 26, w: 174 }, { x: 220, w: 174 }];
const LINE = 9;

// Blocks in reading order. lines = number of text lines.
const SPEC = [
    { id: 'h1', col: 0, heading: '1  Introduction' },
    { id: 'p1', col: 0, lines: 7 },
    { id: 'p2', col: 0, lines: 6 },
    { id: 'h2', col: 0, heading: '2  Related Work' },
    { id: 'p3', col: 0, lines: 7, start: true },
    { id: 'p4', col: 0, lines: 9 },
    { id: 'p5', col: 1, lines: 8, end: true },
    { id: 'h3', col: 1, heading: '3  Method' },
    { id: 'p6', col: 1, lines: 7, leak: true },
    { id: 'p7', col: 1, lines: 9 },
];

const BLOCKS = (() => {
    const y = [82, 82];
    return SPEC.map((b) => {
        const h = b.heading ? 16 : b.lines * LINE + 4;
        const out = { ...b, x: COL[b.col].x, w: COL[b.col].w, y: y[b.col], h };
        y[b.col] += h + (b.heading ? 6 : 12);
        return out;
    });
})();
const block = (id) => BLOCKS.find((b) => b.id === id);
const lastLine = (b) => ({ x: b.x, y: b.y + b.h - LINE - 2, w: b.w * 0.62, h: LINE });
const firstLine = (b) => ({ x: b.x, y: b.y, w: b.w, h: LINE + 1 });

const STEPS = [
    {
        title: 'Propose boundaries',
        stage: 'Extractor',
        attempt: 1,
        start: '“Earlier work on citation checking has mostly…”',
        end: '“…we describe our approach in the next section.”',
        text: 'The extractor reads the text in sliding windows and returns two snippets: where it thinks the related work starts and where it ends. Nothing is cut out of the paper yet.',
        show: [],
    },
    {
        title: 'Find them in the PDF',
        stage: 'Extraction gate',
        attempt: 1,
        text: 'The gate searches the page’s text blocks for each snippet and records the block and bounding box it lands in. The start is in the first paragraph under the heading. The end turns up in the next column, under “3 Method”.',
        show: ['start', 'end-leak'],
    },
    {
        title: 'Grounding checks',
        stage: 'Extraction gate',
        attempt: 1,
        text: 'Both snippets exist verbatim, so the gate passes and the region between them is extracted. If either one hadn’t been found, the attempt would have gone to error analysis instead of the verifier.',
        show: ['start', 'end-leak', 'region-leak'],
        checks: [
            ['start snippet found', true],
            ['end snippet found', true],
            ['start comes before end', true],
        ],
    },
    {
        title: 'Verify the section',
        stage: 'Verifier',
        attempt: 1,
        text: 'The verifier reads what was extracted. It’s the right section, but it runs past the “3 Method” heading and takes the first paragraph of the method with it.',
        show: ['start', 'end-leak', 'region-leak', 'flag'],
        verdict: { ok: false, text: 'Adjacent section included: the extract crosses the “3 Method” heading.' },
    },
    {
        title: 'Corrected extraction',
        stage: 'Extractor, attempt 2',
        attempt: 2,
        start: '“Earlier work on citation checking has mostly…”',
        end: '“…none of them check the cited source itself.”',
        text: 'The verifier’s note goes back to the extractor as correction context. The second attempt ends on the last sentence before the heading, the gate finds both snippets, and the verifier accepts it. Scribe allows up to three attempts.',
        show: ['start', 'end', 'region'],
        checks: [
            ['start snippet found', true],
            ['end snippet found', true],
            ['start comes before end', true],
        ],
        verdict: { ok: true, text: 'Accepted: one section, nothing from the neighbours.' },
    },
];

export default function ScribeExtraction() {
    const [i, setI] = useState(0);
    const step = STEPS[i];
    const go = (k) => setI(Math.max(0, Math.min(STEPS.length - 1, k)));
    const show = new Set(step.show);
    const proposal = STEPS.slice(0, i + 1).reverse().find((s) => s.start);
    const onKeyDown = (e) => {
        if (e.target.closest('button')) return;
        if (e.key === 'ArrowRight') {
            e.preventDefault();
            go(i + 1);
        } else if (e.key === 'ArrowLeft') {
            e.preventDefault();
            go(i - 1);
        }
    };

    const p3 = block('p3');
    const p4 = block('p4');
    const p5 = block('p5');
    const p6 = block('p6');
    const h3 = block('h3');

    return (
        <div className="figure-frame sx">
            <div className="figure-bar">
                <ol className="sx-steps" aria-label="Stages">
                    {STEPS.map((s, k) => (
                        <li key={k}>
                            <button type="button" aria-current={k === i ? 'step' : undefined} onClick={() => setI(k)}>
                                <span className="num">{k + 1}</span> {s.title}
                            </button>
                        </li>
                    ))}
                </ol>
                <span className="tag-illustrative">Illustrative · made-up paper</span>
            </div>

            <div className="sx-body" tabIndex={0} onKeyDown={onKeyDown} aria-label="Scribe extraction, step by step. Left and right arrows move between stages.">
                <svg viewBox={`0 0 ${PAGE_W} 470`} className="sx-page" role="img" aria-label={`A two-column paper page. ${step.title}.`}>
                    <rect x="8" y="8" width={PAGE_W - 16} height="454" className="sx-sheet" />
                    <rect x="90" y="28" width="240" height="11" className="sx-title" />
                    <rect x="140" y="46" width="140" height="6" className="sx-line" />
                    <rect x="26" y="66" width="368" height="1" className="sx-rule" />
                    {BLOCKS.map((b) =>
                        b.heading ? (
                            <text key={b.id} x={b.x} y={b.y + 12} className="sx-heading">
                                {b.heading}
                            </text>
                        ) : (
                            <g key={b.id}>
                                {Array.from({ length: b.lines }, (_, k) => (
                                    <rect key={k} x={b.x} y={b.y + 2 + k * LINE} width={k === b.lines - 1 ? b.w * 0.62 : b.w} height="4.5" className="sx-line" />
                                ))}
                            </g>
                        ),
                    )}

                    {show.has('region-leak') && <Region parts={[span(p3, p4), span(p5, p6)]} className="sx-region is-leak" />}
                    {show.has('region') && <Region parts={[span(p3, p4), span(p5, p5)]} className="sx-region" />}
                    {show.has('start') && <Mark r={firstLine(p3)} label="start" />}
                    {show.has('end-leak') && <Mark r={lastLine(p6)} label="end" />}
                    {show.has('end') && <Mark r={lastLine(p5)} label="end" />}
                    {show.has('flag') && (
                        <g className="sx-flag">
                            <rect x={h3.x - 4} y={h3.y - 2} width={h3.w + 8} height={h3.h + 4} />
                            <text x={h3.x + h3.w} y={h3.y - 6} textAnchor="end">
                                crosses a heading
                            </text>
                        </g>
                    )}
                </svg>

                <div className="sx-side" aria-live="polite">
                    <p className="meta">
                        {step.stage} · attempt {step.attempt} of up to 3
                    </p>
                    <h3 className="sx-title-h">{step.title}</h3>
                    <p>{step.text}</p>
                    {proposal && (
                        <dl className="sx-snips">
                            <dt className="meta">Start snippet</dt>
                            <dd>{proposal.start}</dd>
                            <dt className="meta">End snippet</dt>
                            <dd>{proposal.end}</dd>
                        </dl>
                    )}
                    {step.checks && (
                        <ul className="sx-checks">
                            {step.checks.map(([c, ok]) => (
                                <li key={c} className={ok ? 'is-ok' : 'is-bad'}>
                                    <span aria-hidden="true">{ok ? '✓' : '✗'}</span> {c}
                                </li>
                            ))}
                        </ul>
                    )}
                    {step.verdict && <p className={`sx-verdict ${step.verdict.ok ? 'is-ok' : 'is-bad'}`}>{step.verdict.text}</p>}
                </div>
            </div>

            <div className="figure-foot pd-controls">
                <button type="button" className="btn" onClick={() => go(i - 1)} disabled={i === 0}>
                    ← Back
                </button>
                <span className="meta num">
                    {i + 1} / {STEPS.length}
                </span>
                <button type="button" className="btn btn-primary" onClick={() => go(i + 1)} disabled={i === STEPS.length - 1}>
                    Next →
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

const span = (a, b) => ({ x: a.x - 4, y: a.y - 3, w: a.w + 8, h: b.y + b.h - a.y + 6 });

function Region({ parts, className }) {
    return (
        <g className={className}>
            {parts.map((r, k) => (
                <rect key={k} x={r.x} y={r.y} width={r.w} height={r.h} />
            ))}
        </g>
    );
}

function Mark({ r, label }) {
    return (
        <g className="sx-mark">
            <rect x={r.x - 2} y={r.y} width={r.w + 4} height={r.h} />
            <text x={r.x - 6} y={r.y + 7} textAnchor="end">
                {label}
            </text>
        </g>
    );
}

export function ScribePreview() {
    return (
        <svg viewBox="0 0 300 120" className="lab-preview" aria-hidden="true">
            <rect x="60" y="4" width="180" height="114" className="lab-cell" />
            {[0, 1].map((c) =>
                Array.from({ length: 9 }, (_, k) => (
                    <rect key={`${c}-${k}`} x={72 + c * 84} y={16 + k * 11} width="72" height="4" className={c === 0 && k > 3 ? 'lab-cell is-active' : 'lab-cell is-live'} />
                )),
            )}
        </svg>
    );
}
