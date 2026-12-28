// The homepage illustration: one layer per milestone, oldest at the bottom.
// The stack is a visual history. Each "allocation" stands for something I
// learned and kept, like memory added on the heap. The code is illustrative,
// not taken from any of these projects.

export const milestones = [
    {
        id: 'api',
        title: 'First API call',
        code: 'main()',
        question: 'What happens after I send a prompt?',
        href: '/work/sentinel',
        when: '2025',
        type: 'Program',
    },
    {
        id: 'ml4ed',
        title: 'ML4Ed',
        code: 'malloc(sizeof(Paper))',
        question: 'Did the model find the right section?',
        href: '/work/ml4ed',
        when: '2025',
        type: 'Paper',
    },
    {
        id: 'commonwealth',
        title: 'Commonwealth',
        code: 'malloc(sizeof(Asset))',
        question: 'What if 300 photos arrive at once?',
        href: '/work/commonwealth',
        when: '2026',
        type: 'Asset',
    },
    {
        id: 'transformer',
        title: 'Transformer',
        code: 'malloc(sizeof(Tensor))',
        question: 'Which tensors do I still need for the backward pass?',
        href: '/work/transformer',
        when: '2026',
        type: 'Tensor',
    },
    {
        id: 'kernels',
        title: 'GPU kernels',
        code: 'malloc(sizeof(Tile))',
        question: 'What are the other threads reading?',
        href: '/work/kernels',
        when: '2026',
        type: 'Tile',
    },
];
