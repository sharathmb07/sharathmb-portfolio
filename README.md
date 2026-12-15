# Sharath M B · Applied AI & Data Science

The `portfolio-astra-extra-high` preview starts at `portfolio-field-notes` commit `edfa241e5a65cbc4f7d9bb00f902197e3e19d8d8`. Every HTML page includes a robots `noindex` directive. The branch's Vercel configuration adds the same instruction as a response header.

## Preview

The repository includes the built site, fonts and browser modules. Run the following command at the repository root with Python 3.

```sh
python3 -m http.server 8080 --directory public
```

Open [localhost:8080](http://localhost:8080/). The existing FastAPI application also serves the site with `uvicorn main:app --port 8080` after installing `requirements.txt`. The portfolio works without an API key.

## Editing and rebuilding

- `portfolio_data.json` holds the public facts. The build reads the identity, education, contacts, project titles, problems, summaries, tools, credentials and source links from this file. Review the parallel editorial copy in `scripts/pages.js` whenever a project changes.
- `scripts/pages.js` generates the home page and four standalone case studies. Graph Lab uses a fixed illustrative trace about the document workflow. It makes no model calls.
- `public/fieldnotes/design.css` and `site.js` control layout, keyboard navigation and motion. The [ProLab listing on Framer Marketplace](https://www.framer.com/marketplace/templates/prolab/) informed the editorial hierarchy. The layout, diagrams and code were built for this portfolio.
- `scripts/art.js` draws individual project illustrations. The Kannada graphic uses the Noto Sans Kannada outline for ಕ. The portrait remains at `public/assets/sharath-lockscreen.webp`.
- `public/fieldnotes/geometry.js` supplies the same seeded network to `graph.js` and `scripts/poster.js`. The WebGL view uses Three.js. Drag it or use arrow keys to rotate, Home to reset, and the circular arrow to replay.
- Smooothy adds touch and pointer dragging. The rail supports arrow keys, Home, End and Tab, with native scrolling when the module fails. Without scripts the cards form a grid and every trace step is visible.
- Anime.js staggers the active trace's facts in reading order. Motion controls in the opening figure and footer share a session preference. Reduced motion starts with a still figure.
- The optional [Unicorn Studio Fluted Gradient](https://www.unicorn.studio/docs/example-projects/#fluted-gradient) loads near contact with motion enabled. It uses the published example and its attribution. If its CDN is blocked, the local gradient and contact links remain.
- Generated modules and font licenses are in `public/fieldnotes/lib`. The build regenerates this directory from locked packages. Keep the generated files in version control for static and FastAPI previews.

To rebuild with Node.js 22 or 24 and npm, run the following commands.

```sh
npm ci
npm run build
```

## Browser tests

Use Playwright's Chromium installation or set `CHROMIUM_PATH` to an existing Chromium executable.

```sh
npx playwright-core install chromium
npm test
```

The tests start a temporary static server. To run them against an existing local server, set `PREVIEW_URL=http://127.0.0.1:8080/`. Tests exercise the real WebGL renderer with software acceleration, simulated touch, keyboard and mouse controls, motion preference changes, all five pages at widths from 320 to 1440 pixels, axe accessibility checks and failure paths. Remote requests are blocked in the automated suite so that contact fallback is tested independently of Unicorn availability.
