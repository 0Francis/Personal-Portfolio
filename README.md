# Francis Kamau Portfolio

A multi-page portfolio and blog with a private content editor, built with plain HTML/CSS/JavaScript, Vite, Netlify Functions, `@netlify/identity`, and Netlify Blobs.

## Run locally

```sh
npm install
npm run dev
```

Netlify Dev serves the site and functions. Blob persistence and Identity authorization should be tested in a linked Netlify site context. `npm run build` produces the static site in `dist/`.

## Deployment setup

1. Connect the repository to Netlify. Build command is `npm run build`; publish directory is `dist`; functions are in `netlify/functions`.
2. Enable Netlify Identity and set registration to invite-only. Invite the account that will manage the portfolio.
3. Add `PORTFOLIO_ADMIN_EMAIL` as a Functions-scoped environment variable and set it to that account's email.
4. Deploy, sign in at `/admin.html`, and test that signed-out content writes and traffic reads return `403`.

Netlify Blobs persistence requires a deployed Netlify context or correctly linked local CLI environment. Do not use browser-only role checks as authorization.

## Project map

- `index.html` — portfolio
- `blog.html` — published notes
- `admin.html` — authenticated editor and traffic summary
- `assets/js/content.js` — initial content and local fallback
- `netlify/functions/content.js` — content read/write API
- `netlify/functions/traffic.js` — anonymous event ingestion and admin analytics
- `docs/ARCHITECTURE.md` — current architecture and file inventory
- `docs/IMPROVEMENTS.md` — rebuild choices, production checklist, and follow-up work
- `docs/Francis-Kamau-CV.md` — Markdown transcription of the supplied CV

The old email handler is archived at `legacy/send-email.js`, outside the deployable functions directory. Review its rate limiting and spam controls before restoring it.
