# Francis Kamau Portfolio

A static portfolio and blog. Content lives in this repo as JSON and Markdown, is validated, and is rendered to plain HTML at build time. There is no framework, login or content API on the public site.

Live at <https://franciskamauportfolio.netlify.app>.

## Run locally

Needs Node 20.19 or newer.

```sh
npm install
npm run dev        # dev server; reloads when content or templates change
npm test           # schema, rendering and production build tests
npm run build      # validate content, render it, and bundle to dist/
npm run preview    # serve dist/
```

## How it works

1. `content/` is the source of truth, checked against the schemas in `content/schema.js`. Invalid content fails the build.
2. `scripts/build-content.js` renders the content into the `src/` templates, plus `/blog/<slug>/` pages, `sitemap.xml` and `rss.xml`.
3. Vite bundles the result into `dist/`, which Netlify deploys.

## Project map

- `content/site.json`: profile, projects and experience
- `content/posts/<slug>.md`: one Markdown file per post
- `content/config.json`: site URL, social preview image and allowed image hosts
- `src/`: page templates, styles and images
- `scripts/`: validation and rendering
- `tests/`: `node --test` suites

## Writing a post

Create `content/posts/my-post.md`; the file name must match the slug. Posts with `published: false` are not built, but they are still visible in this public repo once committed.

```md
---
title: My post
slug: my-post
date: 2026-01-31
category: BUILD NOTES
excerpt: One sentence for listings and link previews.
published: true
---
Markdown body.
```

## Migration in progress

A local-only admin for editing content is being built. Until that work is finished, the previous admin (`admin.html`, `assets/`, `netlify/functions/`, `legacy/`) stays in the repo but is no longer part of the built site.
