// Every measured number on the site lives here, once. Case studies, the Lab,
// /benchmarks, the project rows and the résumé page all read from this file.
// tests/content.test.js checks that the derived numbers still follow from the
// measured ones.
//
// kind: 'measured'   — a number I (or the team, where it says so) recorded
//       'derived'    — arithmetic on measured numbers, shown as such
//       'calculated' — a model of the hardware, not a measurement
//
// These are separate benchmarks on separate machines. Don't compare across them.

/* ------------------------------------------------ standalone CPU matmul */

export const matmulCpu = {
    id: 'matmul-cpu',
    title: 'Matrix multiplication, single-threaded CPU',
    size: 'N = 1024',
    hardware: 'Apple M3',
    project: 'kernels',
    rows: [
        {
            id: 'naive',
            label: 'Naive triple loop',
            detail: 'B is read down a column: B[0][j], B[1][j], B[2][j]…',
            gflops: 2.21,
            speedup: 1,
            ms: 972.18,
            kind: 'measured',
        },
        {
            id: 'transposed',
            label: 'Pre-transposed B',
            detail: 'same arithmetic, B read along a row',
            gflops: 3.41,
            speedup: 1.54,
            ms: 630.24,
            kind: 'measured',
        },
        {
            id: 'tiled',
            label: 'Cache-friendly, 16 × 16 tiles',
            detail: 'locality plus blocking so the working set stays in L1',
            gflops: 6.26,
            speedup: 2.83,
            ms: 343.06,
            kind: 'measured',
        },
    ],
};

/* ------------------------------------------------ standalone CUDA matmul */

export const matmulCuda = {
    id: 'matmul-cuda',
    title: 'The same multiply as a CUDA kernel',
    size: 'untiled',
    project: 'kernels',
    gflops: 429,
    ms: 5.0,
    hardware: 'a Pascal-class NVIDIA GPU on the UMass Unity cluster',
    kind: 'measured',
    versusCpu: 'about 69× the tuned single-threaded CPU version (6.26 GFLOP/s)',
};

export const convolution = {
    id: 'conv',
    title: 'Separable Gaussian blur',
    size: '1024 × 1024 image with a 15 × 15 kernel',
    project: 'kernels',
    speedup: 16.3,
    ms: 11.64,
    kind: 'measured',
    versus: 'direct 2D convolution',
    // Operation counts per output pixel. These are arithmetic, not measurements.
    taps: { direct: 15 * 15, separable: 15 + 15 },
};

/* ------------------------------------------------ prefix scan, CPU */

export const prefixScan = {
    id: 'prefix-scan',
    title: 'Inclusive prefix scan on the CPU',
    project: 'kernels',
    build: '-O2 -pthread, std::thread',
    source: 'https://github.com/GeekyMS/CUDA-learning/blob/main/phase1-cpp-baselines/02-prefix-scan/RESULTS.md',
    columns: [
        { id: 'sequential', label: 'Sequential' },
        { id: 'blelloch', label: 'Blelloch, CPU threads' },
        { id: 'std', label: 'std::inclusive_scan' },
    ],
    rows: [
        { n: 1_000_000, label: '1 million', sequential: 1.34, blelloch: 6.07, std: 1.95 },
        { n: 100_000_000, label: '100 million', sequential: 84.08, blelloch: 311.52, std: 73.01 },
    ],
    kind: 'measured',
};

// Planned in the CUDA-learning repository, with no implementation yet.
export const kernelsPlanned = ['SAXPY', 'histograms', 'heat diffusion', 'parallel reductions', 'a GPU memory allocator', 'sparse matrix-vector multiplication', 'softmax', 'fused kernels'];

/* ------------------------------------------------ transformer, CPU training */

const [openmp, openblas] = [
    { id: 'openmp', label: 'Handwritten OpenMP matmul', seconds: 175.585, kind: 'measured' },
    { id: 'openblas', label: 'OpenBLAS', seconds: 9.435, kind: 'measured' },
];

export const transformerTraining = {
    id: 'transformer-blas',
    title: 'First training update, C++ transformer',
    project: 'transformer',
    hardware: 'AMD EPYC 7763',
    setup: 'four allocated CPU cores on a Slurm node, same model and first batch',
    runs: [openmp, openblas],
    // 175.585 / 9.435 = 18.61. Rounded from the raw times, not from 175.6 / 9.4.
    speedup: Math.round((openmp.seconds / openblas.seconds) * 10) / 10,
    speedupKind: 'derived',
    note: 'One first-update measurement each, not a steady-state median. Both runs printed the same initial train and validation loss.',
    scope: 'CPU only. This is not the standalone matmul benchmark and not a GPU result.',
};

// Both implementations, 5,000 training updates each. bench/cpu_blas.md.
const [cppRun, numpyRun] = [
    { id: 'cpp', label: 'C++ + OpenBLAS', precision: 'float32', seconds: 38770.6, perUpdate: 7.7541, train: 0.9761, val: 1.6144, kind: 'measured' },
    { id: 'numpy', label: 'NumPy + OpenBLAS', precision: 'float64', seconds: 64807.8, perUpdate: 12.9616, train: 0.9687, val: 1.6022, kind: 'measured' },
];

export const transformerFullRun = {
    id: 'transformer-full',
    title: '5,000 training updates, NumPy vs C++',
    project: 'transformer',
    updates: 5000,
    runs: [numpyRun, cppRun],
    // 64,807.8 / 38,770.6 = 1.6716
    speedup: Math.round((numpyRun.seconds / cppRun.seconds) * 100) / 100,
    reduction: Math.round((1 - cppRun.seconds / numpyRun.seconds) * 1000) / 10,
    saved: Math.round((numpyRun.seconds - cppRun.seconds) * 10) / 10,
    lossAt: 4900,
    includes: 'all 5,000 updates plus periodic validation, text generation and checkpoint writes',
    limits: 'Different precision (float32 vs float64), different generation work, different BLAS builds, and separate shared-node allocations. It compares the two implementations as complete pipelines; it doesn’t say how much of the difference is the language.',
};

