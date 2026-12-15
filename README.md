# AI Field Notes · Sharath M B

An alternate front end for the existing portfolio. This branch leaves the production iPhone site untouched. Public preview pages include a `noindex` meta tag so they do not compete with the production site; restore the production verification/canonical/index directives before any promotion.

## Preview locally

```sh
python -m http.server 8000 --directory public
```

Open http://localhost:8000. No build step, API key, or paid subscription is required. Text, project details, contact links, and the graph poster work without JavaScript or third-party scripts.

## Design and implementation

- Original warm-paper editorial layout, inspired by case-study hierarchy in [ProLab on Framer Marketplace](https://www.framer.com/marketplace/templates/prolab/). No template was copied or hosted in Framer; the front end lives here as HTML, CSS and JavaScript.
- Smooothy 0.0.35 for the project rail, with native scrolling as a fallback.
- Anime.js 5.0.1 for the entrance animation.
- Three.js 0.187.0 for the original GraphRAG particle and relationship demo. Motion controls, reduced-motion preferences, and out-of-view animation pausing are supported.
- Unicorn Studio 2.6.4 for the contact accent. It uses the official [Fluted Gradient example](https://www.unicorn.studio/docs/example-projects/#fluted-gradient) with customized colors, loaded only near the contact section with motion on. If the embed is unavailable the static contact background remains.
- Uses the same existing verified project facts and portrait. The particle graphic is an illustration of graph retrieval, not a visualization of benchmark or production data.

The existing FastAPI portfolio backend is unchanged apart from serving the new static assets on this branch.
