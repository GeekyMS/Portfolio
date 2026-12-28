/* global __RESUME_PDF__ */
export const site = {
    name: 'Raza Alaqaband',
    url: 'https://razaalaqaband.com',
    description:
        'Raza Alaqaband, a CS student at UMass Amherst. Case studies and notes on a transformer built from scratch, CUDA kernels, GPU research and AI systems that have to work in production.',
    location: 'Boston, MA',
    email: 'ralaqaband@umass.edu',
    github: 'https://github.com/GeekyMS',
    githubHandle: 'GeekyMS',
    linkedin: 'https://linkedin.com/in/razaalaqaband',
    // Set by vite.config.js: '/resume.pdf' when public/resume.pdf exists, otherwise null.
    resumePdf: typeof __RESUME_PDF__ === 'undefined' ? null : __RESUME_PDF__,
};

export const resumeHref = site.resumePdf || '/resume';

export const nav = [
    { to: '/', label: 'Home', end: true },
    { to: '/work', label: 'Work' },
    { to: '/lab', label: 'Lab' },
    { to: '/notes', label: 'Notes' },
    // /outside is part of About, so About stays lit there.
    { to: '/about', label: 'About', also: ['/outside'] },
];

// Markdown pages in content/pages/ that get a top-level URL once published.
export const PAGE_SLUGS = ['now', 'uses', 'papers', 'changelog'];

export const education = {
    school: 'University of Massachusetts Amherst',
    degree: 'B.S. in Computer Science',
    college: 'Commonwealth Honors College',
    gpa: '4.0/4.0',
    graduation: 'May 2028',
    honors: ['$64K Chancellor’s Award', 'Dean’s List', 'HackUMass XIII · Best Use of Vultr', 'Hack(H)er413 · Best Beginner Hack'],
    coursework: [
        'Graduate Machine Learning',
        'Algorithms',
        'Computer Systems Principles',
        'Data Structures',
        'Probability and Statistics',
        'Linear Algebra',
        'Discrete Mathematics',
        'Calculus I–III',
    ],
};

// Used by the résumé page. The About page shows tools next to the work they were used for instead.
export const skills = {
    Languages: ['Python', 'C++', 'Rust', 'SQL', 'TypeScript', 'Java', 'Bash'],
    Systems: ['Rust (no_std)', 'AArch64', 'QEMU', 'Operating systems'],
    'ML and HPC': ['PyTorch', 'NumPy', 'scikit-learn', 'XGBoost', 'PPO', 'CUDA', 'OpenMP', 'OpenBLAS', 'SLURM', 'MuJoCo'],
    'LLM systems': ['LLM evaluation', 'RAG', 'AWS Bedrock', 'ChromaDB', 'Text-to-SQL', 'Docling', 'Citation verification', 'Prompt caching'],
    Infrastructure: ['FastAPI', 'PostgreSQL', 'Aurora PostgreSQL', 'Docker', 'Linux', 'Git', 'AWS Lambda', 'Amazon SQS', 'Amazon S3', 'AWS CDK', 'CloudWatch', 'X-Ray', 'Cognito'],
};

// The About page's technical index: each tool next to where I used it.
// `work` is a project slug, so the link always follows the project.
export const toolIndex = [
    { area: 'Systems and performance', items: [
        { tools: 'Rust, no_std, AArch64, QEMU', work: 'minios', what: 'operating system: schedulers, kernel, isolated user programs' },
        { tools: 'C++, OpenMP, OpenBLAS', work: 'transformer', what: 'tensor library, autograd tape, arena allocator' },
        { tools: 'CUDA, std::thread, Nsight Compute, SLURM', work: 'kernels', what: 'matrix multiplication, prefix scans and convolution' },
        { tools: 'GPU profiling', work: 'arch-lab', what: 'encrypted database filters' },
    ] },
    { area: 'Machine learning', items: [
        { tools: 'NumPy, PyTorch (as a reference)', work: 'transformer', what: 'GPT-style model with a hand-derived backward pass' },
        { tools: 'PPO, MuJoCo', work: 'robotics', what: 'quadruped locomotion curriculum' },
        { tools: 'XGBoost, Scapy, Flask, React', work: 'sentinel', what: 'network intrusion detection' },
    ] },
    { area: 'LLM systems', items: [
        { tools: 'LLM-as-judge, citation verification, Docling', work: 'ml4ed', what: 'evaluating and checking research writing' },
        { tools: 'PDF text blocks, LLM extraction loop', work: 'scribe', what: 'finding a section’s boundaries in academic PDFs' },
        { tools: 'Bedrock, text-to-SQL, prompt caching', work: 'commonwealth', what: 'image tagging and natural-language search' },
    ] },
    { area: 'Infrastructure', items: [
        { tools: 'AWS CDK, S3, SQS, Lambda', work: 'commonwealth', what: 'infrastructure for the two-queue ingestion pipeline' },
        { tools: 'Cognito, CloudWatch, X-Ray, AWS CDK', work: 'commonwealth', what: 'sign-in, monitoring, tracing, provisioning' },
        { tools: 'React, TanStack Query', work: 'commonwealth', what: 'frontend caching, hover prefetching, session expiry' },
        { tools: 'gRPC, Docker', work: 'datavault', what: 'connectors and deployment' },
        { tools: 'Django, SQLite', work: 'pennywise', what: 'a hackathon budgeting app' },
    ] },
];

export const reading = [
    { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', note: 'ddia' },
    { title: 'Crafting Interpreters', author: 'Robert Nystrom' },
];
