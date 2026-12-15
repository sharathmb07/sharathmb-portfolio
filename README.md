# Sharath M B · Applied AI & Data Science

An interactive portfolio with four procedural 3D exhibits, accessible case studies,
a printable public résumé summary, and a FastAPI portfolio Q&A endpoint.

## Run locally

```sh
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

Open http://127.0.0.1:8000. The public site can also be served from `public/`
without the API. The 3D views use Three.js r128; when WebGL or the library
is unavailable, SVG illustrations and the regular project index still work.
The gallery supports pointer and touch dragging, orbit buttons, and reduced motion.

## Content and deployment

- `public/index.html`: the public page, case studies, theme and procedural geometry.
- `portfolio_data.json`: the assistant's public facts. Keep project summaries, stack and
  scope aligned with the visible case studies.
- `main.py`: FastAPI routes including the local fallback for portfolio Q&A.

The existing Vercel project deploys from GitHub. Optionally set `GEMINI_API_KEY`
and `GEMINI_MODEL` in Vercel to enable model-assisted Q&A. With no key, the
API can answer from the portfolio data. Never commit an `.env` file or publish an
original résumé containing private contact information.
