import { Link } from 'react-router-dom';
import ScribeExtraction from '../components/diagrams/ScribeExtraction';
import { extraction } from '../content/benchmarks';

const REPO = 'https://github.com/GeekyMS/Project-Scribe';

export default function Scribe() {
    return (
        <>
            <div className="prose">
                <p>
                    Extracting the related-work section from a paper sounds fairly straightforward until the paper has two
                    columns, unusual headings, or no dedicated related-work section at all. Some papers fold it into the
                    introduction.
                </p>
                <p>
                    I built Scribe to experiment with different ways of finding those boundaries. A model proposes where
                    the section begins and ends, and the pipeline checks whether those boundaries actually exist in the
                    source document. When something goes wrong, a separate step works out what the next attempt should
                    change. It’s a research testbed for the extraction side of my <Link to="/work/ml4ed">ML4Ed</Link>{' '}
                    work, not a finished tool.
                </p>

                <h2 id="single-shot">From one shot to a loop</h2>
                <p>
                    The first versions were single-shot: hand the model the paper, take the section it returns. The
                    trouble with that is you can’t tell a correct answer from a plausible one. A model asked for the
                    related-work section will return something that reads like a related-work section, whether or not
                    those exact sentences are in the paper, and whether or not it stopped at the right heading.
                </p>
                <p>So the current version splits the job into stages that check each other.</p>

                <h3>Extractor</h3>
                <p>
                    Reads the document text in sliding windows and proposes two short snippets: the beginning of the
                    related-work section and its end. If the paper doesn’t have a labeled section, it can point into the
                    introduction instead. It proposes text; it doesn’t cut anything out.
                </p>
                <h3>Extraction gate</h3>
                <p>
                    Deterministic code, no model. It maps each proposed snippet back to the actual text blocks in the PDF,
                    with their bounding boxes. If a snippet doesn’t exist, the attempt stops here, so a boundary the model
                    made up can’t quietly become the answer.
                </p>
                <h3>Verifier</h3>
                <p>
                    When the gate passes, a verifier reads what was extracted and checks two things: that it’s the right
                    section, and that nothing from the neighbouring sections came along with it.
                </p>
                <h3>Error analysis</h3>
                <p>
                    When the gate fails, an error-analysis step looks at why. Either way, what went wrong is written up as
                    correction context and handed to the next extraction attempt. The loop runs at most three times.
                </p>
            </div>

            <figure className="wide figure">
                <ScribeExtraction />
                <figcaption className="caption">
                    A made-up paper and made-up snippets, walking through the real sequence of stages. The highlighted regions
                    stand in for the text blocks the gate finds. Also in the <Link to="/lab/extraction">Lab</Link>.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="why">Why the gate is deterministic</h2>
                <p>
                    The only stage that never calls a model is the one that decides whether an answer is real. A snippet is
                    either in the PDF’s text blocks or it isn’t, so a boundary the extractor imagined can’t propagate into
                    the result. The models decide where a section probably is; the gate makes them show it.
                </p>

                <h2 id="research">How it relates to the research</h2>
                <p>
                    In the ML4Ed research, correct section extractions on a {extraction.papers}-paper benchmark went from{' '}
                    {extraction.before} to {extraction.after} ({Math.round((extraction.before / extraction.papers) * 100)}% to{' '}
                    {Math.round((extraction.after / extraction.papers) * 100)}%), using Docling and grounded boundary
                    checks. That research also includes a citation checker, a seven-dimension LLM-as-judge pipeline and an
                    Overleaf extension; those are written up on the <Link to="/work/ml4ed">ML4Ed page</Link>.
                </p>
                <p>
                    I’d rather not blur the two. The <a href={REPO}>Scribe repository</a> is where the extraction
                    experiments live, and its README describes it as a benchmarking pipeline for trying architectures out
                    before they go into something larger. Not every research result on this site comes from code you’ll
                    find in it.
                </p>
            </div>
        </>
    );
}
