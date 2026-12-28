import { Suspense } from 'react';
import { useLocation } from 'react-router-dom';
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
                <Suspense fallback={null}>
                    <Body load={loadPageBody(page)} />
                </Suspense>
            </div>
        </article>
    );
}