export const transformerModel = [
    ['Parameters', '≈ 4.8 million'],
    ['Data', 'Tiny Shakespeare, character level, ≈ 65 symbols'],
    ['Layers', '6 decoder blocks, pre-LayerNorm'],
    ['Width', '256, four heads of 64'],
    ['MLP', '4× expansion, GELU'],
    ['Context', '256 characters, batch of 32'],
    ['Embeddings', 'tied input and output'],
];

export const transformerChecks = {
    id: 'transformer',
    project: 'transformer',
    rows: [
        { label: 'NumPy forward and hand-derived gradients vs PyTorch', value: '≤ 1e-5', kind: 'measured' },
        { label: 'Each operator vs finite differences', value: 'checked', kind: 'measured' },
        { label: 'C++ operators vs the NumPy reference', value: 'checked', kind: 'measured' },
        { label: 'Untrained cross-entropy vs ln(V)', value: 'matched', kind: 'measured' },
    ],
};

/* ------------------------------------------------ ARCH Lab */

export const archFilter = {
    id: 'arch-filter',
    project: 'arch-lab',
    // Share of the profiled filter's execution time spent summing rows.
    rowSumShare: 0.49,
    // Each result belongs to its own workload. There are no measurements in between.
    results: [
        { id: 'small', workload: 'Small tables', speedup: '5–7×', low: 5, high: 7, kind: 'measured' },
        { id: 'rows-15k', workload: '15,000 rows', speedup: '1.33×', low: 1.33, high: 1.33, kind: 'measured' },
    ],
    validation: 'Six-stage encrypted tree index checked against plaintext results',
};

/* ------------------------------------------------ ML4Ed */

export const citationCheck = {
    id: 'citation-check',
    project: 'ml4ed',
    injected: 140,
    rate: 0.936,
    // 131 / 140 = 93.57%, the only whole number of errors that rounds to 93.6%.
    detected: 131,
    detectedKind: 'derived',
    describe: 'detection rate on 140 deliberately injected citation errors',
};

export const extraction = {
    id: 'extraction',
    project: 'ml4ed',
    papers: 25,
    before: 16,
    after: 19,
    method: 'Docling PDF-to-Markdown conversion plus grounded boundary checks',
};

export const judge = {
    id: 'judge',
    project: 'ml4ed',
    dimensions: 7,
};

/* ------------------------------------------------ Commonwealth */

export const commonwealth = {
    id: 'commonwealth',
    project: 'commonwealth',
    photos: '~100,000',
    lookup: { before: '~12 min', after: '<2 min', reduction: '~85%', context: 'staff lookup time in acceptance testing (team result)' },
    burst: { size: '300+', failed: 0, context: 'observed burst tests' },
    caching: { reduction: '~56%', context: 'input-token cost on the text-to-SQL search endpoint, measured in CloudWatch' },
    zones: '300+',
};

/* ------------------------------------------------ Sentinel */

export const sentinel = {
    id: 'sentinel',
    project: 'sentinel',
    dataset: 'CIC-IDS2017',
    features: 27,
    flows: '207,918',
    recall: '99.94%',
    accuracy: '99.79%',
    metrics: [
        ['Accuracy', '99.79%'],
        ['Precision', '99.38%'],
        ['Recall', '99.94%'],
        ['F1 score', '99.66%'],
        ['ROC-AUC', '99.99%'],
        ['False positive rate', '0.29%'],
        ['False negative rate', '0.06%'],
    ],
    context: 'on 207,918 held-out CIC-IDS2017 flows, not on live traffic',
};

/* ------------------------------------------------ MiniOS */

// EXPERIMENTS.md, M3 `demo compare`: four jobs at t = 0, 1 ms ticks.
export const schedulerCompare = {
    id: 'scheduler-compare',
    project: 'minios',
    jobs: 'A = 30, B = 10, C = 20, D = 5 ms, all arriving at t = 0',
    config: '1 ms ticks, Round Robin slice 10 ms, CFS target latency 20 ms and minimum slice 2 ms',
    rows: [
        { id: 'fifo', policy: 'FIFO', wait: 32, turnaround: 48, response: 32, finish: 65, preemptions: 0 },
        { id: 'rr', policy: 'Round Robin', wait: 27, turnaround: 43, response: 15, finish: 65, preemptions: 3 },
        { id: 'cfs', policy: 'CFS', wait: 26, turnaround: 43, response: 7, finish: 65, preemptions: 6 },
    ],
    kind: 'measured',
    note: 'Simulated CPU. One workload, so it isn’t a ranking of schedulers.',
};

// A dated milestone, not a running total.
export const miniosTests = {
    milestone: 'B8',
    date: '2026-12-28',
    total: 241,
    parts: [
        ['Scheduler core', 86],
        ['Kernel logic, run on the Mac', 65],
        ['Booting the kernel in QEMU', 28],
        ['Shell line editing', 11],
        ['Disk reader', 11],
        ['Host', 14],
        ['Simulator-driven', 12],
        ['Real child processes', 12],
        ['SECURITY.md consistency', 2],
    ],
};

/* ------------------------------------------------ robotics */

export const robotics = {
    id: 'robotics',
    project: 'robotics',
    envs: 4096,
};

export { lossLog } from './lossLog.js';

export const fmt = (n, digits = 2) => n.toFixed(digits);
export const fmtSeconds = (s) => `${s.toFixed(1)} s`;
