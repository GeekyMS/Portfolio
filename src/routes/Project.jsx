import { lazy } from 'react';
import { Link, useParams } from 'react-router-dom';
import ProjectArt from '../components/art/ProjectArt';
import { ArrowRight } from '../components/icons';
import { getProject, kinds, projects } from '../content/projects';
import { getExperiment } from '../content/lab';
import { notesForProject, formatDate } from '../lib/content';
import { useHead } from '../lib/head';
import NotFound from './NotFound';

const caseStudies = {
    commonwealth: lazy(() => import('../case-studies/Commonwealth')),
    transformer: lazy(() => import('../case-studies/Transformer')),
    kernels: lazy(() => import('../case-studies/Kernels')),
    ml4ed: lazy(() => import('../case-studies/ML4Ed')),
    'arch-lab': lazy(() => import('../case-studies/ArchLab')),
    robotics: lazy(() => import('../case-studies/Robotics')),
    minios: lazy(() => import('../case-studies/MiniOS')),
    scribe: lazy(() => import('../case-studies/Scribe')),
    datavault: lazy(() => import('../case-studies/DataVault')),
    sentinel: lazy(() => import('../case-studies/Sentinel')),
};

export default function Project() {
    const { slug } = useParams();
    const project = getProject(slug);
    useHead({
        title: project?.title,
        description: project ? `${project.lede} ${project.summary}` : undefined,
        path: `/work/${slug}`,
    });
    if (!project) return <NotFound />;

    const CaseStudy = caseStudies[project.slug];
    const related = notesForProject(project.slug);
    const experiment = project.lab && getExperiment(project.lab);
    const see = (project.see || []).map(getProject).filter(Boolean);
    const index = projects.indexOf(project);
    const next = projects[(index + 1) % projects.length];

    return (
        <article>
            <header className="wrap project-head">
                <p className="meta">
                    <Link to="/work">Work</Link> / {kinds[project.kind]}
                </p>
                <div className="project-head-grid" style={{ marginTop: 18 }}>
                    <div>
                        <h1 className="page-title">{project.title}</h1>
                        <p className="lede" style={{ marginTop: 22 }}>
                            {project.lede}
                        </p>
                    </div>
                    <dl className="facts">
                        {project.role && (
                            <>
                                <dt>Role</dt>
                                <dd>{project.role}</dd>
                            </>
                        )}
                        {project.org && (
                            <>
                                <dt>With</dt>
                                <dd>{project.org}</dd>
                            </>
                        )}
                        <dt>When</dt>
                        <dd>{project.when}</dd>
                        {project.status && (
                            <>
                                <dt>Status</dt>
                                <dd>{project.status}</dd>
                            </>
                        )}
                        {project.award && (
                            <>
                                <dt>Award</dt>
                                <dd>{project.award}</dd>
                            </>
                        )}
                        {project.place && (
                            <>
                                <dt>Where</dt>
                                <dd>{project.place}</dd>
                            </>
                        )}
                        {project.stack?.length > 0 && (
                            <>
                                <dt>Stack</dt>
                                <dd>{project.stack.join(', ')}</dd>
                            </>
                        )}
                        {project.links.map((l) => (
                            <FactLink key={l.href} link={l} />
                        ))}
                    </dl>
                </div>
            </header>

            {project.art && (
                <div className="project-art">
                    <div className="wrap" style={{ paddingInline: 0, maxWidth: 'calc(var(--maxw) - 2 * var(--gutter))', viewTransitionName: `art-${project.slug}` }}>
                        <ProjectArt art={project.art} />
                    </div>
                </div>
            )}

            <div className="article" style={{ marginTop: project.art ? 0 : 48 }}>
                <dl className="wide outcomes" aria-label="Outcomes">
                    {project.outcomes.map((o) => (
                        <div key={o.label}>
                            <dt className="value">{o.value}</dt>
                            <dd className="meta" style={{ marginTop: 4 }}>
                                {o.label}
                            </dd>
                        </div>
                    ))}
                </dl>

                <div style={{ height: 'clamp(36px, 4vw, 56px)' }} />

                {CaseStudy ? (
                    <CaseStudy />
                ) : (
                    <div className="prose">
                        {project.body?.map((para) => (
                            <p key={para.slice(0, 24)}>{para}</p>
                        ))}
                        {project.question && (
                            <p className="meta" style={{ marginTop: '2em' }}>
                                The question I started from: {project.question}
                            </p>
                        )}
                    </div>
                )}

                {(related.length > 0 || experiment || see.length > 0) && (
                    <aside className="related" aria-label="Related">
                        {experiment && (
                            <Link to={`/lab/${experiment.slug}`} className="note-item">
                                <p className="meta">Lab</p>
                                <h3 style={{ marginTop: 4 }}>{experiment.title}</h3>
                                <p>{experiment.summary}</p>
                            </Link>
                        )}
                        {see.map((p) => (
                            <Link key={p.slug} to={`/work/${p.slug}`} className="note-item">
                                <p className="meta">{kinds[p.kind]}</p>
                                <h3 style={{ marginTop: 4 }}>{p.title}</h3>
                                <p>{p.summary}</p>
                            </Link>
                        ))}
                        {related.map((n) => (
                            <Link key={n.slug} to={`/notes/${n.slug}`} className="note-item">
                                <p className="meta">{n.reading ? 'Reading note' : 'Note'}{n.date ? ` · ${formatDate(n.updated || n.date)}` : ''}</p>
                                <h3 style={{ marginTop: 4 }}>{n.title}</h3>
                                <p>{n.summary}</p>
                            </Link>
                        ))}
                    </aside>
                )}

                <nav className="wide next-project" aria-label="Next project">
                    <Link to={`/work/${next.slug}`} className="arrow-link">
                        <span className="meta">Next</span>
                        <span className="label">{next.title}</span> <ArrowRight />
                    </Link>
                </nav>
            </div>
        </article>
    );
}

function FactLink({ link }) {
    return (
        <>
            <dt>Link</dt>
            <dd>
                <a href={link.href}>{link.label}</a>
            </dd>
        </>
    );
}
