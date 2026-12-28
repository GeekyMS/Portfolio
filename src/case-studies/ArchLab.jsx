import { Link } from 'react-router-dom';
import RowSumProfile from '../components/diagrams/RowSumProfile';
import { archFilter } from '../content/benchmarks';

export default function ArchLab() {
    const [small, large] = archFilter.results;
    const share = Math.round(archFilter.rowSumShare * 100);
    return (
        <>
            <div className="prose">
                <p>
                    I joined the ARCH Lab at UMass Amherst in September 2026 to work on GPU acceleration for encrypted
                    databases. The data stays encrypted while it’s queried, which makes every operation more
                    expensive than its plaintext version, and makes it worth knowing exactly where the time goes.
                </p>

                <h2 id="profile">Where the time went</h2>
                <p>
                    I profiled the filter used for encrypted lookups and found that summing rows took {share}% of its
                    execution time. Almost half of the filter was one operation.
                </p>
                <p>
                    For the unique-key lookups I was working on, that sum was doing more than it needed to. With
                    unique keys, at most one row can match, so the sum is only ever 0 or 1. A logical OR reduction
                    returns the same answer, so I replaced the sum with an OR for that workload.
                </p>
            </div>

            <figure className="wide figure">
                <RowSumProfile />
                <figcaption className="caption">
                    The profile split and the speedups are measured. The row of bits is a toy picture of the idea; the
                    real values are encrypted.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="results">What changed</h2>
                <p>
                    On small tables the lookup got {small.speedup.replace('×', '')} times faster on the GPU. At{' '}
                    {large.workload} the speedup was {large.speedup}. Those are two separate measurements, and I
                    keep each one next to the table size it came from. I don’t have numbers in between, so I’m not
                    drawing a curve through them.
                </p>
                <p>
                    The change only applies where keys are unique. For a lookup where several rows can match, a sum
                    and an OR give different answers, and the sum is the right one.
                </p>

                <h2 id="correctness">Checking it’s still right</h2>
                <p>
                    Speed doesn’t count for much if the answer changes, and with encrypted data you can’t eyeball the
                    output. I validated a six-stage encrypted tree index against plaintext results, and benchmarked
                    full scans against selector-based lookups.
                </p>
                <p>
                    This came out of my <Link to="/work/kernels">kernel work</Link>, where I first got used to
                    asking what the hardware is actually spending its time on.
                </p>
            </div>
        </>
    );
}
