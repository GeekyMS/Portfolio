import { Link } from 'react-router-dom';
import CpuAccess from '../components/diagrams/CpuAccess';
import StrideExperiment from '../components/diagrams/StrideExperiment';
import { convolution, matmulCpu, matmulCuda } from '../content/benchmarks';

export default function Kernels() {
    const [naive, transposed, tiled] = matmulCpu.rows;
    return (
        <>
            <figure className="wide figure" style={{ marginTop: 0 }}>
                <CpuAccess />
                <figcaption className="caption">
                    Pick a row to see how that version walks through B. Every version does the same arithmetic.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="transpose">Transposing B</h2>
                <p>
                    The naive loop reads B down a column: <code>B[0][j]</code>, <code>B[1][j]</code>,{' '}
                    <code>B[2][j]</code>. In a row-major array those are a whole row apart, so each step of{' '}
                    <code>k</code> pulls in a new cache line and uses one value from it. Pre-transposing B into{' '}
                    <code>Bᵀ</code> turned that into a sequential read. Nothing else changed, and the kernel got{' '}
                    {transposed.speedup}× faster. I hadn’t touched CUDA yet.
                </p>

                <h2 id="tiling">Tiling</h2>
                <p>
                    Blocking the loops into tiles small enough for L1 kept the working set in cache. That took the
                    kernel from {naive.gflops} to {tiled.gflops} GFLOP/s, {tiled.speedup}× over where it started.
                </p>

                <h2 id="cuda">On the GPU</h2>
                <p>
                    Porting to CUDA, I expected the CPU intuition to carry over. It didn’t, quite. The access
                    pattern that hurt most on the CPU was the useful one on the GPU. Neighboring threads in a warp
                    compute neighboring columns of C, so at each step of <code>k</code> they read{' '}
                    <code>B[k][j]</code>, <code>B[k][j+1]</code>, <code>B[k][j+2]</code>… Those sit next to each
                    other in memory, and the reads coalesce into a few wide transactions. Every thread in the row
                    wants the same element of A, which is broadcast.
                </p>
                <p>
                    Untiled, that kernel ran at {matmulCuda.gflops} GFLOP/s. It’s {matmulCuda.versusCpu}, but it’s
                    a different machine running different code, so I keep that result apart from the CPU table.
                </p>
                <p>
                    What counts as “neighboring” is the part I wanted to see for myself. This is the same experiment
                    as in the <Link to="/lab/stride">Lab</Link>, cut down to eight lanes.
                </p>
            </div>

            <figure className="wide figure">
                <StrideExperiment showMeasured={false} />
                <figcaption className="caption">
                    Calculated from addresses, not measured. Stride 8 here is a column walk, like the CPU’s naive
                    read of B.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="convolution">Convolution</h2>
                <p>
                    The same habit carried over to image filtering. A separable Gaussian blur, two 1D passes
                    instead of one 2D pass, was {convolution.speedup}× faster than {convolution.versus} on a{' '}
                    {convolution.size}.
                </p>
                <p>
                    All of these numbers live on the <Link to="/benchmarks">benchmarks page</Link> too, with notes on
                    which are measured and which are derived.
                </p>
            </div>
        </>
    );
}
