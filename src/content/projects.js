// The complete record of work: experience, research and projects in one list.
// Measured numbers come from src/content/benchmarks.js so they only live in one
// place. Long-form case studies live in src/case-studies/ and are registered in
// src/routes/Project.jsx.
//
// Fields (only title, slug, kind, when, lede and summary are required):
//
//   kind      'experience' | 'research' | 'project' | 'teaching'
//   tier      1 = homepage feature, 2 = research and depth, 3 = more work.
//             Entries without a tier stay in the archive only.
//   lede      one or two sentences: the project page's opening line
//   summary   one sentence: cards, search, page descriptions
//   featured  3–5 sentences for the homepage (tier 1 only)
//   about     60–120 words for the Work archive
//   status    where it stands now, in a few words
//   outcomes  measured or factual highlights; the first is shown on rows
//   stack     technologies, as plain names
//   links     outbound links: source first
//   art       which illustration in src/components/art/ draws it
//   lab       slug of a Lab experiment that came out of it
//   see       slugs of closely related entries
//   body      paragraphs, for entries without a case study
//
// Order: newest first. The incoming internship lives in src/content/status.js.

import {
    archFilter,
    citationCheck,
    commonwealth as cw,
    extraction,
    matmulCpu,
    matmulCuda,
    convolution,
    miniosTests,
    prefixScan,
    robotics as rl,
    schedulerCompare,
    sentinel as sn,
    transformerFullRun as full,
    transformerTraining as tt,
} from './benchmarks.js';

const [, , tiled] = matmulCpu.rows;
const [smallTables, rows15k] = archFilter.results;
const [scan1m] = prefixScan.rows;
const fifoRow = schedulerCompare.rows.find((r) => r.id === 'fifo');
const cfsRow = schedulerCompare.rows.find((r) => r.id === 'cfs');

const gh = (repo) => `https://github.com/GeekyMS/${repo}`;

