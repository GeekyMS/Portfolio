// Small working experiments. Each one answers one question, and each is also
// embedded in the project it came from, so there's one implementation and one
// set of numbers. The page body for each slug is registered in src/lab/registry.js.
//
// kind says what the numbers are:
//   'Measured'        recorded on real hardware
//   'Computed live'   real arithmetic on a small example, in your browser
//   'Simulated'       real logic running on a simulated machine
//   'Calculated'      arithmetic on a model of the hardware, not timed
//   'Illustrative'    a simplified model of a real system
export const experiments = [
    {
        slug: 'scheduler',
        title: 'Three schedulers, one workload',
        question: 'If the CPU is never idle, what does a scheduler actually change?',
        summary:
            'Run four processes under FIFO, Round Robin and CFS, a millisecond at a time, with the scheduling core ported from MiniOS. Watch the queue, the Gantt chart and the averages.',
        project: 'minios',
        kind: 'Simulated · ported from MiniOS',
    },
    {
        slug: 'stride',
        title: 'Stride and 32-byte regions',
        question: 'How many memory transactions does one set of reads cost?',
        summary:
            'Eight lanes read from a row-major matrix of floats. Pick a line of code and watch how many aligned 32-byte regions the reads touch.',
        project: 'kernels',
        kind: 'Calculated, not measured',
    },
    {
        slug: 'scan',
        title: 'Sequential vs Blelloch scan',
        question: 'Why can an algorithm with a shorter span still lose?',
        summary:
            'Scan eight numbers both ways, one round at a time, and count the rounds, the operations and the barriers. The measured CPU timings sit underneath, separately.',
        project: 'kernels',
        kind: 'Computed live · timings measured',
    },
    {
        slug: 'attention-backward',
        title: 'Attention, forward and backward',
        question: 'Which values have to survive until the backward pass?',
        summary:
            'Three characters through one attention head, from token ids to a weight gradient, with every number computed in your browser, the code line that produced it, the autograd tape and the arena.',
        project: 'transformer',
        kind: 'Computed live',
    },
    {
        slug: 'two-queues',
        title: 'Follow one photo through two queues',
        question: 'Why put a second queue after the model?',
        summary:
            'Step a photo from S3 through the ingestion queue, the model, the results queue and into Aurora. Then break a step and see which queue takes the retry.',
        project: 'commonwealth',
        kind: 'Illustrative, from the real architecture',
    },
    {
        slug: 'separable',
        title: 'Separable convolution',
        question: 'How do 225 multiply-adds per pixel become 30?',
        summary:
            'Blur a small image with a 15-tap Gaussian, one pass at a time, and click any pixel to see which inputs each pass read.',
        project: 'kernels',
        kind: 'Computed live',
    },
    {
        slug: 'extraction',
        title: 'Finding a section in a PDF, and checking it',
        question: 'How do you stop a model from inventing where a section ends?',
        summary:
            'Walk a made-up two-column paper through Scribe’s loop: proposed boundaries, a grounding gate, a verifier, and a corrected second attempt.',
        project: 'scribe',
        kind: 'Illustrative · made-up paper',
    },
];

export const getExperiment = (slug) => experiments.find((e) => e.slug === slug);
