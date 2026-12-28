import { Link } from 'react-router-dom';
import { education, reading, site } from '../content/site';
import { useHead } from '../lib/head';

export default function About() {
    useHead({ title: 'About', path: '/about', description: 'Raza Alaqaband studies computer science at UMass Amherst and works on GPU kernels, ML systems and AI infrastructure.' });
    return (
        <div className="wrap">
            <header className="page-head">
                <h1 className="page-title">About</h1>
            </header>

            <div className="about">
                <div className="about-label kicker">Story</div>
                <div className="prose about-body">
                    <p>
                        I study computer science at UMass Amherst, in the Commonwealth Honors College. I’ll graduate in
                        May 2028.
                    </p>
                    <p>
                        I got into AI by calling an API. In <Link to="/work/sentinel">Project Sentinel</Link>, in the
                        summer of 2025, that call was the last step: an XGBoost model flagged an intrusion in network
                        traffic, and a language model wrote it up so a person could read it.
                    </p>
                    <p>
                        Since then I’ve mostly been going down a layer at a time. At the ML4Ed Lab I work on a{' '}
                        <Link to="/work/ml4ed">pipeline that has to decide whether to believe a model</Link>. At EOTSS I
                        spent a summer on <Link to="/work/commonwealth">what happens around a model in production</Link>:
                        queues, retries, cost. On my own I wrote a{' '}
                        <Link to="/work/transformer">transformer without autograd</Link>, then the C++ tensor library
                        under it, then started writing <Link to="/work/kernels">CUDA kernels</Link>.
                    </p>
                    <p className="pull">I build systems to find out what the abstraction is hiding.</p>
                    <p>
                        Before college, I led five instructors in a city-wide program teaching Python in Srinagar, to
                        more than 150 students. I taught a cohort of more than thirty myself, up to computer vision with
                        OpenCV.
                    </p>
                    {/* Room to say more about these. */}
                    <p>Outside of all this: F1, lifting and robotics.</p>
                </div>

                <div className="about-label kicker">Currently</div>
                <ul className="about-list">
                    <li>Undergraduate researcher, ML4Ed Lab, UMass Amherst</li>
                    <li>Learning to write performant, hardware-aware code</li>
                </ul>

                <div className="about-label kicker">Education</div>
                <div className="about-list">
                    <p style={{ fontWeight: 600 }}>{education.school}</p>
                    <p>
                        {education.degree} · {education.college} · GPA {education.gpa} · {education.graduation}
                    </p>
                    <p className="meta" style={{ marginTop: 6 }}>
                        {education.honors.join(' · ')}
                    </p>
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
                </ul>
            </div>
        </div>
    );
}
