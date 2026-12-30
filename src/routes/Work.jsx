import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import ProjectArt from '../components/art/ProjectArt';
import { projects, kinds, sourceLink } from '../content/projects';
import { status, statusLabel } from '../content/status';
import { useHead } from '../lib/head';

const FILTERS = [
    { id: 'all', label: 'All' },
    { id: 'experience', label: 'Experience' },
    { id: 'research', label: 'Research' },
    { id: 'project', label: 'Projects' },
    { id: 'teaching', label: 'Teaching' },
];

export default function Work() {
    useHead({
        title: 'Work',
        path: '/work',
        description: 'Experience, research and projects by Raza Alaqaband: MiniOS, a transformer from scratch, EOTSS, ARCH Lab, ML4Ed, Project Scribe, CUDA kernels and more, with dates and measured outcomes.',
    });
    const [params, setParams] = useSearchParams();
    // Starts at "all" to match the prerendered page, then follows ?type= from the URL.
    const [filter, setFilter] = useState('all');
    useEffect(() => {
        const t = params.get('type');
        setFilter(FILTERS.some((f) => f.id === t) ? t : 'all');
    }, [params]);

    const choose = (id) => {
        setFilter(id);
        setParams(id === 'all' ? {} : { type: id }, { replace: true, preventScrollReset: true });
    };
    const shown = projects.filter((p) => filter === 'all' || p.kind === filter);
    const next = status.next;
    const showNext = filter === 'all' || filter === 'experience';

    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Work</h1>
                <p className="lede">
                    Internships, research and projects in one list, newest first. Each one has its own page with the
                    longer story, and most link to their source.
                </p>
            </header>

            <div className="filters" role="group" aria-label="Filter by kind">
                {FILTERS.map((f) => (
                    <button key={f.id} type="button" className="chip" aria-pressed={filter === f.id} onClick={() => choose(f.id)}>
                        {f.label}
                    </button>
                ))}
            </div>

            <ul className="archive">
                {showNext && (
                    <li>
                        <div className="archive-row archive-next">
                            <p className="meta">
                                {next.when}
                                <span style={{ display: 'block' }}>
                                    Experience · <span className="status-tag">{statusLabel[next.state]}</span>
                                </span>
                            </p>
                            <div>
                                <h2>{next.org}</h2>
                                <p className="meta" style={{ marginTop: 4 }}>
                                    {next.role} · {next.place}
                                </p>
                            </div>
                            <p className="archive-outcome meta">Hasn’t started yet, so nothing to report.</p>
                        </div>
                    </li>
                )}
                {shown.map((p) => {
                    const src = sourceLink(p);
                    return (
                        <li key={p.slug}>
                            <div className="archive-row is-linked">
                                <p className="meta">
                                    {p.when}
                                    <span style={{ display: 'block' }}>{kinds[p.kind]}</span>
                                    {p.art && (
                                        <span className="archive-glyph" aria-hidden="true">
                                            <ProjectArt art={p.art} variant="glyph" />
                                        </span>
                                    )}
                                </p>
                                <div>
                                    <h2>
                                        <Link to={`/work/${p.slug}`} className="stretched">
                                            <span className="label">{p.title}</span>
                                        </Link>
                                    </h2>
                                    {(p.role || p.org) && (
                                        <p className="meta" style={{ marginTop: 4 }}>
                                            {[p.role, p.org].filter(Boolean).join(' · ')}
                                        </p>
                                    )}
                                    {p.award && (
                                        <p className="archive-award meta">
                                            <span className="status-tag">Award</span> {p.award}
                                        </p>
                                    )}
                                    <p className="archive-about">{p.about || p.summary}</p>
                                    <p className="archive-foot meta">
                                        <span>{p.stack.join(' · ')}</span>
                                        {src && (
                                            <a href={src.href} className="archive-src">
                                                Source
                                            </a>
                                        )}
                                    </p>
                                </div>
                                <ul className="archive-outcome">
                                    {p.outcomes.slice(0, 2).map((o) => (
                                        <li key={o.label}>
                                            <b>{o.value}</b> {o.label}
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
