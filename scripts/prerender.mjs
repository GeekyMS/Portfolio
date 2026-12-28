// Renders every route to static HTML after `vite build`, so each page is
// crawlable and readable before any JavaScript runs. Also writes 404.html,
// redirect stubs for old URLs, sitemap.xml and robots.txt.
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dist = path.join(root, 'dist');
const serverDir = path.join(root, 'dist-server');
const SITE = 'https://razaalaqaband.com';

const esc = (s = '') => String(s).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

const template = await fs.readFile(path.join(dist, 'index.html'), 'utf8');
const { render, routes, redirects } = await import(pathToFileURL(path.join(serverDir, 'entry-server.js')).href);

// Preload the two variable fonts so text doesn't shift when they arrive.
const assets = await fs.readdir(path.join(dist, 'assets'));
const fontPreloads = assets
    .filter((f) => /^(geist|jetbrains-mono)-latin-wght-normal-.*\.woff2$/.test(f))
    .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
    .join('\n    ');

function page(url, { html, head }, { notFound = false } = {}) {
    const canonical = SITE + (url === '/' ? '/' : url);
    let out = template
        .replace(/<title>[\s\S]*?<\/title>/, `<title>${esc(head.title)}</title>`)
        .replace(/(<meta name="description" content=")[^"]*"/, `$1${esc(head.description)}"`)
        .replace(/(<meta property="og:title" content=")[^"]*"/, `$1${esc(head.title)}"`)
        .replace(/(<meta property="og:description" content=")[^"]*"/, `$1${esc(head.description)}"`)
        .replace(/(<link rel="canonical" href=")[^"]*"/, `$1${canonical}"`)
        .replace('<!--app-head-->', [fontPreloads, notFound || head.noindex ? '<meta name="robots" content="noindex" />' : '', `<meta property="og:url" content="${canonical}" />`].filter(Boolean).join('\n    '))
        .replace('<div id="root"><!--app-html--></div>', `<div id="root" data-route="${notFound ? '' : esc(url)}">${html}</div>`);
    if (notFound) out = out.replace(/\s*<link rel="canonical"[^>]*>/, '');
    return out;
}

async function write(url, contents) {
    const file = url === '/' ? path.join(dist, 'index.html') : path.join(dist, url.slice(1), 'index.html');
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, contents);
}

const list = routes();
for (const url of list) {
    const result = await render(url);
    await write(url, page(url, result));
}

const missing = await render('/__not-found__');
await fs.writeFile(path.join(dist, '404.html'), page('/404', missing, { notFound: true }));

// Static fallbacks for moved URLs. vercel.json issues real 301s in production.
for (const [from, to] of Object.entries(redirects)) {
    await write(
        from,
        `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Moved</title><link rel="icon" type="image/svg+xml" href="/logo.svg"><link rel="canonical" href="${SITE}${to}"><meta http-equiv="refresh" content="0; url=${to}"><meta name="robots" content="noindex"></head><body><p>This page moved to <a href="${to}">${to}</a>.</p></body></html>`,
    );
}

await fs.writeFile(
    path.join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${list.map((u) => `  <url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`,
);
await fs.writeFile(path.join(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`);
await fs.rm(serverDir, { recursive: true, force: true });

console.log(`Prerendered ${list.length} pages, 404.html and ${Object.keys(redirects).length} redirects.`);
