import { lazy, Suspense, useEffect, useRef } from 'react';
import { Navigate, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import SiteHeader from './components/SiteHeader';
import SiteFooter from './components/SiteFooter';
import { PaletteProvider } from './components/CommandPalette';
import { redirects } from './content/projects';
import { PAGE_SLUGS } from './content/site';
import Home from './routes/Home';

// Home ships with the main bundle; every other page loads its own chunk.
const Work = lazy(() => import('./routes/Work'));
const Project = lazy(() => import('./routes/Project'));
const Lab = lazy(() => import('./routes/Lab'));
const LabExperiment = lazy(() => import('./routes/LabExperiment'));
const Notes = lazy(() => import('./routes/Notes'));
const Note = lazy(() => import('./routes/Note'));
const About = lazy(() => import('./routes/About'));
const Outside = lazy(() => import('./routes/Outside'));
const Resume = lazy(() => import('./routes/Resume'));
const Benchmarks = lazy(() => import('./routes/Benchmarks'));
const Page = lazy(() => import('./routes/Page'));
const NotFound = lazy(() => import('./routes/NotFound'));

// New page: start at the top and move focus to <main> so screen readers land on
// the content. Back/forward leaves scroll restoration to the browser.
function RouteEffects() {
    const { pathname, hash } = useLocation();
    const type = useNavigationType();
    const first = useRef(true);
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        if (hash) document.getElementById(decodeURIComponent(hash.slice(1)))?.scrollIntoView();
        else if (type !== 'POP') window.scrollTo(0, 0);
        document.getElementById('main')?.focus({ preventScroll: true });
    }, [pathname, hash, type]);
    return null;
}

export default function App() {
    return (
        <PaletteProvider>
            <a href="#main" className="skip-link">
                Skip to content
            </a>
            <SiteHeader />
            <main id="main" tabIndex={-1}>
                <RouteEffects />
                <Suspense fallback={<div style={{ minHeight: '70vh' }} />}>
                    <Routes>
                        <Route path="/" element={<Home />} />
                        <Route path="/work" element={<Work />} />
                        <Route path="/work/:slug" element={<Project />} />
                        <Route path="/lab" element={<Lab />} />
                        <Route path="/lab/:slug" element={<LabExperiment />} />
                        <Route path="/notes" element={<Notes />} />
                        <Route path="/notes/:slug" element={<Note />} />
                        <Route path="/about" element={<About />} />
                        <Route path="/outside" element={<Outside />} />
                        <Route path="/resume" element={<Resume />} />
                        <Route path="/benchmarks" element={<Benchmarks />} />
                        {PAGE_SLUGS.map((s) => (
                            <Route key={s} path={`/${s}`} element={<Page />} />
                        ))}
                        {Object.entries(redirects).map(([from, to]) => (
                            <Route key={from} path={from} element={<Navigate to={to} replace />} />
                        ))}
                        <Route path="*" element={<NotFound />} />
                    </Routes>
                </Suspense>
            </main>
            <SiteFooter />
        </PaletteProvider>
    );
}
