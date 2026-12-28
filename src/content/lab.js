// Small working experiments. Each one is also embedded in the case study it
// came from, so there is one implementation and one set of numbers.
export const experiments = [
    {
        slug: 'stride',
        title: 'Stride and 32-byte regions',
        summary:
            'Eight lanes read from a row-major matrix of floats. Change the stride and watch how many aligned 32-byte regions the reads touch.',
        project: 'kernels',
        kind: 'Calculated, not measured',
    },
];

export const getExperiment = (slug) => experiments.find((e) => e.slug === slug);
