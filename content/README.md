# Writing notes

Notes are plain Markdown files in `content/notes/`. You can point an Obsidian
vault (or a folder inside one) at that directory and write there directly.

## Publish something today

1. Create `content/notes/my-observation.md`. The file name becomes the URL:
   `/notes/my-observation`.
2. Start it with frontmatter:

   ```yaml
   ---
   title: Shared memory bank conflicts surprised me
   publish: true
   date: 2027-01-05
   ---
   ```

3. Write. Two paragraphs and a question is a fine note.
4. `npm run dev` to look at it, then `npm run build` and deploy as usual.

**Only files with `publish: true` are built into the site.** Anything else is a
draft: you'll see it in `npm run dev` with a Draft label, and it is left out
of the production build entirely. Leave `date` out if you don't know it; the
page simply won't show one.

## Add an update later

Append a heading with a date. The note page shows it as a dated update and
the note's "updated" date follows the newest one.

```markdown
## Update 2027-01-19 — tiled the CUDA version

What changed, what I measured.
```

## Link it to a project

Add `project: kernels` (any slug from `src/content/projects.js`) to the
frontmatter. The note links to the project, and the project page lists the
note. When the project gets a case study, nothing else has to change.

## Frontmatter reference

| Field     | Meaning                                                         |
| --------- | --------------------------------------------------------------- |
| `title`   | Required.                                                       |
| `publish` | `true` to include it in the production build.                   |
| `date`    | First published, `YYYY-MM-DD`. Optional.                        |
| `updated` | Overrides the date taken from the newest `## Update` heading.   |
| `summary` | One or two sentences for lists. Defaults to the first paragraph.|
| `stage`   | `seedling`, `growing` or `settled`. Optional.                   |
| `project` | Slug of a related project.                                      |
| `reading` | `{ title, author }` for a reading note.                         |
| `tags`    | A list. Optional.                                               |

## What works in the body

- **Links between notes and projects**: `[[transposing-b]]`,
  `[[kernels|the kernels write-up]]`, `[[stride]]` for a Lab experiment,
  `[[benchmarks]]`. Slugs or titles both work. A link that doesn't resolve
  renders as plain text, so a missing note never becomes a broken link.
- **Images and figures**: put files in `public/notes/media/` and use
  `![[trace.png]]` or `![Alt text](trace.png "Caption")`. An image on its own
  line becomes a figure; the quoted title becomes its caption.
- **Code**: fenced blocks with a language (`cpp`, `python`, `cuda`, `bash`, …)
  are highlighted at build time.
- **Equations**: `$inline$` and `$$display$$`, rendered with KaTeX at build time.
- **Callouts**: `> [!note]`, `> [!question]`, `> [!warning]` with an optional
  title on the same line.

## Pages

`content/pages/` holds `now.md`, `uses.md`, `papers.md` and `changelog.md`.
They use the same format and appear at `/now`, `/uses` and so on once they
have `publish: true`. Published pages are linked from the footer
automatically. `/benchmarks` is generated from `src/content/benchmarks.js`,
which is also where the case studies and the Lab read their numbers from.
