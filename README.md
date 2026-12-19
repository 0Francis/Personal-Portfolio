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

GitHub Actions (`.github/workflows/ci.yml`) runs the same validate, test and build steps on Node 22 and 24 for every pull request and every push to `main`.

## How it works

1. `content/` is the source of truth, checked against the schemas in `content/schema.js`. Invalid content fails the build.
2. `scripts/build-content.js` renders the content into the `src/` templates, plus `/blog/<slug>/` pages, a 404 page, `sitemap.xml`, `rss.xml` and Netlify's `_headers`. The Content-Security-Policy in `_headers` is generated from `imageHosts`, so newly allowed image hosts are covered automatically.
3. Vite bundles the result into `dist/`, which Netlify deploys.

## Project map

- `content/site.json`: profile, projects and experience
- `content/posts/<slug>.md`: one Markdown file per post
- `content/work/<project id>.md`: optional case study for a project, shown at `/work/<id>/` once `published: true` (edit it from Projects → Write a case study)
- `content/config.json`: site URL, social preview image, allowed image hosts, and the optional Cloudflare Web Analytics token (`analyticsToken`; without it no analytics script loads)
- `src/`: page templates, styles and images
- `scripts/`: validation and rendering
- `admin/`: the local admin console (server, routes and UI)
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

## Running the admin

Content is edited through a small admin console that runs only on your own machine. It is never built or deployed.

```sh
cp .env.example .env   # optional: R2 keys for image uploads, a GitHub token for higher rate limits
npm run admin          # starts the admin and the Vite preview together
```

Open the link the terminal prints (`http://127.0.0.1:4321/#token=…`). The token changes every time the admin starts. If the admin restarts, open the new link.

From the admin you can:

- edit the profile, projects and experience, and reorder or feature projects
- import a public GitHub repo as a project draft
- write posts in Markdown, with a live preview rendered by the build's own pipeline
- upload images, which are resized to fit 1600px, converted to WebP and stripped of metadata, then stored on Cloudflare R2
- publish: validate, build, review the diff, then commit `content/` and `git push`. Netlify deploys the push.

Publish only ever commits files under `content/`. If `git push` needs a passphrase the admin cannot enter, the commit is kept and the page shows the command to run yourself.

**Why there is no login:** the server listens on `127.0.0.1` only, refuses any request whose `Host` is not `localhost` or `127.0.0.1` on its port (this blocks DNS rebinding), and requires a matching `Origin` plus the per-run token on the API. Another website in your browser cannot read or change your content.

| Variable | Needed for |
|---|---|
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_PUBLIC_URL` | Image uploads. Without them, everything else still works. |
| `GITHUB_TOKEN` | Optional. Raises the GitHub API limit above 60 requests an hour. |
| `ADMIN_PORT` | Optional. Defaults to 4321. |
