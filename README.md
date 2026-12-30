# razaalaqaband.com

Vite + React, prerendered to static HTML at build time, deployed on Vercel.

```bash
npm install
npm run dev       # http://localhost:5173, drafts visible
npm run build     # client bundle + prerendered pages in dist/
npm run preview   # serves dist/ the way Vercel will (real 404s, prerendered routes)
npm run lint
```

## Where things live

| What | Where |
| --- | --- |
| Notes (Markdown, Obsidian-friendly) | `content/notes/*.md`. See `content/README.md` |
| /now, /uses, /papers, /changelog | `content/pages/*.md` (drafts until `publish: true`) |
| Projects, roles, dates, outcomes | `src/content/projects.js` |
| Every measured number | `src/content/benchmarks.js` |
| Homepage memory-stack milestones | `src/content/milestones.js` |
| Lab experiments | `src/content/lab.js`, `src/components/diagrams/` |
| Case-study prose | `src/case-studies/*.jsx` |
| Contact links, education, skills | `src/content/site.js` |
| Images for notes | `public/notes/media/` |

## Résumé

Put the PDF at `public/resume.pdf`. The header's Résumé link then points
straight at it; until then it points at the HTML résumé at `/resume`.

## Build pipeline

- `build/markdown.js` turns Markdown into modules at build time (KaTeX,
  Shiki highlighting, `[[wikilinks]]`, callouts, dated `## Update` sections).
  Files without `publish: true` are excluded from production builds.
- `src/entry-server.jsx` + `scripts/prerender.mjs` render every route to
  `dist/<route>/index.html`, plus `404.html`, redirect stubs, `sitemap.xml`
  and `robots.txt`.
- `vercel.json` sends old URLs (`/experience`, `/experience/eotss`, …) to
  their new pages with permanent redirects.
