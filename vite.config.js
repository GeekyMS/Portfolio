import fs from 'node:fs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import journalMarkdown from './build/markdown.js'

// The résumé link points at public/resume.pdf when that file exists, and at
// the HTML résumé page otherwise. Nothing links to a PDF that isn't there.
const RESUME_PDF = fs.existsSync(new URL('./public/resume.pdf', import.meta.url)) ? '/resume.pdf' : null

// `vite preview` serves the prerendered pages the way Vercel does: /work ->
// dist/work/index.html, and dist/404.html for anything that doesn't exist.
const prerenderedPreview = () => ({
  name: 'prerendered-preview',
  configurePreviewServer(server) {
    const dist = new URL('./dist/', import.meta.url)
    server.middlewares.use((req, res, next) => {
      const [url, query] = req.url.split('?')
      if (url.includes('.')) return next()
      const page = new URL('.' + (url.endsWith('/') ? url : url + '/') + 'index.html', dist)
      if (fs.existsSync(page)) {
        req.url = url.replace(/\/$/, '') + '/index.html' + (query ? `?${query}` : '')
        return next()
      }
      res.statusCode = 404
      res.setHeader('Content-Type', 'text/html')
      res.end(fs.readFileSync(new URL('404.html', dist)))
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [journalMarkdown(), react(), tailwindcss(), prerenderedPreview()],
  define: {
    __RESUME_PDF__: JSON.stringify(RESUME_PDF),
  },
})
