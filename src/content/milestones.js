// The homepage illustration: one layer per milestone, oldest at the bottom.
// It's how my interests spread across the layers of a computer, not a strict
// timeline. Each "allocation" stands for something I learned and kept, the way
// memory gets added on the heap. The code is an illustrative C-style metaphor,
// not taken from any of these projects, and the stack isn't a picture of
// real hardware.
//
// href:    the main project for this layer
// label:   the short name drawn next to the layer
// related: other entries the layer links to (the full list is on /work)

export const milestones = [
    {
        id: 'api',
        title: 'Applications and AI APIs',
        label: 'First API calls',
        code: 'main()',
        question: 'What actually happens after I send a prompt?',
        note: 'It started with calling models through an API, and wanting to know what was on the other side.',
        href: '/work/sentinel',
        when: '2025',
        type: 'Program',
    },
    {
        id: 'ml4ed',
        title: 'Machine learning research',
        label: 'ML4Ed',
        code: 'malloc(sizeof(Paper))',
        question: 'Does the cited paper actually support that claim?',
        note: 'Research on evaluating research writing with language models: checking citations against their sources, and finding sections in PDFs.',
        href: '/work/ml4ed',
        related: [{ label: 'Project Scribe', href: '/work/scribe' }],
        when: '2025',
        type: 'Paper',
    },
    {
        id: 'commonwealth',
        title: 'Distributed infrastructure',
        label: 'Commonwealth',
        code: 'malloc(sizeof(Asset))',
        question: 'What happens when 300 images arrive at once?',
        note: 'A summer on what happens around a model in production: two queues, retries, cost.',
        href: '/work/commonwealth',
        when: '2026',
        type: 'Asset',
    },
    {
        id: 'transformer',
        title: 'Models and autodiff',
        label: 'Transformer',
        code: 'malloc(sizeof(Tensor))',
        question: 'Where did those 175 seconds go?',
        note: 'A GPT-style model with my own backward pass, then my own C++ autograd underneath it.',
        href: '/work/transformer',
        when: '2026',
        type: 'Tensor',
    },
    {
        id: 'kernels',
        title: 'GPU and performance engineering',
        label: 'GPU kernels',
        code: 'malloc(sizeof(Tile))',
        question: 'What are the other threads reading?',
        note: 'Matrix multiplication from cache-friendly CPU code to CUDA, which led into GPU research on encrypted databases.',
        href: '/work/kernels',
        related: [{ label: 'ARCH Lab', href: '/work/arch-lab' }],
        when: '2026',
        type: 'Tile',
    },
    {
        id: 'minios',
        title: 'Operating systems',
        label: 'MiniOS',
        code: 'malloc(sizeof(Process))',
        question: 'Who decides which program runs next, and what it’s allowed to touch?',
        note: 'A Rust operating system that started as a scheduler on my Mac and now boots as a kernel in QEMU.',
        href: '/work/minios',
        when: '2026',
        type: 'Process',
    },
];
