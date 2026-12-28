import { Link } from 'react-router-dom';
import { notes, formatDate } from '../lib/content';
import { getProject } from '../content/projects';
import { useHead } from '../lib/head';

export function NoteMeta({ note }) {
    const parts = [];
    if (note.draft) parts.push(<span key="d" className="draft-badge">Draft</span>);
    if (note.reading) parts.push(<span key="r">Reading</span>);
    if (note.date) parts.push(<time key="t" dateTime={note.date}>{formatDate(note.date)}</time>);
    if (note.updated) parts.push(<span key="u">updated <time dateTime={note.updated}>{formatDate(note.updated)}</time></span>);
    if (note.stage) parts.push(<span key="s" className="stage" data-stage={note.stage}>{note.stage}</span>);
    return (
        <p className="meta" style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 12px', alignItems: 'center' }}>
            {parts}
        </p>
    );
}

export default function Notes() {
    useHead({
        title: 'Notes',
        path: '/notes',
        description: 'Short notes from projects in progress: observations, measurements and questions I haven’t answered yet.',
    });
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Notes</h1>
                <p className="lede">
                    Things I noticed while working on something, written before I’ve finished thinking about them.
                    Some get dated updates later; some turn into a project page.
                </p>
            </header>
            <div className="notes-index">
                {notes.map((n) => {
                    const project = n.project && getProject(n.project);
                    return (
                        <Link key={n.slug} to={`/notes/${n.slug}`} className="note-item">
                            <NoteMeta note={n} />
                            <h2 style={{ marginTop: 6, fontSize: '1.375rem', fontWeight: 600, letterSpacing: '-0.02em' }}>{n.title}</h2>
                            <p>{n.summary}</p>
                            {project && <p className="meta" style={{ marginTop: 8 }}>Part of {project.title}</p>}
                        </Link>
                    );
                })}
            </div>
        </div>
    );
}
