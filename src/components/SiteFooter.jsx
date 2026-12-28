import { Link } from 'react-router-dom';
import { site, resumeHref } from '../content/site';
import { pages } from '../lib/content';
import { usePalette, useShortcutLabel } from '../lib/palette';

export default function SiteFooter() {
    const { open } = usePalette();
    const shortcut = useShortcutLabel();
    const published = pages.filter((p) => !p.draft);

    return (
        <footer className="site-footer">
            <div className="wrap footer-grid">
                <div>
                    <p style={{ fontWeight: 600 }}>{site.name}</p>
                    <p className="meta" style={{ marginTop: 4 }}>
                        CS at UMass Amherst · <a href={`mailto:${site.email}`}>{site.email}</a>
                    </p>
                </div>
                <nav aria-label="Secondary" className="footer-links meta">
                    <a href={site.github}>GitHub</a>
                    <a href={site.linkedin}>LinkedIn</a>
                    {site.resumePdf ? <a href={resumeHref}>Résumé (PDF)</a> : <Link to={resumeHref}>Résumé</Link>}
                    <Link to="/benchmarks">Benchmarks</Link>
                    <Link to="/outside">Outside of work</Link>
                    {published.map((p) => (
                        <Link key={p.slug} to={`/${p.slug}`}>
                            {p.title}
                        </Link>
                    ))}
                    <button type="button" onClick={open} className="meta" style={{ background: 'none', border: 0, padding: 0 }}>
                        Search <kbd>{shortcut}</kbd>
                    </button>
                </nav>
            </div>
        </footer>
    );
}
