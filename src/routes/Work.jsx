import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { projects, kinds } from '../content/projects';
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
        description: 'Experience, research and projects by Raza Alaqaband, with role, dates and outcomes for each.',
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

    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Work</h1>
                <p className="lede">
                    Internship, research and projects in one list, newest first. Each one has its own page with the
                    details.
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
                {shown.map((p) => (
                    <li key={p.slug}>
                        <Link to={`/work/${p.slug}`} className="archive-row">
                            <p className="meta">
                                {p.when}
                                <span style={{ display: 'block' }}>{kinds[p.kind]}</span>
                            </p>
                            <div>
                                <h2>
                                    <span className="label">{p.title}</span>
                                </h2>
                                <p className="meta" style={{ marginTop: 4 }}>
                                    {[p.role, p.org].filter(Boolean).join(' · ')}
                                </p>
                                <p style={{ marginTop: 8, maxWidth: '40em' }}>{p.summary}</p>
                            </div>
                            <ul className="archive-outcome">
                                {p.outcomes.slice(0, 2).map((o) => (
                                    <li key={o.label}>
                                        <b>{o.value}</b> {o.label}
                                    </li>
                                ))}
                            </ul>
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
}
