import { Link } from 'react-router-dom';
import { experiments } from '../content/lab';
import { getProject } from '../content/projects';
import { StridePreview } from '../components/diagrams/StrideExperiment';
import { useHead } from '../lib/head';

export default function Lab() {
    useHead({ title: 'Lab', path: '/lab', description: 'Small working experiments from my projects that you can change and inspect.' });
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">Lab</h1>
                <p className="lede">
                    Small experiments pulled out of bigger projects, so I can poke at one idea without the rest of the
                    code around it. Each one says whether its numbers are calculated or measured.
                </p>
            </header>
            <ul className="lab-index">
                {experiments.map((e) => {
                    const project = getProject(e.project);
                    return (
                        <li key={e.slug}>
                            <Link to={`/lab/${e.slug}`} className="lab-card lab-card-wide">
                                <div className="lab-card-art" aria-hidden="true">
                                    <div style={{ padding: '22px 26px 10px' }}>
                                        <StridePreview />
                                    </div>
                                </div>
                                <div className="lab-card-body">
                                    <p className="meta">{e.kind}</p>
                                    <h2 className="lab-title" style={{ fontSize: '1.5rem', marginTop: 6 }}>
                                        {e.title}
                                    </h2>
                                    <p style={{ marginTop: 10, maxWidth: '34em' }}>{e.summary}</p>
                                    {project && <p className="meta" style={{ marginTop: 14 }}>From {project.title}</p>}
                                </div>
                            </Link>
                        </li>
                    );
                })}
            </ul>
        </div>
    );
}
