// The complete record of work: experience, research and projects in one list.
// Facts come from my résumé and the earlier versions of this site. Case-study
// prose for the larger entries lives in src/case-studies/.
//
// kind:  'experience' | 'research' | 'project' | 'teaching'
// art:   which illustration in src/components/art/ draws this project
// order: newest first within the archive

export const projects = [
    {
        slug: 'commonwealth',
        title: 'Commonwealth image search',
        kind: 'experience',
        org: 'Massachusetts EOTSS',
        role: 'AI Software Engineering Intern',
        when: 'May – Aug 2026',
        year: '2026',
        art: 'river',
        caseStudy: true,
        lede: 'Finding one photo used to take staff about twelve minutes. In the pilot it took less than two minutes. A lot of my work went into what happened before anyone searched.',
        summary: 'Multimodal search over roughly 100,000 ecological restoration images, built on S3, SQS, Lambda, Bedrock and Aurora PostgreSQL.',
        outcomes: [
            { value: '~12 → <2 min', label: 'to find one photo, in the pilot (team result)' },
            { value: '0 failed jobs', label: 'across the 300+ image bursts we tested' },
            { value: '~56%', label: 'lower token cost on text-to-SQL, from prefix caching' },
        ],
        question: 'What if 300 photos arrive at once?',
        stack: ['AWS S3', 'SQS', 'Lambda', 'Bedrock', 'Aurora PostgreSQL', 'SSO'],
        links: [],
        aliases: ['eotss', 'experience/eotss'],
    },
    {
        slug: 'kernels',
        title: 'Matrix multiplication, CPU to CUDA',
        shortTitle: 'Kernels',
        kind: 'project',
        when: '2026',
        year: '2026',
        art: 'tiles',
        caseStudy: true,
        lede: 'I got a 1.54× speedup just by transposing B. I hadn’t touched CUDA yet.',
        summary: 'Single-threaded CPU matmul from 2.21 to 6.26 GFLOP/s at N = 1024, then an untiled CUDA kernel at 429 GFLOP/s.',
        outcomes: [
            { value: '2.83×', label: 'CPU, 2.21 → 6.26 GFLOP/s at N = 1024' },
            { value: '429 GFLOP/s', label: 'CUDA kernel, untiled' },
            { value: '16.3×', label: 'separable vs direct Gaussian blur' },
        ],
        question: 'What are the other threads reading?',
        stack: ['C++', 'CUDA', 'Nsight Compute', 'SLURM'],
        links: [{ label: 'Code on GitHub', href: 'https://github.com/GeekyMS/CUDA-learning' }],
        lab: 'stride',
    },
    {
        slug: 'transformer',
        title: 'A transformer, by hand',
        shortTitle: 'Transformer',
        kind: 'project',
        when: '2026',
        year: '2026',
        art: 'attention',
        caseStudy: true,
        lede: 'I’d written loss.backward() plenty of times. I wanted to see if I could do the backward pass for attention myself.',
        summary: 'A GPT-style model in NumPy with a hand-derived backward pass, then the operators again in C++ with an arena allocator and an autograd tape.',
        outcomes: [
            { value: '1e-5', label: 'agreement with PyTorch gradients' },
            { value: 'ln(V)', label: 'untrained loss matched the expected baseline' },
            { value: 'C++', label: 'arena allocator and reverse-mode tape' },
        ],
        question: 'Which tensors do I still need for the backward pass?',
        stack: ['Python', 'NumPy', 'C++', 'PyTorch (as a reference)'],
        links: [{ label: 'Code on GitHub', href: 'https://github.com/GeekyMS/PersonalTransformer' }],
    },
    {
        slug: 'ml4ed',
        title: 'Finding section boundaries in papers',
        shortTitle: 'ML4Ed',
        kind: 'research',
        org: 'ML4Ed Lab, UMass Amherst',
        role: 'Undergraduate Researcher',
        when: 'Sep 2025 – present',
        year: '2025–26',
        art: 'pages',
        caseStudy: true,
        lede: 'Accuracy went from 64% to 76%. On a set of 25 papers, that’s three more papers. I’d start by looking at the six we still missed.',
        summary: 'A multi-agent LLM pipeline that extracts section boundaries from research PDFs, checked against the PDF itself, and a framework for evaluating long-form LLM writing.',
        outcomes: [
            { value: '64% → 76%', label: 'section-boundary extraction, 25-paper benchmark' },
            { value: '≤ 3', label: 'iterations for the verifier loop to converge' },
            { value: '5 tiers', label: 'in the evaluation framework' },
        ],
        question: 'Did the model find the right section?',
        stack: ['Python', 'LLMs', 'PDF layout detection'],
        links: [],
        aliases: ['experience/ml4ed'],
    },
    {
        slug: 'datavault',
        title: 'DataVault',
        kind: 'project',
        role: 'Team project · HackUMass XIII winner',
        when: 'Nov 2025',
        year: '2025',
        art: 'vault',
        lede: 'Natural-language questions over data that stays AES-256 encrypted. Our team won HackUMass XIII with it.',
        summary: 'Privacy-preserving natural-language retrieval over AES-256 encrypted data.',
        outcomes: [{ value: 'Winner', label: 'HackUMass XIII' }],
        question: 'Can natural-language access stay useful without showing the model the raw data?',
        stack: ['gRPC', 'Docker', 'Vultr'],
        links: [{ label: 'Code on GitHub (team repository)', href: 'https://github.com/P-Bhanu-Sohan/DataVault' }],
        body: [
            'We wanted to let someone ask a question in plain English about data that never sits unencrypted where the model can see it. Records were stored under AES-256, personally identifying fields were anonymized before anything reached a model, and guardrails stopped raw data from coming back out in an answer.',
            'Underneath that were custom gRPC connectors for ingestion and storage, and a Dockerized CI/CD pipeline that deployed to Vultr Cloud.',
        ],
    },
    {
        slug: 'sentinel',
        title: 'Project Sentinel',
        kind: 'project',
        when: 'Jun – Aug 2025',
        year: '2025',
        art: 'packets',
        lede: 'An intrusion detector trained on CICIDS2017, which handed its alerts to a language model API to explain in plain English.',
        summary: 'XGBoost intrusion detection with 98.7% recall and 95.9% accuracy, plus model-written incident reports.',
        outcomes: [
            { value: '98.7%', label: 'recall on CICIDS2017' },
            { value: '95.9%', label: 'accuracy' },
        ],
        question: 'What happens after I send a prompt?',
        stack: ['Python', 'XGBoost', 'OpenAI API', 'Flask', 'React'],
        links: [{ label: 'Code on GitHub', href: 'https://github.com/GeekyMS/Autonomous-AI-Cybersecurity-Agent' }],
        body: [
            'I trained and tuned an XGBoost classifier on the CICIDS2017 network traffic dataset. It reached 98.7% recall and 95.9% accuracy at flagging intrusions.',
            'A flagged flow is a row of numbers. To make it readable, the backend sent the raw attack data to OpenAI’s API and got back a short report a person could act on. A Flask backend served both, and a React dashboard showed threats as they were detected.',
        ],
    },
    {
        slug: 'tech-know',
        title: 'Teaching Python in Srinagar',
        shortTitle: 'Tech Know',
        kind: 'teaching',
        org: 'Tech Know',
        role: 'Team Leader and Instructor',
        when: 'Aug 2023',
        year: '2023',
        lede: 'I led five instructors in a city-wide Python program for more than 150 students, and taught a cohort of 30 myself.',
        summary: 'Team lead for a city-wide Python education initiative in Srinagar, India.',
        outcomes: [
            { value: '150+', label: 'students across the initiative' },
            { value: '30+', label: 'in the cohort I taught' },
        ],
        stack: ['Python', 'OpenCV'],
        links: [],
        body: [
            'Tech Know ran a city-wide initiative to teach Python in Srinagar. I led a team of five instructors across more than 150 students.',
            'I also taught a cohort of over 30 students myself, from the fundamentals up to more advanced material, including computer vision with OpenCV.',
        ],
    },
];

export const kinds = {
    experience: 'Experience',
    research: 'Research',
    project: 'Project',
    teaching: 'Teaching',
};

export const getProject = (slug) => projects.find((p) => p.slug === slug);

// Old URLs, so links from résumés and earlier versions of the site keep working.
export const redirects = {
    '/experience': '/work',
    '/experience/eotss': '/work/commonwealth',
    '/experience/ml4ed': '/work/ml4ed',
    '/work/eotss': '/work/commonwealth',
};
