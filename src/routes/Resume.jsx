import { Link } from 'react-router-dom';
import { education, site, skills } from '../content/site';
import { getProject } from '../content/projects';
import { status } from '../content/status';
import { archFilter, citationCheck, commonwealth as cw, extraction, matmulCuda, miniosTests, robotics as rl, sentinel as sn, transformerFullRun as full, transformerTraining as tt } from '../content/benchmarks';
import { useHead } from '../lib/head';

// An HTML résumé built from the same content as the rest of the site. When
// public/resume.pdf exists, the header links straight to the PDF instead.
const [openmp, openblas] = tt.runs;

const EXPERIENCE = [
    {
        slug: 'commonwealth',
        bullets: [
            `Part of the team that built multimodal search over ${cw.photos} ecological restoration photos. In acceptance testing, finding a photo went from ${cw.lookup.before.replace('~', 'about ')} to ${cw.lookup.after.replace('<', 'under ')} (team result).`,
            'Wrote the AWS CDK infrastructure for the event-driven ingestion pipeline (the pipeline code was a team effort): four Lambdas, a work queue before Bedrock image tagging and a results queue after it, each with its own dead-letter queue, an API Gateway and two CloudWatch dashboards. Zero failed jobs in observed bursts of 300+ images.',
            `Owned prompt caching on the text-to-SQL search endpoint, cutting input-token cost by about ${cw.caching.reduction.replace('~', '')} with Bedrock prompt caching, measured in CloudWatch, over indexed Aurora PostgreSQL (GIN and B-tree).`,
            'Wrote the auto-tagging step: a Lambda that normalizes each photo, asks a Claude vision model on Bedrock for tags from a fixed vocabulary, drops anything off the list, and falls back to no tags instead of failing the upload.',
            'Owned staff sign-in through Cognito and enterprise SSO, with the backend verifying the token on every protected request.',
            'Owned the React frontend’s data layer on TanStack Query: shared query-key factories, cache defaults, hover prefetching for the Search and QA/QC pages, and one global handler that sends expired sessions back to sign-in.',
            `Team platform work also included ArcGIS location search mapping EXIF GPS to ${cw.zones} zones, and CloudWatch and X-Ray tracing.`,
        ],
    },
    {
        slug: 'arch-lab',
        bullets: [
            `Profiled an encrypted-database GPU filter: row summation was ${Math.round(archFilter.rowSumShare * 100)}% of execution time. Replaced it with a logical OR reduction for unique-key lookups: ${archFilter.results[1].speedup} GPU speedup at ${archFilter.results[1].workload}, ${archFilter.results[0].speedup} on small tables.`,
            'Validated a six-stage encrypted tree index against plaintext; benchmarked full-scan and selector-based lookups.',
        ],
    },
    {
        slug: 'ml4ed',
        bullets: [
            `Built an LLM citation checker that verifies claims against the cited sources; detected ${(citationCheck.rate * 100).toFixed(1)}% of ${citationCheck.injected} deliberately injected citation errors.`,
            'Built a seven-dimension LLM-as-judge pipeline comparing generated related-work sections with references.',
            `Improved related-work extraction from 64% to 76% (${extraction.before} → ${extraction.after} of ${extraction.papers} papers) with Docling PDF-to-Markdown conversion and grounded boundary checks. Shipped an Overleaf extension for drafting and citation checks.`,
        ],
    },
    {
        slug: 'robotics',
        bullets: [`PPO curriculum for joystick-controlled quadruped locomotion across ${rl.envs.toLocaleString('en-US')} parallel MuJoCo simulations, widening target velocity ranges based on tracking error and fall rates. Simulation, ongoing.`],
    },
    {
        slug: 'tech-know',
        bullets: ['Led a team of five instructors in a city-wide Python initiative for 150+ students; taught a cohort of 30+, including OpenCV.'],
    },
];

