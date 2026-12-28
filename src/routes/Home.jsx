import { Link } from 'react-router-dom';
import MemoryStack from '../components/MemoryStack';
import ProjectArt from '../components/art/ProjectArt';
import { StridePreview } from '../components/diagrams/StrideExperiment';
import { ArrowRight } from '../components/icons';
import { getProject } from '../content/projects';
import { experiments } from '../content/lab';
import { site } from '../content/site';
import { notes, formatDate } from '../lib/content';
import { useHead } from '../lib/head';

const ROWS = ['transformer', 'kernels', 'ml4ed'];

export default function Home() {
    useHead({ path: '/' });
    const featured = getProject('commonwealth');
    const latest = notes.filter((n) => !n.draft).slice(0, 3);
    const lab = experiments[0];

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
                                I’m a CS student at UMass Amherst. I got into AI by calling an API. At some point I wanted
                                to know how much of it I could build myself.
                            </p>
                            <p>Lately I’ve been writing CUDA kernels and figuring out where the time goes.</p>
                        </div>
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

                <Link to={`/work/${featured.slug}`} className="featured">
                    <div className="featured-art">
                        <ProjectArt art={featured.art} />
                    </div>
                    <div>
                        <p className="meta">
                            {featured.org} · {featured.role} · {featured.when}
                        </p>
                        <h3 style={{ marginTop: 10 }}>
                            <span className="label">{featured.title}</span>
                        </h3>
                        <p style={{ marginTop: 14, maxWidth: '30em' }}>{featured.lede}</p>
                        <p className="arrow-link" style={{ marginTop: 18 }}>
                            <span className="label">Read the case study</span> <ArrowRight />
                        </p>
                    </div>
                </Link>

                <div className="rows" style={{ marginTop: 'clamp(40px, 5vw, 64px)' }}>
                    {ROWS.map((slug) => {
                        const p = getProject(slug);
                        return (
                            <Link key={slug} to={`/work/${slug}`} className="row">
                                <div className="row-glyph" aria-hidden="true">
                                    <ProjectArt art={p.art} variant="glyph" />
                                </div>
                                <h3 className="row-title">
                                    <span className="label">{p.title}</span>
                                </h3>
                                <p className="row-text">{p.lede}</p>
                                <p className="row-side meta">
                                    <span style={{ display: 'block', color: 'var(--ink)' }}>{p.outcomes[0].value}</span>
                                    {p.outcomes[0].label}
                                </p>
                            </Link>
                        );
                    })}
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
                                    {n.date ? formatDate(n.updated || n.date) : n.stage ? <span className="stage" data-stage={n.stage}>{n.stage}</span> : null}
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
                                <StridePreview />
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
