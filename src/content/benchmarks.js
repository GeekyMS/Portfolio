// Every measured number on the site lives here, once. The kernels case study,
// the Lab, the /benchmarks page and the project rows all read from this file.
//
// kind: 'measured'  — a number I recorded
//       'derived'   — arithmetic on measured numbers, shown as such
//       'calculated'— a model of the hardware, not a measurement

export const matmulCpu = {
    id: 'matmul-cpu',
    title: 'Matrix multiplication, single-threaded CPU',
    size: 'N = 1024',
    project: 'kernels',
    rows: [
        {
            id: 'naive',
            label: 'Naive triple loop',
            detail: 'B is read down a column: B[0][j], B[1][j], B[2][j]…',
            gflops: 2.21,
            speedup: 1,
            kind: 'measured',
        },
        {
            id: 'transposed',
            label: 'Pre-transposed B',
            detail: 'same arithmetic, B read along a row',
            gflops: 3.4,
            speedup: 1.54,
            kind: 'derived',
            note: 'The 1.54× speedup was measured. 3.40 GFLOP/s is 2.21 × 1.54, not a separate measurement.',
        },
        {
            id: 'tiled',
            label: 'Cache-friendly, L1-sized tiles',
            detail: 'locality plus blocking so the working set stays in L1',
            gflops: 6.26,
            speedup: 2.83,
            kind: 'measured',
        },
    ],
};

export const matmulCuda = {
    id: 'matmul-cuda',
    title: 'The same multiply as a CUDA kernel',
    size: 'untiled',
    project: 'kernels',
    gflops: 429,
    kind: 'measured',
    versusCpu: 'about 69× the tuned single-threaded CPU version (6.26 GFLOP/s)',
};

export const convolution = {
    id: 'conv',
    title: 'Separable Gaussian blur',
    size: '1024 × 1024 image with a 15 × 15 kernel',
    project: 'kernels',
    speedup: 16.3,
    kind: 'measured',
    versus: 'direct 2D convolution',
};

export const transformerChecks = {
    id: 'transformer',
    project: 'transformer',
    rows: [
        { label: 'Hand-derived gradients vs PyTorch', value: '≤ 1e-5', kind: 'measured' },
        { label: 'Each operator vs finite differences', value: 'checked', kind: 'measured' },
        { label: 'Untrained cross-entropy vs ln(V)', value: 'matched', kind: 'measured' },
    ],
};

export const fmt = (n, digits = 2) => n.toFixed(digits);
