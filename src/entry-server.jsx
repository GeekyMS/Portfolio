import ReactDOMStatic from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import App from './App';
import { PAGE_SLUGS } from './content/site';
import { HeadContext } from './lib/head';
import { projects, redirects } from './content/projects';
import { experiments } from './content/lab';
import { notes, pages } from './lib/content';

export { redirects };

export function routes() {
    return [
        '/',
        '/work',
        ...projects.map((p) => `/work/${p.slug}`),
        '/lab',
        ...experiments.map((e) => `/lab/${e.slug}`),
        '/notes',
        ...notes.filter((n) => !n.draft).map((n) => `/notes/${n.slug}`),
        '/about',
        '/outside',
        '/resume',
        '/benchmarks',
        ...pages.filter((p) => !p.draft && PAGE_SLUGS.includes(p.slug)).map((p) => `/${p.slug}`),
    ];
}

export async function render(url) {
    const head = {};
    const { prelude } = await ReactDOMStatic.prerenderToNodeStream(
        <HeadContext.Provider value={head}>
            <StaticRouter location={url}>
                <App />
            </StaticRouter>
        </HeadContext.Provider>,
    );
    let html = '';
    for await (const chunk of prelude) html += chunk;
    return { html, head };
}