const PROJECTS = [
    {
        slug: 'minios',
        bullets: [
            'Operating system in Rust: a no_std scheduler core (FIFO, Round Robin, CFS) shared unchanged between a macOS simulator and a bare-metal AArch64 kernel that boots in QEMU on an emulated Raspberry Pi 3 and 4.',
            `Isolated user programs at EL0 with deny-by-default permission tickets, a read-only FAT32 file system and a shell; ${miniosTests.total} tests at milestone ${miniosTests.milestone}, including hostile programs that attack each defense.`,
        ],
    },
    {
        slug: 'transformer',
        bullets: [
            'GPT-style transformer in NumPy with a hand-derived backward pass, including attention and softmax, matching the PyTorch reference to 1e-5; gradients checked against finite differences.',
            `Ported the operators to a C++ tensor library with reverse-mode autograd and an arena allocator. Swapping handwritten OpenMP matmul for OpenBLAS took the first training update from ${openmp.seconds.toFixed(1)} s to ${openblas.seconds.toFixed(1)} s (${tt.speedup}×, CPU, ${tt.hardware}).`,
            `Over a full 5,000-update run, the C++ version finished ${full.speedup}× faster than NumPy (${full.reduction}% less time), compared as whole pipelines.`,
        ],
    },
    {
        slug: 'kernels',
        bullets: [
            '2.83× single-threaded CPU matmul speedup at N = 1024 (2.21 → 6.26 GFLOP/s) from cache locality and L1 tiling; 1.54× from pre-transposing B alone.',
            `Untiled CUDA kernel at ${matmulCuda.gflops} GFLOP/s. Separable Gaussian blur 16.3× faster than direct convolution (1024 × 1024, 15 × 15 kernel).`,
        ],
    },
    {
        slug: 'sentinel',
        bullets: [`XGBoost intrusion detection on ${sn.dataset} with ${sn.features} flow features: ${sn.recall} recall and ${sn.accuracy} accuracy on ${sn.flows} evaluation flows. Scapy collection, Flask backend, React interface.`],
    },
    {
        slug: 'datavault',
        bullets: ['Best Use of Vultr, HackUMass XIII. Natural-language querying over AES-256 encrypted data, with PII anonymization and guardrails against raw-data exposure.'],
    },
];

function Entry({ slug, bullets }) {
    const p = getProject(slug);
    return (
        <li className="cv-entry">
            <div className="cv-when meta">{p.when}</div>
            <div>
                <h3>
                    <Link to={`/work/${p.slug}`}>{p.org || p.title}</Link>
                </h3>
                <p className="meta">{p.org ? p.role : p.stack?.slice(0, 3).join(', ')}</p>
                <ul>
                    {bullets.map((b) => (
                        <li key={b}>{b}</li>
                    ))}
                </ul>
            </div>
        </li>
    );
}

export default function Resume() {
    useHead({ title: 'Résumé', path: '/resume', description: 'Résumé of Raza Alaqaband: education, experience, research and projects.' });
    return (
        <div className="wrap cv">
            <header className="page-head">
                <h1 className="page-title">Résumé</h1>
                <p className="meta" style={{ marginTop: 16 }}>
                    {site.name} · {site.location} · <a href={`mailto:${site.email}`}>{site.email}</a> · <a href={site.github}>github.com/{site.githubHandle}</a> ·{' '}
                    <a href={site.linkedin}>linkedin.com/in/razaalaqaband</a>
                </p>
                {site.resumePdf && (
                    <p style={{ marginTop: 16 }}>
                        <a href={site.resumePdf}>Download the PDF</a>
                    </p>
                )}
            </header>

            <section className="cv-section">
                <h2 className="kicker">Education</h2>
                <ul>
                    <li className="cv-entry">
                        <div className="cv-when meta">{education.graduation}</div>
                        <div>
                            <h3>{education.school}</h3>
                            <p className="meta">
                                {education.degree} · {education.college} · GPA {education.gpa}
                            </p>
                            <ul>
                                <li>{education.honors.join(', ')}</li>
                                <li>Coursework: {education.coursework.join(', ')}</li>
                            </ul>
                        </div>
                    </li>
                </ul>
            </section>

            <section className="cv-section">
                <h2 className="kicker">Experience</h2>
                <ul>
                    <li className="cv-entry">
                        <div className="cv-when meta">{status.next.when}</div>
                        <div>
                            <h3>{status.next.org}</h3>
                            <p className="meta">
                                {status.next.role} · {status.next.place} · incoming
                            </p>
                        </div>
                    </li>
                    {EXPERIENCE.map((e) => (
                        <Entry key={e.slug} {...e} />
                    ))}
                </ul>
            </section>

            <section className="cv-section">
                <h2 className="kicker">Projects</h2>
                <ul>
                    {PROJECTS.map((e) => (
                        <Entry key={e.slug} {...e} />
                    ))}
                </ul>
            </section>

            <section className="cv-section">
                <h2 className="kicker">Skills</h2>
                <dl className="cv-skills">
                    {Object.entries(skills).map(([k, v]) => (
                        <div key={k}>
                            <dt className="meta">{k}</dt>
                            <dd>{v.join(', ')}</dd>
                        </div>
                    ))}
                </dl>
            </section>
        </div>
    );
}