export const projects = [
    {
        slug: 'minios',
        title: 'MiniOS',
        kind: 'project',
        tier: 1,
        when: 'Sep 2026 – present',
        year: '2026',
        art: 'sched',
        caseStudy: true,
        status: 'Active development',
        lede: 'An operating system in Rust that started as a process scheduler on my Mac. The same scheduling code now decides which kernel thread runs inside MiniOS.',
        summary:
            'A Rust operating system that boots in QEMU on an emulated Raspberry Pi, with CFS-scheduled kernel threads, isolated user programs, ticket-based permissions and a FAT32 file system that runs as an ordinary program.',
        featured: [
            'I started MiniOS for an honors systems course. The first version ran on my Mac and let me try out a process table, three scheduling policies and real child processes.',
            'Then I pulled the scheduling logic out of the host code so a kernel could use it too. MiniOS now boots in QEMU on an emulated Raspberry Pi, schedules kernel threads with that same code, and runs isolated user programs, with a file system and a shell of their own.',
            'Most of the work since then has gone into what a program should be allowed to do, and making sure the kernel actually enforces it.',
        ],
        about:
            'An operating system in Rust that grew out of a scheduler. Part 1 ran on macOS: a process table, a linked ready queue, FIFO, Round Robin and CFS, and real child processes. Part 2 moved that scheduler core, which has no std, no unsafe code and no dependencies, into a bare-metal kernel for the Raspberry Pi. It boots in QEMU, schedules kernel threads with CFS, runs untrusted programs in their own memory, and hands out permissions as tickets: a program can be given one folder without seeing the rest of the disk. The file system and the shell are ordinary user programs.',
        outcomes: [
            { value: `${cfsRow.response} ms`, label: `average response under CFS vs ${fifoRow.response} ms under FIFO, same workload, simulated` },
            { value: String(miniosTests.total), label: `tests passing at milestone ${miniosTests.milestone}, Dec 2026` },
            { value: 'no_std', label: 'one scheduler core for the Mac version and the kernel' },
        ],
        stack: ['Rust', 'no_std', 'AArch64', 'QEMU', 'FAT32'],
        links: [
            { label: 'Code on GitHub', href: gh('MiniOS') },
            { label: 'Experiment log', href: `${gh('MiniOS')}/blob/main/EXPERIMENTS.md` },
            { label: 'H230 course discussions', href: gh('H230-Discussions') },
        ],
        lab: 'scheduler',
    },
    {
        slug: 'arch-lab',
        title: 'GPU filters for encrypted databases',
        shortTitle: 'ARCH Lab',
        kind: 'research',
        tier: 2,
        org: 'ARCH Lab, UMass Amherst',
        role: 'Undergraduate Researcher',
        when: 'Sep 2026 – present',
        year: '2026',
        place: 'Amherst, MA',
        art: 'cipher',
        caseStudy: true,
        status: 'Ongoing research',
        lede: 'Almost half of the time in the filter was going into summing rows. For the unique-key lookups I was working on, a logical OR reduction gives the same answer.',
        summary:
            'GPU acceleration for encrypted database operations: profiling the filter, changing the reduction for unique-key lookups, and checking an encrypted tree index against plaintext.',
        about:
            'GPU research on running database operations over encrypted data. I profiled the filter and found that summing rows took 49% of its time. For unique-key lookups at most one row can match, so a logical OR reduction gives the same answer as the sum, more cheaply. That change measured 1.33× faster at 15,000 rows and 5–7× on small tables. I also checked a six-stage encrypted tree index against plaintext results, and benchmarked full scans against selector-based lookups.',
        outcomes: [
            { value: `${Math.round(archFilter.rowSumShare * 100)}%`, label: 'of profiled filter time was row summation' },
            { value: rows15k.speedup, label: `GPU speedup at ${rows15k.workload}` },
            { value: smallTables.speedup, label: `on ${smallTables.workload.toLowerCase()}` },
        ],
        stack: ['CUDA', 'C++', 'GPU profiling', 'Encrypted query processing'],
        links: [],
        see: ['kernels'],
    },
    {
        slug: 'robotics',
        title: 'A velocity curriculum for a simulated quadruped',
        shortTitle: 'Robotics Club',
        kind: 'research',
        tier: 3,
        org: 'UMass Robotics Club',
        role: 'Software Research Team Member',
        when: 'Sep 2026 – present',
        year: '2026',
        place: 'Amherst, MA',
        art: 'gait',
        caseStudy: true,
        status: 'Ongoing, simulation only',
        lede: 'I’m working on a PPO curriculum that teaches a simulated quadruped to follow joystick commands. It starts with slow target velocities and widens the range as tracking error and falls come down.',
        summary: `Reinforcement learning for joystick-controlled quadruped locomotion, trained across ${rl.envs.toLocaleString('en-US')} parallel MuJoCo simulations. Simulation only, and ongoing.`,
        about: `Reinforcement learning for a quadruped that follows joystick commands, trained with PPO across ${rl.envs.toLocaleString('en-US')} MuJoCo simulations running in parallel. I wrote the curriculum: training starts with a narrow range of target velocities, and the range widens only when the policy tracks the commands it has well enough and falls rarely enough. This is all in simulation, and still in progress.`,
        outcomes: [
            { value: rl.envs.toLocaleString('en-US'), label: 'parallel MuJoCo simulations' },
            { value: 'PPO', label: 'with a velocity-range curriculum' },
        ],
        stack: ['Python', 'PPO', 'MuJoCo'],
        links: [],
    },
    {
        slug: 'transformer',
        title: 'Transformer & autograd from scratch',
        shortTitle: 'Transformer',
        kind: 'project',
        tier: 1,
        when: '2026',
        year: '2026',
        art: 'attention',
        caseStudy: true,
        status: 'CPU version done; CUDA planned',
        lede: `I wanted to implement a transformer’s training loop myself, gradients included. That took me from NumPy and hand-derived backward passes to a C++ runtime with its own autograd tape, arena allocator and a first training update that took ${tt.runs[0].seconds.toFixed(1)} seconds.`,
        summary: 'A character-level GPT in NumPy with hand-derived gradients, then again in C++ with a tensor type, a tape-based autograd, an arena allocator and OpenBLAS.',
        featured: [
            'I wanted to understand enough of a transformer to write the training loop myself, gradients included. I started in NumPy, derived every backward pass by hand and checked each one against PyTorch.',
            `Moving to C++ brought a different set of problems: somewhere to keep intermediate tensors, a tape to record operations for autograd, and a matrix multiply that didn’t take ${tt.runs[0].seconds.toFixed(0)} seconds for the first training update.`,
            `Swapping my OpenMP multiply for OpenBLAS made that first update ${tt.speedup}× faster. Over a full ${full.updates.toLocaleString('en-US')}-update run, the C++ version finished ${full.speedup}× faster than NumPy.`,
        ],
        about: `A 4.8M-parameter character-level transformer trained on Tiny Shakespeare, built twice. The NumPy version has hand-derived backward passes for every operator, checked against PyTorch to within 10⁻⁵ and against finite differences. The C++ version has its own tensor type, a tape for reverse-mode autograd and an arena allocator, and it was checked operator by operator against NumPy. OpenBLAS made the first training update ${tt.speedup}× faster than my handwritten OpenMP multiply (${tt.runs[0].seconds.toFixed(1)} s to ${tt.runs[1].seconds.toFixed(1)} s), and a full ${full.updates.toLocaleString('en-US')}-update C++ run finished ${full.speedup}× faster than NumPy’s.`,
        outcomes: [
            { value: `${tt.speedup}×`, label: `first training update on CPU, OpenMP → OpenBLAS (${tt.hardware})` },
            { value: `${full.speedup}×`, label: `${full.updates.toLocaleString('en-US')}-update training loop, C++ vs NumPy, as whole pipelines` },
            { value: '1e-5', label: 'agreement with the PyTorch reference' },
        ],
        stack: ['Python', 'NumPy', 'C++', 'OpenBLAS', 'OpenMP', 'SLURM', 'PyTorch (as a reference)'],
        links: [
            { label: 'Code on GitHub', href: gh('PersonalTransformer') },
            { label: 'Benchmark notes', href: `${gh('PersonalTransformer')}/blob/main/bench/cpu_blas.md` },
        ],
        lab: 'attention-backward',
    },
    {
        slug: 'commonwealth',
        title: 'Making 100,000 restoration photos searchable',
        shortTitle: 'Commonwealth',
        kind: 'experience',
        tier: 1,
        org: 'Commonwealth of Massachusetts · EOTSS',
        role: 'AI/Software Engineering Intern',
        when: 'May – Aug 2026',
        year: '2026',
        place: 'Amherst, MA',
        art: 'river',
        caseStudy: true,
        status: 'Internship finished',
        lede: 'Finding a particular restoration photo used to take staff about twelve minutes. By the time we tested the new search platform, it took less than two.',
        summary: `Multimodal search over ${cw.photos} ecological restoration photos: a two-queue ingestion pipeline on S3, SQS, Lambda and Bedrock, location search through ArcGIS, and natural-language search over indexed Aurora PostgreSQL.`,
        featured: [
            `Staff had ${cw.photos} photos of ecological restoration sites and no good way to search them. Finding one took about twelve minutes; in acceptance testing on the platform we built, it took under two.`,
            'Every upload goes through two SQS queues, one holding work for the model and one holding results for the database, so a failed write can be retried without running the model again.',
            `It was a team build, and I owned five pieces of it end to end: the pipeline’s AWS CDK infrastructure, its auto-tagging step, prompt caching on search, staff sign-in and the frontend’s TanStack Query data layer. In the ${cw.burst.size}-image bursts we tested, no jobs failed, and prompt caching cut input-token cost on the text-to-SQL endpoint by about 56%.`,
        ],
        about: `A search platform for about 100,000 photos of ecological restoration sites, built by our team during my internship with the state. I owned the pipeline’s AWS CDK infrastructure, its auto-tagging step, prompt caching, sign-in and the frontend’s TanStack Query data layer end to end. Uploads go through two SQS queues: one feeds a Lambda that tags each image with a Bedrock model, and the second holds those results until a separate consumer writes them to Aurora PostgreSQL. Location search goes through ArcGIS, and natural-language questions become parameterized queries over indexed metadata. Staff lookup time went from about 12 minutes to under 2 in acceptance testing, and ${cw.burst.size}-image bursts finished with no failed jobs.`,
        outcomes: [
            { value: `${cw.lookup.before} → ${cw.lookup.after}`, label: 'to find one photo, in acceptance testing (team result)' },
            { value: `${cw.burst.failed} failed jobs`, label: `in the ${cw.burst.size}-image bursts we tested` },
            { value: cw.caching.reduction, label: 'lower input-token cost on text-to-SQL search, from prompt caching' },
        ],
        stack: ['S3', 'SQS', 'Lambda', 'Bedrock', 'Aurora PostgreSQL', 'ArcGIS', 'Cognito', 'React', 'TanStack Query', 'CloudWatch', 'X-Ray', 'AWS CDK'],
        links: [],
        lab: 'two-queues',
        aliases: ['eotss', 'experience/eotss'],
    },
    {
        slug: 'kernels',
        title: 'High-performance computational kernels',
        shortTitle: 'Kernels',
        kind: 'project',
        tier: 2,
        when: '2026',
        year: '2026',
        art: 'tiles',
        caseStudy: true,
        status: 'CPU baselines and one CUDA kernel done; more planned',
        lede: 'I started with a few nested loops and a matrix multiply. Changing the order I walked through memory made it faster before I’d added any parallelism. Then I tried the same thing on prefix scans and convolution, where my parallel scan lost to the plain loop.',
        summary: `Matrix multiplication from ${matmulCpu.rows[0].gflops} to ${tiled.gflops} GFLOP/s on one CPU core and ${matmulCuda.gflops} GFLOP/s in CUDA, a parallel prefix scan that lost, and a separable blur ${convolution.speedup}× faster than the direct one.`,
        about: `A set of performance experiments, CPU first, then CUDA. Matrix multiplication went from ${matmulCpu.rows[0].gflops} to ${tiled.gflops} GFLOP/s on one core by transposing B and tiling for cache, then to ${matmulCuda.gflops} GFLOP/s as an untiled CUDA kernel on a Pascal-class GPU. A separable Gaussian blur ran ${convolution.speedup}× faster than direct 2D convolution. The prefix scan was the surprise: my multithreaded Blelloch scan was slower than a sequential loop at every size I tried, ${scan1m.blelloch} ms vs ${scan1m.sequential} ms at a million elements.`,
        outcomes: [
            { value: `${tiled.speedup}×`, label: `CPU matmul, ${matmulCpu.rows[0].gflops} → ${tiled.gflops} GFLOP/s at N = 1024` },
            { value: `${matmulCuda.gflops} GFLOP/s`, label: 'CUDA matmul kernel, untiled' },
            { value: `${scan1m.blelloch} ms`, label: `parallel Blelloch scan at 1M elements, vs ${scan1m.sequential} ms sequential` },
            { value: `${convolution.speedup}×`, label: 'separable vs direct Gaussian blur' },
        ],
        stack: ['C++', 'CUDA', 'OpenMP', 'std::thread', 'Nsight Compute', 'SLURM'],
        links: [{ label: 'Code on GitHub', href: gh('CUDA-learning') }],
        lab: 'stride',
        see: ['arch-lab'],
    },
    {
        slug: 'ml4ed',
        title: 'Checking citations and evaluating research writing',
        shortTitle: 'ML4Ed',
        kind: 'research',
        tier: 2,
        org: 'ML4Ed Lab, UMass Amherst',
        role: 'Undergraduate Researcher',
        when: 'Sep 2025 – present',
        year: '2025–26',
        place: 'Amherst, MA',
        art: 'pages',
        caseStudy: true,
        status: 'Ongoing research',
        lede: `I built a citation checker that reads the cited source and decides whether it backs up the claim. It caught ${(citationCheck.rate * 100).toFixed(1)}% of ${citationCheck.injected} citation errors we planted on purpose.`,
        summary: 'LLM evaluation for research writing: a citation checker, a seven-dimension LLM-as-judge pipeline for related-work sections, better section extraction from PDFs, and an Overleaf extension.',
        about: `Research on evaluating research writing with language models. I built a citation checker that compares a claim with the source it cites; on ${citationCheck.injected} deliberately injected citation errors it caught ${(citationCheck.rate * 100).toFixed(1)}%. I also built a seven-dimension LLM-as-judge pipeline for related-work sections, and improved how we pull those sections out of PDFs: with Docling and grounded boundary checks, correct extractions went from ${extraction.before} to ${extraction.after} of ${extraction.papers} papers. I also shipped an Overleaf extension for drafting and citation checking.`,
        outcomes: [
            { value: `${(citationCheck.rate * 100).toFixed(1)}%`, label: `of ${citationCheck.injected} injected citation errors detected` },
            { value: `${extraction.before} → ${extraction.after}`, label: `of ${extraction.papers} papers extracted correctly (64% → 76%)` },
            { value: '7', label: 'dimensions in the LLM-as-judge pipeline' },
        ],
        stack: ['Python', 'LLMs', 'Docling', 'LLM-as-judge', 'Overleaf extension'],
        links: [],
        see: ['scribe'],
        aliases: ['experience/ml4ed'],
    },
    {
        slug: 'scribe',
        title: 'Project Scribe',
        kind: 'research',
        tier: 2,
        when: 'Oct 2025 – present',
        year: '2025–26',
        art: 'scribe',
        caseStudy: true,
        status: 'Experimental testbed',
        lede: 'Pulling the related-work section out of a paper sounds easy until the paper has two columns, an odd heading, or no related-work section at all. Scribe is where I try out ways to find those boundaries and check them.',
        summary: 'An experimental pipeline for extracting related-work sections from academic PDFs: a model proposes the boundaries, deterministic checks find them in the PDF, and a verifier sends feedback into the next attempt.',
        about: 'A research testbed for pulling the related-work section out of academic PDFs. It started as a single-shot extractor and became a loop. A model reads the paper in sliding windows and proposes where the section starts and ends. A deterministic gate maps those snippets back to real text blocks and bounding boxes in the PDF, so a made-up boundary can’t slip through. A verifier checks that the result is the right section with nothing from its neighbours, and when an attempt fails, an error-analysis step tells the next attempt what to change, up to three times.',
        outcomes: [
            { value: 'v2 → v4', label: 'single-shot extraction to a checked, iterative loop' },
            { value: '3', label: 'attempts at most, each with feedback from the last' },
            { value: `${extraction.before} → ${extraction.after}`, label: `of ${extraction.papers} papers, in the related ML4Ed research` },
        ],
        stack: ['Python', 'PyMuPDF', 'Docling', 'LLMs', 'Evaluation pipelines'],
        links: [{ label: 'Code on GitHub', href: gh('Project-Scribe') }],
        lab: 'extraction',
        see: ['ml4ed'],
    },
    {
        slug: 'datavault',
        title: 'DataVault',
        kind: 'project',
        tier: 3,
        role: 'Team project · HackUMass XIII',
        award: 'Best Use of Vultr, HackUMass XIII',
        when: 'Nov 2025',
        year: '2025',
        art: 'vault',
        caseStudy: true,
        status: 'Hackathon project',
        lede: 'Our HackUMass XIII project: asking questions about sensitive records without sending raw personal information to a language model. It won Best Use of Vultr.',
        summary: 'A team hackathon project for question answering over sensitive records: identifiers are anonymized before anything is stored or embedded, records are encrypted at rest, and answers come from retrieval over the anonymized text.',
        about: 'Our team’s HackUMass XIII project, which won Best Use of Vultr. We wanted to see how someone could ask questions about sensitive records without handing raw personal information to a language model. On the way in, identifiers are found and replaced, the anonymized record is encrypted with AES-256 and stored in PostgreSQL. To answer a question, the anonymized text is embedded, ChromaDB finds the closest records, and a language model answers from that context. A gRPC backend ties it together, and it ran in Docker on Vultr.',
        outcomes: [
            { value: 'Best Use of Vultr', label: 'HackUMass XIII' },
            { value: '2 flows', label: 'ingestion and retrieval, kept separate' },
        ],
        stack: ['Python', 'gRPC', 'PostgreSQL', 'ChromaDB', 'AES-256', 'Docker', 'Vultr'],
        links: [{ label: 'Code on GitHub (team repository)', href: 'https://github.com/P-Bhanu-Sohan/DataVault' }],
    },
    {
        slug: 'sentinel',
        title: 'Project Sentinel',
        kind: 'project',
        tier: 3,
        when: 'Jun – Aug 2025',
        year: '2025',
        art: 'packets',
        caseStudy: true,
        status: 'Finished',
        lede: 'I wanted to take an intrusion-detection model out of a notebook and see what it looked like inside a running application.',
        summary: `Network intrusion detection: flows built from captured packets, ${sn.features} features each, an XGBoost classifier with ${sn.recall} recall on ${sn.flows} held-out ${sn.dataset} flows, and a Flask and React dashboard.`,
        about: `A defensive monitoring app built around an intrusion-detection model. Sentinel captures packets with Scapy, groups them into bidirectional flows, computes ${sn.features} features per flow and classifies each one with XGBoost. A Flask backend streams the results to a React dashboard, with an optional language-model explanation for each alert, and a mock mode runs the whole thing without live traffic. On ${sn.flows} held-out ${sn.dataset} flows the classifier reached ${sn.recall} recall and ${sn.accuracy} accuracy. Those numbers describe that dataset, not any network it might be pointed at.`,
        outcomes: [
            { value: sn.recall, label: `recall, ${sn.flows} held-out ${sn.dataset} flows` },
            { value: sn.accuracy, label: 'accuracy, same evaluation set' },
            { value: String(sn.features), label: 'features per network flow' },
        ],
        stack: ['Python', 'XGBoost', 'Scapy', 'Flask', 'React'],
        links: [{ label: 'Code on GitHub', href: gh('Project-Sentinel-Autonomous-AI-Cybersecurity-Agent') }],
    },
    {
        slug: 'pennywise',
        title: 'PennyWise',
        kind: 'project',
        tier: 3,
        role: 'Team project · Hack(H)er413',
        award: 'Best Beginner Hack, Hack(H)er413',
        when: 'Feb 2025',
        year: '2025',
        status: 'Hackathon project',
        lede: 'A student budgeting app we built at Hack(H)er413, which won Best Beginner Hack.',
        summary: 'A Django budgeting app for students, built at Hack(H)er413: recording and filtering transactions, and keeping track of textbooks and what they cost.',
        about: 'A student budgeting app our team built at Hack(H)er413, where it won Best Beginner Hack. We wanted to put a few of the expenses students deal with in one place, everyday transactions and textbooks included. We built it in Django on SQLite, with forms for recording transactions, views for filtering them, and a separate section for keeping track of books and what they cost.',
        outcomes: [{ value: 'Best Beginner Hack', label: 'Hack(H)er413' }],
        stack: ['Python', 'Django', 'SQLite', 'HTML', 'CSS'],
        links: [{ label: 'Code on GitHub', href: gh('PennyWise-Hackher413') }],
        body: [
            'PennyWise was a student budgeting app we built at Hack(H)er413. We wanted to bring a few of the expenses students regularly deal with into one place, including everyday transactions and textbook purchases.',
            'We built it in Django with SQLite: forms for recording transactions, views for filtering them, and a separate section for keeping track of books and their costs. It’s a hackathon project, not a financial product. There are no bank connections and it doesn’t give advice.',
            'It won Best Beginner Hack.',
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
        about: 'Before college I led a team of five instructors in Tech Know, a city-wide initiative teaching Python in Srinagar to more than 150 students. I also taught a cohort of over 30 students myself, from the fundamentals up to computer vision with OpenCV.',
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
export const byTier = (tier) => projects.filter((p) => p.tier === tier);
export const sourceLink = (p) => p.links.find((l) => l.href.startsWith('https://github.com/'));

// Old URLs, so links from résumés and earlier versions of the site keep working.
export const redirects = {
    '/experience': '/work',
    '/experience/eotss': '/work/commonwealth',
    '/experience/ml4ed': '/work/ml4ed',
    '/work/eotss': '/work/commonwealth',
    '/work/project-scribe': '/work/scribe',
    '/work/os': '/work/minios',
};
