/* global __RESUME_PDF__ */
export const site = {
    name: 'Raza Alaqaband',
    url: 'https://razaalaqaband.com',
    description:
        'Raza Alaqaband, a CS student at UMass Amherst. Notes and case studies on CUDA kernels, a transformer built from scratch, and AI systems that have to work in production.',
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
    { to: '/about', label: 'About' },
];

// Markdown pages in content/pages/ that get a top-level URL once published.
export const PAGE_SLUGS = ['now', 'uses', 'papers', 'changelog'];

export const education = {
    school: 'University of Massachusetts Amherst',
    degree: 'B.S. in Computer Science',
    college: 'Commonwealth Honors College',
    gpa: '4.0/4.0',
    graduation: 'May 2028',
    honors: ["Chancellor's Award", 'HackUMass XIII winner', 'Hack(H)er413 winner', "Dean's List"],
};

// From the earlier About section of the site.
export const skills = {
    Languages: ['C++', 'C', 'Python', 'CUDA', 'Java', 'JavaScript', 'SQL'],
    'ML and data': ['PyTorch', 'NumPy', 'Pandas', 'scikit-learn', 'LangChain', 'ChromaDB', 'OpenCV'],
    'Systems and infra': ['AWS (S3, SQS, Lambda, Bedrock, Aurora PostgreSQL)', 'Docker', 'PostgreSQL', 'gRPC', 'Linux', 'SLURM', 'Nsight Compute'],
    Web: ['React', 'Flask', 'Django'],
};

export const reading = [
    { title: 'Designing Data-Intensive Applications', author: 'Martin Kleppmann', note: 'ddia' },
    { title: 'Crafting Interpreters', author: 'Robert Nystrom' },
];
