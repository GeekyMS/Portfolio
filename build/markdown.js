// Turns the Markdown files in /content into JavaScript modules at build time, so
// the browser never ships a Markdown parser, a highlighter or KaTeX's JS.
//
//   import meta from '/content/notes/x.md?meta'   -> frontmatter + derived fields
//   import body from '/content/notes/x.md?body'   -> { html }
//
// A file is part of the production site only if its frontmatter says
// `publish: true`. Everything else is a draft: visible in `npm run dev`, absent
// from `npm run build`. See content/README.md for the authoring guide.

import path from 'node:path';
import fs from 'node:fs/promises';
import matter from 'gray-matter';
import MarkdownIt from 'markdown-it';
import katex from 'katex';
import { createHighlighter } from 'shiki';

const LANGS = ['c', 'cpp', 'python', 'javascript', 'jsx', 'typescript', 'bash', 'sql', 'json', 'yaml', 'markdown', 'diff'];
const LANG_ALIASES = { cu: 'cpp', cuda: 'cpp', py: 'python', js: 'javascript', ts: 'typescript', sh: 'bash', shell: 'bash', md: 'markdown', yml: 'yaml' };
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif|svg)$/i;
const MEDIA_BASE = '/notes/media/';

// "## Update 2027-01-15" or "## Update · 2027-01-15 — got the tiled version working"
const UPDATE_HEADING = /^##[ \t]+Update\b[^\n\d]*(\d{4}-\d{2}-\d{2})[ \t]*(?:[—–:·-][ \t]*)?(.*)$/gm;

let highlighterPromise;
const getHighlighter = () =>
    (highlighterPromise ??= createHighlighter({ themes: ['vitesse-light', 'vitesse-dark'], langs: LANGS }));

const escapeHtml = (s) =>
    String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const slugify = (s) =>
    String(s)
        .toLowerCase()
        .normalize('NFKD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');

const toDate = (v) => {
    if (!v) return null;
    if (v instanceof Date) return v.toISOString().slice(0, 10);
    const m = String(v).match(/\d{4}-\d{2}-\d{2}/);
    return m ? m[0] : null;
};

/* ---------- markdown-it extensions ---------- */

