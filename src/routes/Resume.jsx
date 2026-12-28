import { Link } from 'react-router-dom';
import { education, site, skills } from '../content/site';
import { getProject } from '../content/projects';
import { useHead } from '../lib/head';

// An HTML résumé built from the same content as the rest of the site. When
// public/resume.pdf exists, the header links straight to the PDF instead.
const EXPERIENCE = [
    {
        slug: 'commonwealth',
        bullets: [
            'Worked on a multimodal search platform over roughly 100,000 ecological restoration images. In the pilot, finding a photo went from about 12 minutes to under 2 (team result).',
            'Built ingestion on S3, SQS, Lambda, Bedrock and Aurora PostgreSQL, decoupled from model inference. No failed jobs across burst tests of 300+ images.',
            'Cut token cost on the text-to-SQL search endpoint by about 56% with prompt prefix caching.',
            'Integrated enterprise single sign-on for state agency staff.',
        ],
    },
    {
        slug: 'ml4ed',
        bullets: [
            'Improved section-boundary extraction from 64% to 76% on a 25-paper benchmark with a multi-agent LLM pipeline that pairs ML layout detection with deterministic PDF-grounding gates.',
            'Built a verifier / error-analyst feedback loop that converged on corrections within three iterations.',
            'Designed a five-tier evaluation framework for LLM-generated long-form text, validated against human A/B and Likert protocols.',
        ],
    },
    {
        slug: 'tech-know',
        bullets: ['Led a team of five instructors in a city-wide Python initiative for 150+ students; taught a cohort of 30+, including OpenCV.'],
    },
];

const PROJECTS = [
    {
        slug: 'kernels',
        bullets: [
            '2.83× single-threaded CPU matmul speedup at N = 1024 (2.21 → 6.26 GFLOP/s) from cache locality and L1 tiling; 1.54× from pre-transposing B alone.',
            'Untiled CUDA kernel at 429 GFLOP/s. Separable Gaussian blur 16.3× faster than direct convolution (1024 × 1024, 15 × 15 kernel).',
        ],
    },
    {
        slug: 'transformer',
        bullets: [
            'GPT-style transformer in NumPy with a hand-derived backward pass, including attention, matching PyTorch to 1e-5; gradients verified against finite differences.',
            'Ported the operators to a C++ tensor library with an arena allocator and reverse-mode autograd tape, cross-checked against NumPy.',
        ],
    },
    {
        slug: 'datavault',
        bullets: ['Winner, HackUMass XIII. Natural-language querying over AES-256 encrypted data, with PII anonymization and guardrails against raw-data exposure.'],
    },
    {
        slug: 'sentinel',
        bullets: ['XGBoost intrusion detection on CICIDS2017 with 98.7% recall and 95.9% accuracy; model-written reports through the OpenAI API.'],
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
                    {site.name} · <a href={`mailto:${site.email}`}>{site.email}</a> · <a href={site.github}>github.com/{site.githubHandle}</a> ·{' '}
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
                            </ul>
                        </div>
                    </li>
                </ul>
            </section>

            <section className="cv-section">
                <h2 className="kicker">Experience</h2>
                <ul>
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
