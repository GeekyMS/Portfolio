import { Suspense } from 'react';
import { Link, useLocation } from 'react-router-dom';
import DeskArt from '../components/art/DeskArt';
import { getProject } from '../content/projects';
import { status, statusLabel } from '../content/status';
import { getPage, formatDate, loadPageBody } from '../lib/content';
import { useHead } from '../lib/head';
import { Body } from './Note';
import NotFound from './NotFound';

// /now, /uses, /papers, /changelog: Markdown files in content/pages/.
export default function Page() {
    const slug = useLocation().pathname.replace(/^\/|\/$/g, '');
    const page = getPage(slug);
    useHead({ title: page?.title, description: page?.summary, path: `/${slug}` });
    if (!page) return <NotFound />;
    return (
        <article>
            <header className="wrap page-head" style={{ maxWidth: 'calc(var(--measure) + 2 * var(--gutter))', marginInline: 'auto' }}>
                <p className="meta" style={{ display: 'flex', gap: 12 }}>
                    {page.draft && <span className="draft-badge">Draft</span>}
                    {page.updated || page.date ? <span>Updated {formatDate(page.updated || page.date)}</span> : null}
                </p>
                <h1 className="page-title" style={{ marginTop: 10 }}>
                    {page.title}
                </h1>
                {page.summary && <p className="lede">{page.summary}</p>}
            </header>
            <div className="article">
                {slug === 'now' && <NowStatus />}
                {slug === 'uses' && <DeskArt />}
                <Suspense fallback={null}>
                    <Body load={loadPageBody(page)} />
                </Suspense>
            </div>
        </article>
    );
}

// /now's status comes from src/content/status.js, the same place Home, Work and About read it.
function NowStatus() {
    const n = status.next;
    return (
        <div className="now-status">
            <p className="meta">
                <span className="status-tag">{statusLabel[n.state]}</span> {n.when} · {n.place}
            </p>
            <p className="now-status-line">{n.line}</p>
            <ul className="meta">
                {status.current.map((slug) => {
                    const p = getProject(slug);
                    return (
                        <li key={slug}>
                            {p.role}, <Link to={`/work/${slug}`}>{p.org}</Link> · {p.when}
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
