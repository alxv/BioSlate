# BioSlate — Free, Open-Source Scientific Figure Maker

**Author:** Alexandar Vincent paulraj

**Live app:** [https://bioslate.app](https://bioslate.app)

**BioSlate** is a local-first scientific figure studio for biology illustrations, pathway diagrams, graphical abstracts, and journal figures. It runs entirely in the browser: open the canvas, place licensed science icons, and export SVG, 600-DPI PNG, or vector PDF.

Researchers use BioSlate to build publication figures without an account, a subscription, or a cloud workspace. Figures stay on the machine in IndexedDB and in portable `.bioslate.json` project files.

[Open BioSlate](https://bioslate.app) · [Why BioSlate](#why-bioslate) · [Features](#features) · [Quick start](#quick-start) · [Icon library](#scientific-icon-library) · [FAQ](#faq)

---

## The pitch

Scientific figures still take too long. A typical paper needs pathway arrows, cell icons, panel labels, journal column widths, and a credit line for every adapted illustration. Many online figure tools solve that with accounts, paid seats, and files stored on someone else’s server.

BioSlate is built for the opposite workflow:

- **Open the page and draw.** The editor loads on `/` with no login wall.
- **Keep the figure local.** Autosave writes to the browser. Save a `.bioslate.json` file when you want a Git-friendly copy.
- **Use open science artwork.** The library ships 2,989 CC0, CC-BY, and MIT icons for cells, organelles, proteins, lab equipment, model organisms, and anatomy.
- **Export for submission.** SVG, 300/600-DPI PNG, and vector PDF come out of the same artboard, with a one-click figure-credits string for publication.

BioSlate is MIT-licensed application code. Host it as a static site, run it offline after the first load of local assets, and keep unpublished figures off third-party servers.

---

## Why BioSlate

| Need | How BioSlate handles it |
| --- | --- |
| Make a biology figure quickly | Search 2,989 scientific icons, drop them on a journal-sized artboard, and connect them with pathway arrows |
| Match journal layout | Nature, Cell Press, Science, slide, A4, and custom millimetre presets, plus column guides |
| Stay in control of unpublished work | Local-first storage, no account, no backend, static hosting only |
| Credit open-license art | Each placed icon keeps source, author, and license; **Copy Figure Credits** builds the caption line |
| Submit a clean file | Vector SVG and PDF, plus 300 or 600 DPI PNG with white or transparent background |

---

## Features

### Scientific illustration canvas

- Instant canvas with select, hand, text, connector, and shape tools
- 2,989 searchable biology icons across Cells, Organelles, Nucleic Acids, Proteins & Receptors, Lab Equipment, Model Organisms, Clinical & Anatomy, and Arrows & Pathways
- Favorites, recent icons, fuzzy search, and drag-and-drop placement
- Pathway connectors with activation arrows, inhibition T-bars, circle markers, and straight, curved, or orthogonal routes
- Shapes gallery: rectangle, rounded rectangle, ellipse, triangle, diamond, polygon, star, arrows, and lines, including no-stroke outlines
- Import PNG, JPG, and SVG plots or photos onto the artboard

### Publication layout

- Artboard presets for Nature, Cell Press, Science, 16:9 and 4:3 slides, A4, and custom millimetre sizes
- Column guides for single- and double-column journal figures
- Grid overlay, snap alignment, and move guides with millimetre distances
- Two-panel, pathway-row, and graphical-abstract starter templates
- Panel labels (`A`, `B`, `C`…) sized to the letter
- Solid, linear-gradient, and radial-gradient artboard backgrounds

### Figure editing

- Inspector for position, size, rotation, flip, opacity, fill, and stroke
- Multi-select, align, distribute, group, lock, hide, and drag-to-reorder layers
- Scientific text: Arimo, Source Sans 3, IBM Plex Sans, Tinos, and Merriweather, plus superscript, subscript, and Greek letters
- Text boxes that hug the caption, with optional fill, border, and padding
- Undo, redo, copy, paste, duplicate, nudge, and clear artboard

### Export and attribution

- SVG export of the artboard
- PNG export at 300 or 600 DPI, white or transparent
- Vector PDF export for sharp zoom and print
- Optional “Created with BioSlate (Open-Source)” footer
- Figure credits that list icon sources, authors, and licenses

---

## Who it is for

- **Graduate students and postdocs** assembling first-author figures, graphical abstracts, and lab-meeting slides
- **PIs and core facilities** that want a free scientific figure maker they can host internally
- **Educators** building lecture diagrams from openly licensed cell, anatomy, and model-organism art
- **Open-source contributors** who want a browser-native illustration studio with a typed document model and a fail-closed icon pipeline

---

## Quick start

Use the hosted editor at [https://bioslate.app](https://bioslate.app), or run it locally:

```bash
npm install
npm run build:icons
npm run dev
```

Open the local URL Vite prints. The canvas loads immediately.

### Scripts

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the editor |
| `npm run build` | Typecheck and produce a static `dist/` |
| `npm run preview` | Preview the production build |
| `npm test` | Run unit tests |
| `npm run test:e2e` | Run Playwright against the production preview |
| `npm run lint` | Run Oxlint |
| `npm run build:icons` | Rebuild the sanitized icon library and search index |

### Static hosting

```bash
npm run build
```

Deploy the `dist/` folder to Cloudflare Pages, GitHub Pages, or any static host. `public/_redirects` keeps the single-page app on `/`.

---

## How a figure gets made

1. Choose a journal, slide, or custom artboard.
2. Search the icon library for a mitochondrion, pipette, mouse, or receptor and place it on the canvas.
3. Add pathway connectors, labels, panel letters, and imported plots.
4. Align objects with snap guides, then export SVG, PNG, or PDF.
5. Copy figure credits into the manuscript caption.

Projects autosave in the browser. Use **Save** to download `Untitled figure.bioslate.json`, and **Open** to restore it later or move it between machines.

---

## Scientific icon library

Licensed scientific SVGs live in `raw-assets/`. Rebuild the sanitized static library with:

```bash
npm run seed:icons
npm run build:icons
```

`npm run seed:icons` downloads CC0, CC-BY, and MIT artwork from Bioicons and SciDraw. Servier Medical Art is taken only through Bioicons. `npm run build:icons` writes optimized SVGs to `public/assets/icons/` and `public/assets/icons-index.json`.

Current catalog:

| Category | Icons |
| --- | ---: |
| Clinical & Anatomy | 834 |
| Model Organisms | 730 |
| Lab Equipment | 444 |
| Cells | 376 |
| Proteins & Receptors | 241 |
| Nucleic Acids | 190 |
| Organelles | 122 |
| Arrows & Pathways | 52 |
| **Total** | **2,989** |

| License | Icons |
| --- | ---: |
| CC-BY-4.0 | 1,275 |
| CC-BY-3.0 | 1,254 |
| CC0 | 451 |
| MIT | 9 |

The pipeline accepts only CC0, CC-BY-4.0, CC-BY-3.0, and MIT. Share-alike and unknown licenses fail the build. Bundled icons keep their original licenses. Use **Copy Figure Credits** before publication.

---

## Privacy and architecture

BioSlate is a client-side React application. There is no account system, no application server, and no figure database.

- Canvas state autosaves to IndexedDB, with a `localStorage` fallback
- Project files are plain `.bioslate.json`
- Icon search runs in the browser against a static JSON index
- SVG artwork is sanitized before it reaches the canvas
- Export happens locally in the browser

That makes BioSlate suitable for unpublished data, teaching labs, and air-gapped review once the static assets are available.

---

## Tech stack

- Vite, React, and TypeScript
- Zustand document store
- SVG scene graph for icons, text, shapes, connectors, images, and groups
- Fuse.js icon search and a virtualized icon grid
- IndexedDB persistence
- SVGO and DOMPurify icon pipeline
- jsPDF and svg2pdf.js vector PDF export
- Vitest and Playwright

---

## FAQ

### What is BioSlate?

BioSlate is a free, open-source scientific figure maker for biology illustrations, pathway diagrams, and graphical abstracts. It runs in the browser and stores figures locally.

### Is BioSlate a free BioRender alternative?

BioSlate covers the core scientific-figure workflow: licensed biology icons, journal artboards, pathway connectors, panel labels, and SVG/PNG/PDF export. It is free and open source. BioRender remains a separate commercial product with its own library and collaboration features.

### Do I need an account to make a scientific figure?

No. Open [https://bioslate.app](https://bioslate.app) and start drawing. There is no sign-up, paywall, or cloud workspace.

### Where are my figures stored?

The active figure autosaves in the browser. Download a `.bioslate.json` file to keep a portable copy or commit it to Git.

### Can I export a journal-ready figure?

Yes. Export SVG, vector PDF, or PNG at 300 or 600 DPI. Artboard presets include Nature, Cell Press, Science, slides, and A4 sizes.

### Are the biology icons free to use in a paper?

Icons are CC0, CC-BY-4.0, CC-BY-3.0, or MIT. CC-BY artwork requires attribution. Copy the generated figure credits into the caption or supplement.

### Can I self-host BioSlate?

Yes. Build the static `dist/` folder and serve it from any static host.

### Does BioSlate use AI or send figures to a server?

No. Drawing, search, persistence, and export all run in the browser.

---

## Contributing

Issues and pull requests are welcome. Keep the app client-side and static-hostable. New icons must pass the license filter: CC0, CC-BY-4.0, CC-BY-3.0, or MIT only.

```bash
npm install
npm run build:icons
npm test
npm run lint
npm run build
```

---

## License

Application code is MIT. See [LICENSE](LICENSE).

**Author:** Alexandar Vincent paulraj

Bundled icons keep their original licenses. Credit the authors and sources listed by **Copy Figure Credits** when you publish a figure.

---

**BioSlate** — free scientific figure software for biology illustrations, pathway diagrams, and graphical abstracts. Local-first, open source, and ready for journal export. Try it at [https://bioslate.app](https://bioslate.app).
