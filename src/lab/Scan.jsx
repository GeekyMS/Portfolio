import { Link } from 'react-router-dom';
import ScanStepper, { ScanTimings } from '../components/diagrams/ScanStepper';

export default function Scan() {
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <ScanStepper />
            </figure>
            <div className="prose">
                <h2 id="reading">How to read it</h2>
                <p>
                    Both rows compute the same inclusive prefix sum. The sequential scan adds one element per round, and
                    each addition waits on the one before. Blelloch’s scan builds partial sums up a tree, clears the root,
                    pushes prefixes back down, and adds the input back at the end. Arcs show which cells each round reads
                    and writes.
                </p>
                <p>
                    Count rounds and operations as you go. For eight numbers Blelloch is worse on both; its rounds grow with
                    log N instead of N, which only pays off for big arrays, and only if a round is cheap. On a CPU each
                    round meant starting and joining threads.
                </p>
                <h2 id="measured">What it measured</h2>
            </div>
            <figure className="wide figure">
                <ScanTimings />
            </figure>
            <div className="prose">
                <p>
                    The animation and the timings are separate things: the eight numbers above weren’t timed. The full story
                    is in the <Link to="/work/kernels#scan">kernels write-up</Link> and the{' '}
                    <Link to="/notes/parallel-scan-slower">note on why it lost</Link>.
                </p>
            </div>
        </>
    );
}
