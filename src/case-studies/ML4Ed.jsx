import { Link } from 'react-router-dom';
import { CitationChecker, PaperGrid } from '../components/diagrams/CitationChecker';
import { citationCheck, extraction, judge } from '../content/benchmarks';

export default function ML4Ed() {
    const rate = (citationCheck.rate * 100).toFixed(1);
    return (
        <>
            <div className="prose">
                <p>
                    A lot of LLM-written research text looks right. The sentences are fluent and every claim has a
                    citation next to it. The part that’s hard to check is whether the cited paper actually says
                    that.
                </p>
                <p>
                    At the ML4Ed Lab I work on three separate pieces of that problem, and they’re measured
                    separately: checking citations, judging generated related-work sections, and pulling the
                    related-work section out of a PDF in the first place. I also shipped an Overleaf extension that
                    puts the drafting and checking where people write.
                </p>

                <h2 id="citations">Checking citations against their sources</h2>
                <p>
                    The citation checker takes a claim and the source it cites, reads the source, and decides
                    whether it supports the claim. To find out whether it works, we planted{' '}
                    {citationCheck.injected} citation errors on purpose and ran it. It detected {rate}% of them.
                </p>
                <p>
                    That’s a detection rate on errors we injected. It isn’t an overall accuracy, and it doesn’t tell
                    you how often the checker flags a citation that was actually fine.
                </p>
            </div>

            <figure className="wide figure">
                <CitationChecker />
                <figcaption className="caption">
                    The paragraph and sources are made up to show the idea. Pick a claim to see the passage it’s
                    checked against.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="judge">Judging related-work sections</h2>
                <p>
                    The second piece is evaluation. Given a related-work section a model wrote and a reference
                    written by people, how do you say which is better, and why? I built a{' '}
                    {judge.dimensions}-dimension LLM-as-judge pipeline that compares the two, scoring things like
                    citation quality, coherence, the rhetorical role each passage plays, and similarity to the
                    reference. It’s a way to compare systems, so there isn’t a single headline number for it here.
                </p>

                <h2 id="extraction">Finding the related-work section</h2>
                <p>
                    Before you can judge or check a related-work section, you have to find it in a PDF, and
                    a model that gets the boundaries wrong does it quietly. It returns plausible, confident
                    boundaries, the kind of mistake that survives a casual read.
                </p>
                <p>
                    Converting PDFs to Markdown with Docling, then checking each proposed boundary against the
                    document itself, took extraction on a {extraction.papers}-paper set from 64% to 76%. That’s{' '}
                    {extraction.before} papers right before and {extraction.after} after.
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
                <p>
                    Three more papers out of {extraction.papers} is a real change and a small sample. The{' '}
                    {extraction.papers - extraction.after} it still misses are where I’d look next.
                </p>
                <p>
                    The extraction experiments live in their own testbed, <Link to="/work/scribe">Project Scribe</Link>,
                    which has the propose, check and retry loop in more detail.
                </p>

                <h2 id="overleaf">An Overleaf extension</h2>
                <p>
                    The last piece is getting this in front of people while they write. I shipped an Overleaf
                    extension for LLM-assisted research writing that helps with drafting and runs citation checks
                    from inside the editor.
                </p>
            </div>
        </>
    );
}
