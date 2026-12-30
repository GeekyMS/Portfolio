import { Suspense, use } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import 'katex/dist/katex.min.css';
import { getNote, loadNoteBody, formatDate } from '../lib/content';
import { getProject } from '../content/projects';
import { useHead } from '../lib/head';
import { NoteMeta } from './Notes';
import NotFound from './NotFound';

// Internal links inside rendered Markdown go through the router instead of reloading the page.
function useRoutedLinks() {
    const navigate = useNavigate();
    return (e) => {
        const a = e.target.closest('a');
        if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const href = a.getAttribute('href');
        if (!href || !href.startsWith('/') || a.target) return;
        e.preventDefault();
        navigate(href);
    };
}

export function Body({ load }) {
    const { html } = use(load);
    const onClick = useRoutedLinks();
    return <div className="prose" onClick={onClick} dangerouslySetInnerHTML={{ __html: html }} />;
}

export default function Note() {
    const { slug } = useParams();
    const note = getNote(slug);
    useHead({ title: note?.title, description: note?.summary, path: `/notes/${slug}` });
    if (!note) return <NotFound />;
    const project = note.project && getProject(note.project);

    return (
        <article>
            <header className="wrap page-head" style={{ maxWidth: 'calc(var(--measure) + 2 * var(--gutter) + 0px)', marginInline: 'auto' }}>
                <p className="meta">
                    <Link to="/notes">Notes</Link>
                </p>
                <div style={{ marginTop: 18 }}>
                    <NoteMeta note={note} />
                </div>
                <h1 className="page-title" style={{ marginTop: 10, fontSize: 'clamp(2.1rem, 1.5rem + 2.2vw, 3.2rem)' }}>
                    {note.title}
                </h1>
                {note.reading && (
                    <p className="meta" style={{ marginTop: 14 }}>
                        Reading <em>{note.reading.title}</em>
                        {note.reading.author ? ` by ${note.reading.author}` : ''}
                    </p>
                )}
            </header>
            <div className="article">
                <Suspense fallback={<div className="prose"><p className="meta">Loading…</p></div>}>
                    <Body load={loadNoteBody(note)} />
                </Suspense>
                {note.updates.length > 0 && (
                    <p className="meta" style={{ marginTop: 40 }}>
                        {note.updates.length === 1 ? 'One update' : `${note.updates.length} updates`}, latest {formatDate(note.updates.at(-1).date)}.
                    </p>
                )}
                {project && (
                    <aside className="note-project">
                        <p className="meta">This note is part of</p>
                        <Link to={`/work/${project.slug}`} className="arrow-link" style={{ marginTop: 6, fontSize: '1.125rem' }}>
                            <span className="label">{project.title}</span> <span className="arrow" aria-hidden="true">→</span>
                        </Link>
                    </aside>
                )}
            </div>
        </article>
    );
}
