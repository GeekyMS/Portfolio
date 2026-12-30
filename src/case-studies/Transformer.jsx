import { Link } from 'react-router-dom';
import BackwardStepper from '../components/diagrams/BackwardStepper';
import BlasCompare from '../components/diagrams/BlasCompare';
import LossCurve from '../components/diagrams/LossCurve';
import { lossLog, matmulCpu, matmulCuda, transformerFullRun as full, transformerModel, transformerTraining as tt } from '../content/benchmarks';

const REPO = 'https://github.com/GeekyMS/PersonalTransformer';
const at = (step) => lossLog.find((r) => r[0] === step);

export default function Transformer() {
    const [before, after] = tt.runs;
    const [numpy, cpp] = full.runs;
    const [s0, s3000, s4900] = [at(0), at(3000), at(4900)];
    return (
        <>
            <div className="prose">
                <p>
                    I could call <code>loss.backward()</code> just fine. I wanted to understand enough of a transformer to
                    write the training loop myself, gradients included. So I started with NumPy, derived the forward and
                    backward passes by hand, and used PyTorch to check the results.
                </p>
                <p>
                    Moving the implementation to C++ gave me a different set of problems. I needed somewhere to keep
                    intermediate tensors, a way to record operations for automatic differentiation, and a matrix multiply
                    that didn’t take nearly three minutes to finish the first training update.
                </p>

                <h2 id="model">The model</h2>
                <p>
                    It’s a decoder-only, character-level language model trained on Tiny Shakespeare. Small enough to train
                    on a CPU, big enough that the slow parts are obvious.
                </p>
                <table className="results-table spec-table">
                    <tbody>
                        {transformerModel.map(([k, v]) => (
                            <tr key={k}>
                                <th scope="row">{k}</th>
                                <td>{v}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>

                <h2 id="stages">Three versions of the same model</h2>
                <p>
                    <strong>A PyTorch reference</strong> came first. It isn’t the project; it’s the answer key, the
                    outputs and gradients everything else gets compared against.
                </p>
                <p>
                    <strong>The NumPy version</strong> has token embeddings, layer normalization, multi-head causal
                    attention, GELU, the feed-forward layers and cross-entropy loss, each with a backward pass I derived
                    by hand. Around those are AdamW, a learning-rate schedule and text generation. Every operator was
                    checked against finite differences, and the forward pass and gradients matched the PyTorch reference
                    to within 10⁻⁵.
                </p>
                <p>
                    <strong>The C++ version</strong> rebuilt that on top of my own tensor type. Memory comes from an
                    arena, and a tape records each operation on the way forward so reverse-mode autodiff can replay it
                    backwards. It has matrix multiplication, embeddings, normalization, GELU, attention, full transformer
                    blocks and AdamW training. To validate it, both versions dump tensors to binary files with a fixed
                    seed and a harness compares them, operator by operator, backward passes included.
                </p>
                <p>
                    Checking one operator at a time matters because a whole training run is a bad place to find a bug. A
                    slightly wrong gradient in one layer still trains, just a bit worse, and a loss curve won’t tell you
                    which of a few dozen operations is off. An operator check fails at the operator.
                </p>

                <h2 id="backward">One attention head, forward and back</h2>
                <p>
                    Here’s a small piece of it: three characters through one attention head, from token ids to the
                    gradient of a weight matrix. Each line of code lights up with the step it computes. Watch the two
                    strips underneath. The tape is what the C++ autograd records going forward and walks in reverse; the
                    arena is where the tensors live, and the outlined ones have to survive until the backward pass reads
                    them.
                </p>
            </div>

            <figure className="wide figure">
                <BackwardStepper />
                <figcaption className="caption">
                    Two-number embeddings and hand-picked weights so every value fits on a line. The arithmetic is computed in
                    your browser. The code, tape and arena are sketches of the ideas, not my implementation. Also in the{' '}
                    <Link to="/lab/attention-backward">Lab</Link>.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    In NumPy, <code>p</code> stays alive because something still refers to it. In C++, how long a tensor
                    lives was my problem. The softmax output is made in the forward pass and read for the last time
                    halfway through the backward pass, and the memory under it can’t be reused until then. An arena hands
                    memory out by bumping a pointer through one block and takes it all back at once, so the question
                    becomes when “all at once” is safe: after the whole training step.
                </p>

                <h2 id="training">What the loss did</h2>
                <p>
                    The NumPy run logged training and validation loss every 100 steps. It started at {s0[1].toFixed(3)}{' '}
                    and {s0[2].toFixed(3)}, close to ln(65) ≈ 4.17, which is what an untrained model that spreads its
                    guesses evenly over 65 characters should score.
                </p>
            </div>

            <figure className="wide figure">
                <LossCurve />
                <figcaption className="caption">
                    Every point is a logged row from <a href={`${REPO}/tree/main/bench/run1`}>bench/run1/loss_log.csv</a>. Lines
                    are straight segments between logged steps, nothing more.
                </figcaption>
            </figure>

            <div className="prose">
                <p>
                    Validation loss was lowest at step 3,000, {s3000[2].toFixed(3)}. After that it drifted back up, to{' '}
                    {s4900[2].toFixed(3)} by step 4,900, while training loss kept falling, from {s3000[1].toFixed(3)} to{' '}
                    {s4900[1].toFixed(3)}. That’s overfitting, in a run I can point at: the model kept getting better at
                    the text it trained on and a little worse at text it hadn’t seen.
                </p>

                <h2 id="first-update">
                    {before.seconds.toFixed(1)} seconds to {after.seconds.toFixed(1)}
                </h2>
                <p>
                    The first training update in C++ took {before.seconds} seconds with my handwritten OpenMP matrix
                    multiply, on four allocated CPUs of an {tt.hardware} node through Slurm. I switched the multiply to
                    OpenBLAS and ran it again: {after.seconds} seconds. That’s {tt.speedup}×, and both runs printed the
                    same initial losses, 4.2164 for training and 4.1825 for validation, so it got faster without
                    computing something different.
                </p>
                <p>
                    It’s one measurement of one update, not an average over a run. It’s also not my{' '}
                    <Link to="/work/kernels">standalone kernels benchmark</Link>, which is a single-threaded multiply on
                    an Apple M3 ({matmulCpu.rows[2].speedup}× over naive) and an untiled CUDA kernel ({matmulCuda.gflops}{' '}
                    GFLOP/s). Different code, different machines.
                </p>
            </div>

            <figure className="wide figure">
                <BlasCompare />
                <figcaption className="caption">
                    Two experiments, two charts. Each has its own axis starting at zero; switch between them with the tabs.
                    Don’t multiply or compare the two speedups.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="full-run">
                    {full.updates.toLocaleString('en-US')} updates, both versions
                </h2>
                <p>
                    Later I ran both versions for the full {full.updates.toLocaleString('en-US')} training updates. The
                    C++ version with OpenBLAS took {cpp.seconds.toLocaleString('en-US')} seconds, about 10 hours 46
                    minutes, or {cpp.perUpdate} s per update. NumPy with OpenBLAS took{' '}
                    {numpy.seconds.toLocaleString('en-US')} seconds, about 18 hours, or {numpy.perUpdate} s per update.
                    The C++ loop finished {full.speedup}× faster, {full.reduction}% less time, saving about 7 hours 14
                    minutes. Both ended in nearly the same place: at step 4,900, C++ logged {cpp.train} and {cpp.val},
                    NumPy {numpy.train} and {numpy.val}.
                </p>
                <p>
                    I’m careful with what that comparison means. The two runs used different precision (C++ in float32,
                    NumPy in float64), different generation work, different BLAS builds and separate shared-node
                    allocations. It compares the two implementations as complete pipelines, which is what I wanted to
                    know. It doesn’t say how much of the difference comes from the language.
                </p>

                <h2 id="next">Where it’s going</h2>
                <p>
                    Somewhere along the way this stopped being mostly about calculus and turned into a runtime and memory
                    problem. The next directions are a CUDA backend, FlashAttention-style attention and some JAX/XLA
                    experiments. None of those exist in this project yet. The GPU work I have finished is in the{' '}
                    <Link to="/work/kernels">kernels project</Link>.
                </p>
            </div>
        </>
    );
}
