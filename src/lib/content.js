import { projects } from '../content/projects';
import { experiments } from '../content/lab';

// Metadata for every note is small and loads eagerly; bodies load per page.
const noteMeta = import.meta.glob('/content/notes/*.md', { query: '?meta', import: 'default', eager: true });
const noteBodies = import.meta.glob('/content/notes/*.md', { query: '?body', import: 'default' });
const pageMeta = import.meta.glob('/content/pages/*.md', { query: '?meta', import: 'default', eager: true });
const pageBodies = import.meta.glob('/content/pages/*.md', { query: '?body', import: 'default' });

const collect = (modules) =>
    Object.entries(modules)
        .filter(([, meta]) => meta)
        .map(([file, meta]) => ({ ...meta, file }));

const sortKey = (n) => n.updated || n.date || '';
export const notes = collect(noteMeta).sort((a, b) => sortKey(b).localeCompare(sortKey(a)));
export const pages = collect(pageMeta);

export const getNote = (slug) => notes.find((n) => n.slug === slug);
export const getPage = (slug) => pages.find((p) => p.slug === slug);
export const notesForProject = (slug) => notes.filter((n) => n.project === slug && !n.draft);

/* ---------- [[wikilinks]] ---------- */

const norm = (s) => String(s).trim().toLowerCase().replace(/\.md$/, '').replace(/[\s_]+/g, '-');
const targets = new Map();
const addTarget = (keys, href) => keys.filter(Boolean).forEach((k) => targets.set(norm(k), href));

projects.forEach((p) => addTarget([p.slug, p.title, p.shortTitle], `/work/${p.slug}`));
experiments.forEach((e) => addTarget([e.slug, e.title], `/lab/${e.slug}`));
pages.forEach((p) => addTarget([p.slug, p.title], `/${p.slug}`));
addTarget(['benchmarks'], '/benchmarks');
notes.forEach((n) => addTarget([n.slug, n.title], `/notes/${n.slug}`));

export const resolveWikilink = (target) => targets.get(norm(target)) || null;

const resolveLinks = (html) =>
    html.replace(/<a href="wikilink:([^"#]*)(#[^"]*)?" class="wikilink">([\s\S]*?)<\/a>/g, (_, target, hash = '', text) => {
        const href = resolveWikilink(decodeURIComponent(target));
        return href
            ? `<a href="${href}${hash}" class="wikilink">${text}</a>`
            : `<span class="wikilink-missing" title="Not published yet">${text}</span>`;
    });

/* ---------- bodies, cached so React's use() sees a stable promise ---------- */

const cache = new Map();
const load = (loaders, file) => {
    if (!cache.has(file)) {
        cache.set(
            file,
            loaders[file]().then((body) => ({ ...body, html: resolveLinks(body?.html || '') })),
        );
    }
    return cache.get(file);
};

export const loadNoteBody = (note) => load(noteBodies, note.file);
export const loadPageBody = (page) => load(pageBodies, page.file);

/* ---------- dates ---------- */

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const formatDate = (iso) => {
    if (!iso) return '';
    const [y, m, d] = iso.split('-').map(Number);
    return `${d} ${MONTHS[m - 1]} ${y}`;
};
