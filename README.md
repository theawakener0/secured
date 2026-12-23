# Secured

An interactive web exhibition about HTTPS / TLS 1.3, built as a digital
science-museum installation: one visitor-supplied sentence travels through
four rooms — **Channel**, **Handshake**, **Identity**, and
**Transformation** — while one set of Canvas-2D filaments reshapes in each.

Built with Astro (static output), semantic HTML, CSS, TypeScript, Canvas 2D
for the artwork and SVG for the protocol diagram. Technical claims were
verified against RFC 8446 (and RFC 5280 for certificates); see the
References page in the site.

## Run locally

```sh
npm install
npm run dev      # development server
npm run build    # production build into dist/
npm run preview  # preview the production build
```

## Deploying (e.g. GitHub Pages)

The site builds to the root by default. For a GitHub Pages *project* site
served from `https://<user>.github.io/secured/`, build with the base path:

```sh
ASTRO_BASE=/secured/ npm run build
```

## Before submission (author tasks)

- Replace the survey placeholder in `src/config.ts` (`SURVEY_URL`) with the
  real Google Forms URL.
- Add knowledge-check questions in `src/lib/knowledge.ts` (`QUESTIONS`).
- Write research-journal entries (the Journal page is a local drafting aid;
  copy entries into the submitted document).
- Add any further references on the References page after verification.

## Structure

- `src/pages/index.astro` — the exhibition (all four chapters)
- `src/pages/check.astro`, `journal.astro`, `references.astro` — assignment pages
- `src/lib/handshake.ts` — the TLS 1.3 handshake step model and stage/diagram sync
- `src/lib/filaments.ts` — shared filament canvas engine (pointer deform, click pulse, reduced-motion aware)
- `src/lib/message.ts` — the visitor's sentence, shared across chapters
