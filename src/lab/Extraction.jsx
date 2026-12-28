import { Link } from 'react-router-dom';
import ScribeExtraction from '../components/diagrams/ScribeExtraction';

export default function Extraction() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <ScribeExtraction />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    The extractor proposes a start snippet and an end snippet. The gate, which is plain code, looks for both
                    in the page’s text blocks. If either is missing, the attempt goes to error analysis. If both are found,
                    a verifier reads the extracted region. Whatever went wrong becomes correction context for the next
                    attempt, up to three in total.
                </p>
                <p>
                    In this example the first attempt is grounded, both snippets really are on the page, but it ends one
                    paragraph too late and takes the start of the method section with it. The verifier catches that and the
                    second attempt fixes it.
                </p>
                <p>
                    The paper and the snippets are made up. The stages are the ones in{' '}
                    <Link to="/work/scribe">Project Scribe</Link>.
                </p>
            </div>
        </>
    );
}
