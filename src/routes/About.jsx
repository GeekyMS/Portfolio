import { Link } from 'react-router-dom';
import { education, reading, site, toolIndex } from '../content/site';
import { getProject } from '../content/projects';
import { status, statusLabel } from '../content/status';
import { useHead } from '../lib/head';

export default function About() {
    useHead({
        title: 'About',
        path: '/about',
        description: 'Raza Alaqaband studies computer science at UMass Amherst and works on GPU programming, ML infrastructure and distributed systems. Based in Boston.',
    });
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">About</h1>
            </header>

            <div className="about">
                <div className="about-label kicker">Story</div>
                <div className="prose about-body">
                    <p>
                        I study computer science at UMass Amherst, in the Commonwealth Honors College, and I’ll graduate
                        in May 2028. I’m based in {site.location.replace(', MA', '')}.
                    </p>
                    <p>
                        I got into AI by making API calls. At some point I wanted to know how much of what was happening
                        behind those calls I could build myself.
                    </p>
                    <p>
                        That turned into a <Link to="/work/transformer">transformer with my own backward pass</Link>,
                        then a C++ tensor library and autograd underneath it. From there I wanted to know how those matrix
                        multiplies use a CPU, and then a GPU, which is how I ended up writing{' '}
                        <Link to="/work/kernels">CUDA kernels</Link> and now doing GPU research at the{' '}
                        <Link to="/work/arch-lab">ARCH Lab</Link>.
                    </p>
                    <p>
                        My internship at EOTSS pulled me in a different direction, toward what has to happen around a
                        model before it’s useful to anyone: <Link to="/work/commonwealth">queues, retries, tracing and
                        cost</Link>. At the <Link to="/work/ml4ed">ML4Ed Lab</Link> I work on checking whether what a
                        model wrote is actually supported by its sources.
                    </p>
                    <p className="pull">I build systems to find out what the abstraction is hiding.</p>
                    <p>
                        Before college, I led five instructors in a city-wide program teaching Python in Srinagar, to
                        more than 150 students. I taught a cohort of more than thirty myself, up to computer vision with
                        OpenCV.
                    </p>
                    <p>
                        Outside of engineering: Formula 1, lifting and exercise science, robotics, and experimenting with
                        my development environment. The current setup is on <Link to="/uses">/uses</Link>.
                    </p>
                </div>

                <div className="about-label kicker">Currently</div>
                <ul className="about-list">
                    <li>
                        <span className="status-tag">{statusLabel[status.next.state]}</span> {status.next.role},{' '}
                        {status.next.org}, {status.next.place} · {status.next.when}
                    </li>
                    {status.current.map((slug) => {
                        const p = getProject(slug);
                        return (
                            <li key={slug}>
                                {p.role}, <Link to={`/work/${slug}`}>{p.org}</Link>
                            </li>
                        );
                    })}
                    <li>
                        <Link to="/now">What I’m working on now</Link>
                    </li>
                </ul>

                <div className="about-label kicker">Education</div>
                <div className="about-list">
                    <p style={{ fontWeight: 600 }}>{education.school}</p>
                    <p>
                        {education.degree} · {education.college} · GPA {education.gpa} · expected {education.graduation}
                    </p>
                    <p className="meta" style={{ marginTop: 6 }}>
                        {education.honors.join(' · ')}
                    </p>
                    <p style={{ marginTop: 14, color: 'var(--muted)' }}>
                        Coursework: {education.coursework.join(', ')}.
                    </p>
                </div>

                <div className="about-label kicker">Tools</div>
                <div className="about-list">
                    <p style={{ color: 'var(--muted)', marginBottom: 10 }}>Each one next to where I used it.</p>
                    <dl className="tool-index">
                        {toolIndex.map((group) => (
                            <div key={group.area}>
                                <dt className="meta">{group.area}</dt>
                                {group.items.map((it) => {
                                    const p = getProject(it.work);
                                    return (
                                        <dd key={it.tools}>
                                            <span className="tool-names">{it.tools}</span>
                                            <span className="tool-where">
                                                {it.what}, <Link to={`/work/${p.slug}`}>{p.shortTitle || p.title}</Link>
                                            </span>
                                        </dd>
                                    );
                                })}
                            </div>
                        ))}
                    </dl>
                </div>

                <div className="about-label kicker">Reading</div>
                <ul className="about-list">
                    {reading.map((b) => (
                        <li key={b.title}>
                            {b.note ? <Link to={`/notes/${b.note}`}><em>{b.title}</em></Link> : <em>{b.title}</em>}
                            <span className="meta"> · {b.author}</span>
                        </li>
                    ))}
                </ul>

                <div className="about-label kicker">Contact</div>
                <ul className="about-list">
                    <li>
                        <a href={`mailto:${site.email}`}>{site.email}</a>
                    </li>
                    <li>
                        <a href={site.github}>github.com/{site.githubHandle}</a>
                    </li>
                    <li>
                        <a href={site.linkedin}>linkedin.com/in/razaalaqaband</a>
                    </li>
                    <li className="meta">{site.location}</li>
                </ul>
            </div>
        </div>
    );
}
