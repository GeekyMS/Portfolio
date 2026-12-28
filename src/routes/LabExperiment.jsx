import { Suspense } from 'react';
import { Link, useParams } from 'react-router-dom';
import { getExperiment } from '../content/lab';
import { getProject } from '../content/projects';
import { labPages } from '../lab/registry';
import { useHead } from '../lib/head';
import NotFound from './NotFound';

export default function LabExperiment() {
    const { slug } = useParams();
    const e = getExperiment(slug);
    useHead({ title: e?.title, description: e?.summary, path: `/lab/${slug}` });
    if (!e || !labPages[e.slug]) return <NotFound />;
    const project = getProject(e.project);
    const Body = labPages[e.slug];

    return (
        <article>
            <header className="wrap page-head">
                <p className="meta">
                    <Link to="/lab">Lab</Link> / {e.kind}
                </p>
                <h1 className="page-title" style={{ marginTop: 18 }}>
                    {e.title}
                </h1>
                <p className="lede">{e.question}</p>
                <p style={{ marginTop: 14, maxWidth: '40em', color: 'var(--muted)' }}>{e.summary}</p>
                {project && (
                    <p className="meta" style={{ marginTop: 14 }}>
                        From <Link to={`/work/${project.slug}`}>{project.title}</Link>
                    </p>
                )}
            </header>
            <div className="article">
                <Suspense fallback={<div className="figure-placeholder wide" />}>
                    <Body />
                </Suspense>
            </div>
        </article>
    );
}
