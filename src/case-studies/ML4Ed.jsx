// 25 papers: 16 right before and after, 3 that the later pipeline got right, 6 still missed.
const PAPERS = [...Array(16).fill('both'), ...Array(3).fill('gained'), ...Array(6).fill('missed')];

function PaperGrid() {
    return (
        <div className="figure-frame">
            <div className="figure-bar">
                <span className="meta">Section-boundary extraction, 25-paper benchmark</span>
                <span className="tag-illustrative tag-measured">Measured</span>
            </div>
            <div className="papers">
                <ol className="paper-grid" aria-label="25 papers">
                    {PAPERS.map((s, i) => (
                        <li key={i} className={`paper paper-${s}`}>
                            <span className="sr-only">
                                Paper {i + 1}: {s === 'both' ? 'correct before and after' : s === 'gained' ? 'correct only after' : 'still missed'}
                            </span>
                        </li>
                    ))}
                </ol>
                <dl className="paper-key">
                    <div>
                        <dt>
                            <span className="paper paper-both" /> 16
                        </dt>
                        <dd>right before, 64%</dd>
                    </div>
                    <div>
                        <dt>
                            <span className="paper paper-gained" /> +3
                        </dt>
                        <dd>right after, 76%</dd>
                    </div>
                    <div>
                        <dt>
                            <span className="paper paper-missed" /> 6
                        </dt>
                        <dd>still missed</dd>
                    </div>
                </dl>
            </div>
        </div>
    );
}

const STAGES = [
    { name: 'Extractor', note: 'A language model reads the paper and returns section boundaries.' },
    { name: '+ Grounding', note: 'ML layout detection, plus deterministic gates that check each boundary against the PDF itself.' },
    { name: '+ Verifier → Error Analyst', note: 'The verifier flags problems; the analyst diagnoses them and feeds corrections back. It converged within three iterations.' },
    { name: '+ Null Challenger', note: 'For non-standard formats, where models confidently returned “no such section” under strict criteria.' },
];

export default function ML4Ed() {
    return (
        <>
            <div className="prose">
                <p>
                    The task sounds like parsing: given a research paper as a PDF, find where each section begins and
                    ends. The extractor was a language model, and when it was wrong it didn’t fail loudly. It returned
                    plausible, confident boundaries, the kind of mistake that survives a casual read.
                </p>
                <p>
                    So the question shifted from “can the model extract this?” to “what evidence would make me trust
                    the extraction?”, and then to “how would we even know the system got better?”
                </p>
            </div>

            <figure className="wide figure">
                <PaperGrid />
                <figcaption className="caption">
                    Each square is one paper. Which papers fall in which group is drawn for illustration; the counts
                    are the benchmark’s.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="pipeline">How the pipeline grew</h2>
                <p>
                    Each stage was added because the one before it had a failure it couldn’t see in itself. I built
                    the verifier and error-analyst loop.
                </p>
                <ol className="stages">
                    {STAGES.map((s, i) => (
                        <li key={s.name}>
                            <span className="mono stage-n">{String(i + 1).padStart(2, '0')}</span>
                            <strong>{s.name}</strong>
                            <span>{s.note}</span>
                        </li>
                    ))}
                </ol>

                <h2 id="evaluation">Measuring it</h2>
                <p>
                    Going from 64% to 76% on 25 papers is 16 papers right before and 19 after. It’s a real change,
                    and a small enough sample that the six misses are worth more attention than the percentage.
                </p>
                <p>
                    The harder problem was evaluation in general: telling a real improvement from noise when the
                    output is long-form text written by a model. I designed a five-tier framework for that: citation
                    metrics, LLM-as-judge scoring across seven quality dimensions, analysis of each passage’s
                    argumentative role, coherence, and text similarity. We validated it against human A/B comparisons
                    and Likert ratings.
                </p>
            </div>
        </>
    );
}
