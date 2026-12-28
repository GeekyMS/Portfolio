import { Link } from 'react-router-dom';
import BackwardStepper from '../components/diagrams/BackwardStepper';

export default function AttentionBackward() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <BackwardStepper />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    Three characters go in as token ids, become two-number embeddings, and are projected into a query for
                    the last position and keys and values for all three. The forward pass makes scores, softmaxes them into
                    weights and takes a weighted sum. The backward pass runs the same lines in reverse, ending at the
                    gradient for the query weights.
                </p>
                <p>
                    Two strips sit underneath. The tape records each operation as the forward pass runs and is walked in
                    reverse on the way back. The arena is the memory: outlined blocks are saved for backward. Watch{' '}
                    <code>p</code>: it’s made in the forward pass and read for the last time halfway through the backward
                    pass, and <code>x</code> has to last until the very end. Click a line of code to jump to it, or use the
                    arrow keys.
                </p>
                <h2 id="limits">What it leaves out</h2>
                <p>
                    It’s one head, one query, two-number embeddings and hand-picked weights, with no batch. The code is a sketch in NumPy notation, not copied
                    from my implementation, and the tape and the arena are sketches of the ideas. The real model, and the C++ version
                    with its own allocator, are in the <Link to="/work/transformer">transformer write-up</Link>.
                </p>
            </div>
        </>
    );
}