// [[target]], [[target|label]], [[target#heading|label]] and ![[file.png]]
function wikilinks(md) {
    md.inline.ruler.before('link', 'wikilink', (state, silent) => {
        const { src } = state;
        let pos = state.pos;
        const embed = src.charCodeAt(pos) === 0x21 && src.startsWith('[[', pos + 1);
        if (embed) pos += 1;
        if (!src.startsWith('[[', pos)) return false;
        const end = src.indexOf(']]', pos + 2);
        if (end < 0) return false;
        const inner = src.slice(pos + 2, end);
        if (!inner || inner.includes('\n')) return false;

        if (!silent) {
            const [targetPart, label] = inner.split('|').map((s) => s.trim());
            const [target, heading] = targetPart.split('#').map((s) => s.trim());
            if (embed && IMAGE_EXT.test(target)) {
                const token = state.push('html_inline', '', 0);
                const src = MEDIA_BASE + encodeURIComponent(path.basename(target));
                token.content = `<img src="${src}" alt="${escapeHtml(label || '')}" loading="lazy" decoding="async">`;
            } else {
                const open = state.push('link_open', 'a', 1);
                open.attrSet('href', `wikilink:${target}${heading ? `#${slugify(heading)}` : ''}`);
                open.attrSet('class', 'wikilink');
                const text = state.push('text', '', 0);
                text.content = label || (heading ? `${target} › ${heading}` : target);
                state.push('link_close', 'a', -1);
            }
        }
        state.pos = end + 2;
        return true;
    });
}

// $inline$ and $$display$$ math, rendered to HTML once, at build time.
function math(md) {
    const render = (tex, displayMode) => {
        try {
            return katex.renderToString(tex, { displayMode, throwOnError: false, output: 'html' });
        } catch {
            return `<code>${escapeHtml(tex)}</code>`;
        }
    };

    md.inline.ruler.after('escape', 'math_inline', (state, silent) => {
        const { src, pos } = state;
        if (src[pos] !== '$' || src[pos + 1] === '$') return false;
        if (/\s/.test(src[pos + 1] || ' ')) return false;
        let end = pos + 1;
        while ((end = src.indexOf('$', end)) !== -1) {
            if (src[end - 1] !== '\\' && !/\s/.test(src[end - 1])) break;
            end += 1;
        }
        if (end === -1 || /\d/.test(src[end + 1] || '')) return false;
        if (!silent) {
            const token = state.push('html_inline', '', 0);
            token.content = render(src.slice(pos + 1, end), false);
        }
        state.pos = end + 1;
        return true;
    });

    md.block.ruler.after('blockquote', 'math_block', (state, startLine, endLine, silent) => {
        const start = state.bMarks[startLine] + state.tShift[startLine];
        const first = state.src.slice(start, state.eMarks[startLine]).trim();
        if (!first.startsWith('$$')) return false;
        if (silent) return true;

        let content = first.slice(2);
        let line = startLine;
        let closed = content.trim().endsWith('$$') && content.trim().length > 0;
        if (closed) content = content.trim().slice(0, -2);
        while (!closed && ++line < endLine) {
            const text = state.src.slice(state.bMarks[line] + state.tShift[line], state.eMarks[line]);
            if (text.trim().endsWith('$$')) {
                content += '\n' + text.trim().slice(0, -2);
                closed = true;
            } else {
                content += '\n' + text;
            }
        }
        state.line = line + 1;
        const token = state.push('html_block', '', 0);
        token.content = `<div class="math-display">${render(content.trim(), true)}</div>\n`;
        return true;
    });
}

// Obsidian callouts: "> [!note] Optional title" on the first line of a quote.
function callouts(md) {
    md.core.ruler.push('callouts', (state) => {
        const tokens = state.tokens;
        for (let i = 0; i < tokens.length; i++) {
            if (tokens[i].type !== 'blockquote_open') continue;
            const inline = tokens[i + 2];
            if (!inline || inline.type !== 'inline') continue;
            const m = inline.content.match(/^\[!(\w+)\][+-]?[ \t]*([^\n]*)/);
            if (!m) continue;
            const type = m[1].toLowerCase();
            tokens[i].attrJoin('class', `callout callout-${type}`);

            const children = inline.children;
            const brk = children.findIndex((c) => c.type === 'softbreak' || c.type === 'hardbreak');
            const titleChildren = brk === -1 ? children : children.slice(0, brk);
            const rest = brk === -1 ? [] : children.slice(brk + 1);
            if (titleChildren[0]?.type === 'text') {
                titleChildren[0].content = titleChildren[0].content.replace(/^\[!\w+\][+-]?[ \t]*/, '');
            }
            const hasTitle = titleChildren.some((c) => c.content && c.content.trim());
            if (!hasTitle) {
                const t = new state.Token('text', '', 0);
                t.content = type[0].toUpperCase() + type.slice(1);
                titleChildren.splice(0, titleChildren.length, t);
            }
            inline.children = titleChildren;
            tokens[i + 1].attrSet('class', 'callout-title');

            if (rest.length) {
                const close = new state.Token('paragraph_close', 'p', -1);
                const open = new state.Token('paragraph_open', 'p', 1);
                const restInline = new state.Token('inline', '', 0);
                restInline.children = rest;
                restInline.content = '';
                tokens.splice(i + 3, 0, close, open, restInline);
            }
        }
    });
}

// An image alone in its paragraph becomes a <figure>; its title becomes the caption.
function figures(md) {
    md.core.ruler.push('figures', (state) => {
        const t = state.tokens;
        for (let i = 1; i < t.length - 1; i++) {
            if (t[i].type !== 'inline' || t[i - 1].type !== 'paragraph_open') continue;
            const kids = t[i].children.filter((c) => !(c.type === 'text' && !c.content.trim()));
            const isImage = kids.length === 1 && (kids[0].type === 'image' || (kids[0].type === 'html_inline' && kids[0].content.startsWith('<img')));
            if (!isImage) continue;
            t[i - 1].hidden = true;
            t[i + 1].hidden = true;
            t[i].meta = { figure: true };
        }
    });
    const image = md.renderer.rules.image;
    md.renderer.rules.image = (tokens, idx, options, env, self) => {
        const token = tokens[idx];
        token.attrSet('loading', 'lazy');
        token.attrSet('decoding', 'async');
        // Relative paths (Obsidian's default) resolve to public/notes/media/.
        const src = token.attrGet('src') || '';
        if (!/^([a-z]+:|\/)/i.test(src)) token.attrSet('src', MEDIA_BASE + src.replace(/^\.?\/?(media\/)?/, ''));
        return image(tokens, idx, options, env, self);
    };
    md.core.ruler.push('figure_wrap', (state) => {
        for (const token of state.tokens) {
            if (token.type !== 'inline' || !token.meta?.figure) continue;
            const img = token.children.find((c) => c.type === 'image' || c.type === 'html_inline');
            const caption = img.type === 'image' ? img.attrGet('title') : null;
            const open = new state.Token('html_inline', '', 0);
            open.content = '<figure class="note-figure">';
            const close = new state.Token('html_inline', '', 0);
            close.content = caption ? `<figcaption>${md.renderInline(caption)}</figcaption></figure>` : '</figure>';
            if (img.type === 'image') img.attrs = img.attrs.filter(([k]) => k !== 'title');
            token.children = [open, ...token.children, close];
        }
    });
}

function headingIds(md) {
    md.core.ruler.push('heading_ids', (state) => {
        const seen = new Map();
        state.tokens.forEach((token, i) => {
            if (token.type !== 'heading_open') return;
            const text = state.tokens[i + 1].content;
            let id = slugify(text) || 'section';
            const n = seen.get(id) || 0;
            seen.set(id, n + 1);
            if (n) id = `${id}-${n}`;
            token.attrSet('id', id);
        });
    });
}

function externalLinks(md) {
    const open = md.renderer.rules.link_open || ((t, i, o, e, s) => s.renderToken(t, i, o));
    md.renderer.rules.link_open = (tokens, idx, options, env, self) => {
        const href = tokens[idx].attrGet('href') || '';
        if (/^https?:\/\//.test(href)) {
            tokens[idx].attrSet('rel', 'noopener noreferrer');
        }
        return open(tokens, idx, options, env, self);
    };
}

async function createRenderer() {
    const highlighter = await getHighlighter();
    const md = new MarkdownIt({
        html: true,
        linkify: true,
        typographer: true,
        highlight(code, rawLang) {
            const lang = LANG_ALIASES[rawLang] || rawLang;
            const label = rawLang ? `<span class="code-lang">${escapeHtml(rawLang)}</span>` : '';
            const known = lang && highlighter.getLoadedLanguages().includes(lang);
            const html = highlighter.codeToHtml(code, {
                lang: known ? lang : 'text',
                themes: { light: 'vitesse-light', dark: 'vitesse-dark' },
                defaultColor: false,
            });
            return `<div class="code-block">${label}${html}</div>`;
        },
    });
    md.use(wikilinks).use(math).use(callouts).use(figures).use(headingIds).use(externalLinks);
    return md;
}

/* ---------- note model ---------- */

const plainText = (markdown) =>
    markdown
        .replace(/```[\s\S]*?```/g, ' ')
        .replace(/\$\$[\s\S]*?\$\$/g, ' ')
        .replace(/\$([^$\n]+)\$/g, '$1')
        .replace(/!\[\[[^\]]*\]\]/g, ' ')
        .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
        .replace(/\[\[([^\]|]*\|)?([^\]]*)\]\]/g, '$2')
        .replace(/\[([^\]]*)\]\([^)]*\)/g, '$1')
        .replace(/^>\s*\[![^\]]*\].*$/gm, ' ')
        .replace(/[#>*_`~]/g, '')
        .replace(/\s+/g, ' ')
        .trim();

const firstParagraph = (markdown) => {
    const blocks = markdown.split(/\n\s*\n/).map((b) => b.trim());
    const p = blocks.find((b) => b && !/^(#|```|\$\$|>|!\[|\||-|\*|\d+\.)/.test(b));
    return p ? plainText(p) : '';
};

function splitUpdates(markdown) {
    const parts = [];
    const matches = [...markdown.matchAll(UPDATE_HEADING)];
    if (!matches.length) return { main: markdown, updates: [] };
    let main = markdown.slice(0, matches[0].index);
    matches.forEach((m, i) => {
        const end = i + 1 < matches.length ? matches[i + 1].index : markdown.length;
        parts.push({ date: m[1], title: (m[2] || '').trim(), body: markdown.slice(m.index + m[0].length, end) });
    });
    return { main, updates: parts };
}

async function parseFile(file, { isProd }) {
    const raw = await fs.readFile(file, 'utf8');
    const { data, content } = matter(raw);
    const slug = slugify(data.slug || path.basename(file, '.md'));
    const publish = data.publish === true;
    const { main, updates } = splitUpdates(content);
    const date = toDate(data.date);
    const updateDates = updates.map((u) => u.date).sort();
    const updated = toDate(data.updated) || updateDates.at(-1) || null;
    const words = plainText(content).split(' ').filter(Boolean).length;

    const meta = {
        slug,
        title: data.title || path.basename(file, '.md'),
        summary: data.summary || firstParagraph(main),
        date,
        updated: updated && updated !== date ? updated : null,
        stage: data.stage || null,
        project: data.project || null,
        reading: data.reading || null,
        tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : [],
        draft: !publish,
        updates: updates.map(({ date, title }) => ({ date, title })),
        minutes: Math.max(1, Math.round(words / 220)),
    };
    return { meta, main, updates, publish: publish || !isProd };
}

async function renderBody(parsed) {
    const md = await createRenderer();
    let html = md.render(parsed.main);
    for (const u of parsed.updates) {
        html +=
            `<section class="note-update" id="update-${u.date}">` +
            `<h2 class="note-update-heading"><span>Update</span> <time datetime="${u.date}">${u.date}</time>` +
            (u.title ? ` <span class="note-update-title">${md.renderInline(u.title)}</span>` : '') +
            `</h2>${md.render(u.body)}</section>`;
    }
    return html;
}

export default function journalMarkdown() {
    let isProd = false;
    return {
        name: 'journal-markdown',
        enforce: 'pre',
        configResolved(config) {
            isProd = config.command === 'build';
        },
        async load(id) {
            const [file, query = ''] = id.split('?');
            if (!file.endsWith('.md') || !file.includes(`${path.sep}content${path.sep}`)) return null;
            this.addWatchFile(file);
            const parsed = await parseFile(file, { isProd });
            if (!parsed.publish) return 'export default null;';
            if (query.includes('body')) {
                const html = await renderBody(parsed);
                return `export default ${JSON.stringify({ slug: parsed.meta.slug, html })};`;
            }
            return `export default ${JSON.stringify(parsed.meta)};`;
        },
    };
}
