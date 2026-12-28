import { useState } from 'react';
import { citationCheck, extraction } from '../../content/benchmarks';

/*
 * A made-up paragraph with made-up sources, to show what the checker looks
 * at: a claim, the source it cites, and the passage that does or doesn't back
 * it up. None of this text comes from the evaluation set.
 */

const CLAIMS = [
    {
        id: 'a',
        before: 'Prior work found that adding retrieved passages to the prompt ',
        claim: 'improved answer accuracy on the benchmark',
        cite: 1,
        after: ', ',
        source: 'Source 1 (synthetic)',
        evidence: '…with retrieved passages included, accuracy on the held-out questions rose from 41% to 55%…',
        verdict: 'supported',
        why: 'The cited passage reports the same direction of effect on the same task.',
    },
    {
        id: 'b',
        before: 'and a later study ',
        claim: 'cut unsupported statements in half',
        cite: 2,
        after: '. ',
        source: 'Source 2 (synthetic)',
        evidence: '…the share of unsupported statements fell from 30% to 24%, a modest reduction…',
        verdict: 'unsupported',
        why: 'The source reports a 20% relative drop, not a halving. This is the kind of error that was planted on purpose.',
    },
    {
        id: 'c',
        before: 'Both rely on ',
        claim: 'a dense retriever trained on scientific abstracts',
        cite: 3,
        after: '.',
        source: 'Source 3 (synthetic)',
        evidence: '…we study tokenization choices for low-resource machine translation…',
        verdict: 'unsupported',
        why: 'The cited source is about something else entirely. The citation points at the wrong paper.',
    },
];

export function CitationChecker() {
    const [sel, setSel] = useState('b');
    const c = CLAIMS.find((x) => x.id === sel);
    return (
        <div className="figure-frame cc">
            <div className="figure-bar">
                <span className="meta">Pick a claim to check it against its source</span>
                <span className="tag-illustrative">Synthetic example</span>
            </div>
            <div className="cc-body">
                <div className="cc-paper">
                    <p className="meta">Related work (draft)</p>
                    <p className="cc-text">
                        {CLAIMS.map((x) => (
                            <span key={x.id}>
                                {x.before}
                                <button type="button" className="cc-claim" aria-pressed={sel === x.id} onClick={() => setSel(x.id)}>
                                    {x.claim} <sup>[{x.cite}]</sup>
                                </button>
                                {x.after}
                            </span>
                        ))}
                    </p>
                </div>
                <div className="cc-check" aria-live="polite">
                    <p className="meta">Cited: {c.source}</p>
                    <blockquote className="cc-evidence">{c.evidence}</blockquote>
                    <p className={`cc-verdict is-${c.verdict}`}>
                        <b>{c.verdict === 'supported' ? 'Supported' : 'Not supported'}</b> {c.why}
                    </p>
                </div>
            </div>
            <div className="figure-foot">
                <p className="pd-legend meta" style={{ marginTop: 0 }}>
                    Measured on the real checker: it detected {(citationCheck.rate * 100).toFixed(1)}% of {citationCheck.injected} deliberately injected citation errors ({citationCheck.detected} of {citationCheck.injected}, derived from the rate). That’s a detection rate on planted errors, not an overall accuracy.
                </p>
            </div>
        </div>
    );
}

// 25 papers: right before and after, gained by the new pipeline, still missed.
const { papers, before, after } = extraction;
const PAPERS = Array.from({ length: papers }, (_, i) => (i < before ? 'both' : i < after ? 'gained' : 'missed'));

export function PaperGrid() {
    const [showAfter, setShowAfter] = useState(true);
    const right = showAfter ? after : before;
    return (
        <div className="figure-frame">
            <div className="figure-bar">
                <div className="seg" role="group" aria-label="Pipeline version">
                    <button type="button" aria-pressed={!showAfter} onClick={() => setShowAfter(false)}>
                        Before
                    </button>
                    <button type="button" aria-pressed={showAfter} onClick={() => setShowAfter(true)}>
                        After
                    </button>
                </div>
                <span className="tag-illustrative tag-measured">Measured</span>
            </div>
            <div className="papers">
                <ol className="paper-grid" aria-label={`${papers} papers, ${right} extracted correctly`}>
                    {PAPERS.map((s, i) => {
                        const state = s === 'gained' && !showAfter ? 'missed' : s;
                        return (
                            <li key={i} className={`paper paper-${state}`}>
                                <span className="sr-only">
                                    Paper {i + 1}: {state === 'missed' ? 'missed' : 'correct'}
                                </span>
                            </li>
                        );
                    })}
                </ol>
                <div className="paper-key">
                    <p className="paper-big num" aria-live="polite">
                        {right} / {papers} <span className="meta">{Math.round((right / papers) * 100)}% correct</span>
                    </p>
                    <dl>
                        <div>
                            <dt>
                                <span className="paper paper-both" /> {before}
                            </dt>
                            <dd>right before and after</dd>
                        </div>
                        <div>
                            <dt>
                                <span className="paper paper-gained" /> +{after - before}
                            </dt>
                            <dd>right only after</dd>
                        </div>
                        <div>
                            <dt>
                                <span className="paper paper-missed" /> {papers - after}
                            </dt>
                            <dd>still missed</dd>
                        </div>
                    </dl>
                </div>
            </div>
        </div>
    );
}
