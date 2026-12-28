import { Link } from 'react-router-dom';
import MemoryStack from '../components/MemoryStack';
import ProjectArt from '../components/art/ProjectArt';
import { SchedulerPreview } from '../components/diagrams/SchedulerSim';
import { ArrowRight } from '../components/icons';
import { byTier, getProject, kinds, sourceLink } from '../content/projects';
import { getExperiment } from '../content/lab';
import { site } from '../content/site';
import { status, statusLabel } from '../content/status';
import { notes, formatDate } from '../lib/content';
import { useHead } from '../lib/head';

// Three flagship projects with their illustrations, then a compact list of
// the rest by tier. Everything is on /work.
const FEATURED = ['minios', 'transformer', 'commonwealth'];
const FEATURE_NOTE = {
    minios: 'Rust · no_std · AArch64 · QEMU',
    transformer: 'NumPy → C++ · autograd tape · arena · OpenBLAS',
    commonwealth: 'S3 → SQS 1 → Lambda → Bedrock → SQS 2 → Lambda → Aurora',
};
const FEATURE_CTA = {
    minios: 'Run the scheduler',
    transformer: 'Step through attention, forward and back',
    commonwealth: 'Follow one photo through it',
};

export default function Home() {
    useHead({ path: '/' });
    const latest = notes.filter((n) => !n.draft).slice(0, 3);
    const lab = getExperiment('scheduler');

    return (
        <>
            <section className="wrap hero" aria-labelledby="intro">
                <div className="hero-grid">
                    <div className="hero-copy">
                        <h1 id="intro" className="hero-name">
                            <span style={{ display: 'block' }}>Raza</span>{' '}
                            <span style={{ display: 'block' }}>Alaqaband</span>
                        </h1>
                        <div className="hero-intro">
                            <p>
                                I’m a computer science student at UMass Amherst. I got into AI by making API calls.
                                Eventually I wanted to understand what was happening underneath, so I started
                                building transformers, writing CUDA kernels, and lately an operating system.
                            </p>
                            <p>
                                These days I’m most interested in GPU programming, ML infrastructure, operating systems
                                and distributed systems. I write down what I find out along the way.
                            </p>
                        </div>
                        <p className="status-line">
                            <span className="status-tag">{statusLabel[status.next.state]}</span>
                            <Link to="/now">{status.next.line}</Link>
                        </p>
                        <p className="hero-links">
                            <a href={site.github}>GitHub</a>
                            <a href={site.linkedin}>LinkedIn</a>
                            <a href={`mailto:${site.email}`}>Email</a>
                        </p>
                    </div>
                    <MemoryStack />
                </div>
            </section>

            <section className="wrap home-section" aria-labelledby="selected-work">
                <div className="section-head">
                    <h2 id="selected-work">Selected work</h2>
                    <Link to="/work" className="meta arrow-link">
                        <span className="label">Everything</span> <ArrowRight />
                    </Link>
                </div>

                <div className="features">
                    {FEATURED.map((slug) => {
                        const p = getProject(slug);
                        const src = sourceLink(p);
                        return (
                            <article key={slug} className="featured">
                                <Link to={`/work/${slug}`} className="featured-art" style={{ viewTransitionName: `art-${slug}` }} viewTransition tabIndex={-1} aria-hidden="true">
                                    <ProjectArt art={p.art} />
                                </Link>
                                <div>
                                    <p className="meta">
                                        {p.org ? `${p.org} · ` : ''}
                                        {p.when}
                                        {p.status && <span className="featured-status"> · {p.status}</span>}
                                    </p>
                                    <h3 style={{ marginTop: 10 }}>
                                        <Link to={`/work/${slug}`} className="featured-title" viewTransition>
                                            <span className="label">{p.title}</span>
                                        </Link>
                                    </h3>
                                    {p.featured.map((para) => (
                                        <p key={para.slice(0, 20)} className="featured-text">
                                            {para}
                                        </p>
                                    ))}
                                    <p className="meta featured-note">{FEATURE_NOTE[slug]}</p>
                                    <p className="featured-links">
                                        <Link to={`/work/${slug}`} className="arrow-link">
                                            <span className="label">{FEATURE_CTA[slug]}</span> <ArrowRight />
                                        </Link>
                                        {src && (
                                            <a href={src.href} className="meta">
                                                Source
                                            </a>
                                        )}
                                    </p>
                                </div>
                            </article>
                        );
                    })}
                </div>

                <div className="more-work">
                    {[
                        [2, 'Research and technical depth'],
                        [3, 'More engineering work'],
                    ].map(([tier, heading]) => (
                        <section key={tier} aria-label={heading}>
                            <h3 className="meta more-head">{heading}</h3>
                            <ul className="more-list">
                                {byTier(tier).map((p) => (
                                    <li key={p.slug}>
                                        <Link to={`/work/${p.slug}`} className="more-item" viewTransition>
                                            <span className="more-glyph" aria-hidden="true">
                                                {p.art && <ProjectArt art={p.art} variant="glyph" />}
                                            </span>
                                            <span className="more-title">
                                                <span className="label">{p.shortTitle && p.org ? p.shortTitle : p.title}</span>
                                                <span className="meta">
                                                    {' '}
                                                    {kinds[p.kind]} · {p.year}
                                                </span>
                                            </span>
                                            <span className="more-text">{p.summary}</span>
                                        </Link>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ))}
                </div>
            </section>

            <div className="wrap home-section two-col">
                <section aria-labelledby="latest-notes">
                    <div className="section-head">
                        <h2 id="latest-notes">Notes</h2>
                        <Link to="/notes" className="meta arrow-link">
                            <span className="label">All notes</span> <ArrowRight />
                        </Link>
                    </div>
                    <div className="note-list">
                        {latest.map((n) => (
                            <Link key={n.slug} to={`/notes/${n.slug}`} className="note-item">
                                <p className="meta">
                                    {n.reading ? 'Reading · ' : ''}
                                    {n.date || n.updated ? formatDate(n.updated || n.date) : n.stage ? <span className="stage" data-stage={n.stage}>{n.stage}</span> : null}
                                </p>
                                <h3 style={{ marginTop: 4 }}>{n.title}</h3>
                                <p>{n.summary}</p>
                            </Link>
                        ))}
                    </div>
                </section>

                <section aria-labelledby="from-the-lab">
                    <div className="section-head">
                        <h2 id="from-the-lab">Lab</h2>
                        <Link to="/lab" className="meta arrow-link">
                            <span className="label">All experiments</span> <ArrowRight />
                        </Link>
                    </div>
                    <Link to={`/lab/${lab.slug}`} className="lab-card">
                        <div className="lab-card-art" aria-hidden="true">
                            <div style={{ padding: '18px 22px 6px' }}>
                                <SchedulerPreview />
                            </div>
                        </div>
                        <div className="lab-card-body">
                            <p className="meta">{lab.kind}</p>
                            <h3 className="lab-title" style={{ marginTop: 4, fontSize: '1.125rem' }}>
                                {lab.title}
                            </h3>
                            <p style={{ marginTop: 6, color: 'var(--muted)', fontSize: '0.96875rem' }}>{lab.summary}</p>
                        </div>
                    </Link>
                </section>
            </div>
        </>
    );
}
