import BackwardStepper from '../components/diagrams/BackwardStepper';

export default function Transformer() {
    return (
        <>
            <div className="prose">
                <p>
                    I was comfortable writing <code>loss.backward()</code>. I wasn’t comfortable being unable to
                    explain what happened next. So I took the abstractions away one at a time: first PyTorch, then
                    automatic differentiation, then NumPy itself.
                </p>

                <h2 id="model">The model</h2>
                <p>
                    A small GPT-style model in NumPy: token embeddings, LayerNorm, multi-head causal attention and a
                    GELU MLP. NumPy kept array arithmetic convenient and took away everything that would have done
                    the calculus for me.
                </p>

                <h2 id="backward">The backward pass</h2>
                <p>
                    Every operator got a hand-written backward function. Softmax and attention were the deep ones:
                    the forward pass, then the Jacobian, then the vector-Jacobian product, then the code. Here is a
                    small piece of it, one query attending over three keys, from the forward pass to the backward
                    pass. Watch the strip at the bottom.
                </p>
            </div>

            <figure className="wide figure">
                <BackwardStepper />
                <figcaption className="caption">
                    Single-head attention for one query, with scalar values so every number fits on a line. The
                    arithmetic is computed in your browser. The arena is a sketch of how an arena works, not my
                    allocator.
                </figcaption>
            </figure>

            <div className="prose">
                <h2 id="checking">Checking it</h2>
                <p>
                    Each operator was checked twice: against a numerical gradient from finite differences, and
                    against PyTorch. The hand-derived gradients matched PyTorch to within 1e-5.
                </p>
                <p>
                    One check was for the whole training loop. An untrained model should spread its predictions
                    roughly evenly over the vocabulary, so its first cross-entropy loss should land near ln(V), where V
                    is the vocabulary size. It did.
                </p>

                <h2 id="cpp">Then C++</h2>
                <p>
                    Next I ported the operator set to a C++ tensor library with a hand-written arena allocator and a
                    reverse-mode autograd tape. A test harness dumped tensors from both versions to binary files and
                    compared them against the NumPy reference.
                </p>
                <p>
                    Porting showed me what NumPy had been hiding: who owns a block of memory, which intermediates get
                    saved, the order the graph is walked in, how a tensor is laid out. In NumPy, <code>p</code> stays
                    alive because something still refers to it. In C++, how long a tensor needs to stay alive was my
                    problem. That’s the question the strip in the stepper is drawing: <code>p</code> is made in the
                    forward pass and read for the last time halfway through the backward pass, and the memory under
                    it can’t be reused until then.
                </p>
                <p>
                    Somewhere in there the project stopped being mostly about calculus and turned into a runtime and
                    memory-management problem.
                </p>
            </div>
        </>
    );
}
