import { Link } from 'react-router-dom';
import CpuAccess from '../components/diagrams/CpuAccess';
import ScanStepper, { ScanTimings } from '../components/diagrams/ScanStepper';
import SeparableBlur from '../components/diagrams/SeparableBlur';
import StrideExperiment from '../components/diagrams/StrideExperiment';
import { convolution, kernelsPlanned, matmulCpu, matmulCuda, prefixScan } from '../content/benchmarks';

const REPO = 'https://github.com/GeekyMS/CUDA-learning';

export default function Kernels() {
    const [naive, transposed, tiled] = matmulCpu.rows;
    const [small, big] = prefixScan.rows;
    return (
        <>
            <div className="prose">
                <p>
                    I started with a few nested loops and a matrix multiplication benchmark. Changing how I walked through
                    memory made it faster before I’d introduced any parallelism. Then I took the same approach to prefix
                    scans and image convolution. Some of it worked straight away. My parallel CPU prefix scan was
                    considerably slower than the loop it was supposed to beat.
                </p>
                <p>
                    The CPU numbers below were measured on an {matmulCpu.hardware}; the GPU one on {matmulCuda.hardware}.
                    They’re separate experiments, so I keep them in separate places.
                </p>

                <h2 id="matmul">1. Matrix multiplication</h2>
                <p>
                    At N = 1024, the textbook triple loop ran at {naive.gflops} GFLOP/s on one core. Its inner loop is a
                    dot product between a row of A and a column of B. C++ stores matrices row-major, so walking along a
                    row of A is sequential, but walking down a column of B jumps a whole row, 4 KB, at every step. Each
                    step pulls in a fresh cache line and uses four bytes of it.
                </p>
            </div>

            <figure className="wide figure">
                <CpuAccess />
                <figcaption className="caption">
                    Pick a row to see how that version walks through B. Every version does the same arithmetic.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    Transposing B up front turns that column walk into a row walk. Nothing else changed, and the kernel got{' '}
                    {transposed.speedup}× faster. Then I blocked the loops into tiles, so a tile of each matrix gets reused
                    while it’s still in cache instead of being fetched again. Of the sizes I tried, 16 × 16 was best; 8, 32
                    and 64 were all slower. That took it to {tiled.gflops} GFLOP/s, {tiled.speedup}× over where it started, and {tiled.ms} ms for the whole
                    multiply. No threads yet, and no SIMD intrinsics.
                </p>
                <p>
                    On the GPU the intuition flips. Threads run in warps of 32, and when neighboring threads compute
                    neighboring columns of C, at each step of <code>k</code> they read <code>B[k][j]</code>,{' '}
                    <code>B[k][j+1]</code>, <code>B[k][j+2]</code>… Those addresses sit next to each other, so the
                    hardware coalesces them into a few wide memory transactions. Meanwhile every thread in the row wants
                    the same element of A, which is a broadcast. The read that hurt most on the CPU is the cheap one here.
                </p>
                <p>
                    My first CUDA kernel, without any tiling, ran the same multiply in about {matmulCuda.ms.toFixed(2)} ms,
                    roughly {matmulCuda.gflops} GFLOP/s. That’s a different machine running different code, so I don’t
                    put it in the same table as the CPU numbers. To see what “neighboring” means for memory, here’s eight
                    lanes reading from a row-major matrix:
                </p>
            </div>

            <figure className="wide figure">
                <StrideExperiment showMeasured={false} />
                <figcaption className="caption">
                    Calculated from addresses, not measured. Stride 8 here is a column walk, like the CPU’s naive read of B.
                    The full version is in the <Link to="/lab/stride">Lab</Link>.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="scan">2. Why my parallel prefix scan was slower</h2>
                <p>
                    I expected the parallel scan to start winning once the array got large enough. At a million elements it
                    was more than four times slower. At a hundred million, it was still losing.
                </p>
                <p>
                    A prefix scan replaces each element with the sum of everything up to it. The sequential version is one
                    pass and one long chain of dependent additions. Blelloch’s algorithm breaks that chain into a tree: an
                    upsweep that builds partial sums, then a downsweep that pushes prefixes back down. Its span is
                    logarithmic, which on paper is the whole point. I implemented it with CPU threads, alongside the
                    sequential loop and <code>std::inclusive_scan</code>.
                </p>
            </div>

            <figure className="wide figure">
                <ScanStepper />
                <figcaption className="caption">
                    Eight numbers, computed in your browser, one round at a time. A round is what can run at once. The
                    animation is about the algorithm’s shape; the timings below are a separate, measured experiment.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    Step through it and count. The sequential scan does seven additions in seven rounds. With only eight
                    numbers, Blelloch needs eight rounds (three up, one to clear the root, three down and a final add), and
                    more operations in total. Its advantage is that the number of rounds grows with log N: for a million
                    elements it’s about 42 rounds against a million. But every round is a barrier. Level <em>d</em> + 1
                    reads what level <em>d</em> wrote, so the threads have to finish before the next level starts. Here’s
                    what that cost on the CPU ({prefixScan.build}):
                </p>
            </div>

            <figure className="wide figure">
                <ScanTimings />
            </figure>

            <div className="prose">
                <p>
                    At {small.label} elements, the sequential scan took {small.sequential} ms and Blelloch{' '}
                    {small.blelloch} ms. At {big.label}, {big.sequential} ms against {big.blelloch} ms. The gap barely
                    closed as N grew a hundredfold. <code>std::inclusive_scan</code> roughly tied the sequential loop,
                    slightly slower at a million and slightly faster at a hundred million.
                </p>
                <p>
                    Two costs stack up against Blelloch here, and neither goes away with a bigger array. The first is
                    threads. My version starts and joins a set of threads at every level of both sweeps; at a hundred
                    million elements that’s around 54 level passes, each creating and joining OS threads, and near the root
                    some of those levels only have a handful of additions to do. The second is memory. Early levels touch
                    neighbours, but the strides near the root approach N and jump across the whole array, the same cache
                    problem as reading B down a column. The sequential scan has neither: no synchronization, and one linear
                    pass the prefetcher loves.
                </p>
                <p>
                    So a logarithmic span doesn’t turn into wall-clock time on its own. It pays off when synchronization
                    and scattered access are cheap, which on a CPU they aren’t. Two things I think would help, and haven’t
                    tried: running the small levels single-threaded, and keeping one pool of threads alive across all the
                    levels instead of creating them each time. The full write-up is in the{' '}
                    <a href={prefixScan.source}>results file</a>, and I wrote it up as a{' '}
                    <Link to="/notes/parallel-scan-slower">note</Link>.
                </p>

                <h2 id="convolution">3. Gaussian convolution</h2>
                <p>
                    Blurring a {convolution.size} directly means {convolution.taps.direct} multiply-adds per output pixel.
                    A Gaussian kernel is separable, though: the 2D kernel is the outer product of a 1D one with itself. So
                    you can blur every row with the 15-tap 1D kernel, then blur every column of that result, and get the
                    same image for {convolution.taps.separable} taps per pixel instead of {convolution.taps.direct}.
                </p>
            </div>

            <figure className="wide figure">
                <SeparableBlur />
                <figcaption className="caption">
                    A small made-up image blurred in your browser with the same 15-tap kernel size. The outlined area is what
                    the selected pixel read at that stage.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    On paper that’s {convolution.taps.direct / convolution.taps.separable}× fewer operations. Measured, the
                    separable version took {convolution.ms} ms and ran {convolution.speedup}× faster than the direct one.
                    Those two numbers are different kinds of thing: one is arithmetic on the kernel size, the other is a
                    timing that also depends on how each version uses the cache, so I don’t expect them to match.
                </p>

                <h2 id="next">What’s planned</h2>
                <p>
                    The <a href={REPO}>repository</a> has folders set up for more CUDA work: {kernelsPlanned.join(', ')}.
                    None of those are implemented yet. All of the numbers above are also on the{' '}
                    <Link to="/benchmarks">benchmarks page</Link>, separate from the{' '}
                    <Link to="/work/transformer">transformer’s training speedups</Link>, which come from a different
                    program on a different machine.
                </p>
                <p>
                    This is the work that led me into GPU research at the <Link to="/work/arch-lab">ARCH Lab</Link>, where
                    the question is the same, where the time goes, but the data is encrypted.
                </p>
            </div>
        </>
    );
}
