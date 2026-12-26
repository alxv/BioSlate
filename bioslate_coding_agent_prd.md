# Product Requirements Document (PRD): BioSlate
> **Target Audience:** AI Coding Agent (Cursor, Claude Code, Windsurf, Devin, etc.)
> **Project Type:** Open-Source, Local-First, Browser-Native Scientific Figure Studio
> **Base Codebase:** Kirutma (Infinite-canvas vector editor for Web & macOS)
> **Core Directive:** Transform/extend the existing Kirutma vector canvas into **BioSlate**—a 100% client-side, zero-login, open-source alternative to BioRender.

---

## 1. System Context & Strict Guardrails

### Architectural Mandates
1. **100% Client-Side & Static:** No backend servers, no databases, no authentication, no paid APIs. The entire app must deploy cleanly to static hosting (Cloudflare Pages / GitHub Pages).
2. **Zero-Login Instant Load:** Opening the root URL must render an interactive canvas immediately. Do not add login walls, onboarding modals, or paywall gates.
3. **Local-First Persistence:** Auto-save active canvas state to `IndexedDB` (or `localStorage` fallback). Support manual export/import of human-readable `.bioslate.json` files for Git version control.
4. **Zero-Cost Asset Pipeline:** Scientific SVG icons must be pre-processed, sanitized via `SVGO`, and served statically alongside a lightweight client-side JSON search index.

### Explicitly Out of Scope (DO NOT BUILD)
- User accounts, OAuth, or cloud sync.
- Real-time multiplayer (WebSockets/CRDTs).
- Generative AI image APIs or external LLM calls.

---

## 2. Core Data Schemas (TypeScript Interfaces)

Implement and enforce these exact data structures across the asset pipeline and canvas state.

```typescript
// 1. Static Icon Index Item (stored in /public/assets/icons-index.json)
export interface BioIconMetadata {
  id: string;                 // Unique slug, e.g., "bioicons-mitochondrion-01"
  name: string;               // Display name, e.g., "Mitochondrion (Cross-Section)"
  category: IconCategory;     // Primary sidebar category
  tags: string[];             // Search keywords
  source: "Bioicons" | "NIH BioArt" | "SciDraw" | "Servier Medical Art" | "Community";
  author: string;             // Original creator for attribution
  license: "CC0" | "CC-BY-4.0" | "CC-BY-3.0" | "MIT";
  licenseUrl: string;
  svgPath: string;            // Relative path, e.g., "/assets/icons/organelles/mitochondrion-01.svg"
  recolorable: boolean;       // True if SVG fill/stroke can be overridden cleanly
}

export type IconCategory =
  | "Cells"
  | "Organelles"
  | "Nucleic Acids"
  | "Proteins & Receptors"
  | "Lab Equipment"
  | "Model Organisms"
  | "Clinical & Anatomy"
  | "Arrows & Pathways";

// 2. Canvas Node Extension (for placed scientific icons)
export interface BioIconNode {
  nodeId: string;
  type: "bio-icon";
  iconId: string;             // References BioIconMetadata.id
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fillOverride?: string;      // Optional hex color override
  strokeOverride?: string;
  attribution: Pick<BioIconMetadata, "source" | "author" | "license" | "licenseUrl">;
}

// 3. Biological Pathway Connector
export interface PathwayConnectorNode {
  nodeId: string;
  type: "pathway-connector";
  startNodeId?: string;       // Optional snap target
  endNodeId?: string;         // Optional snap target
  points: Array<{ x: number; y: number }>; // Start, control points (Bezier), End
  lineStyle: "solid" | "dashed" | "dotted";
  startMarker: "none" | "arrow" | "t-bar" | "circle";
  endMarker: "none" | "arrow" | "t-bar" | "circle";
  strokeColor: string;
  strokeWidth: number;
}
```

---

## 3. Feature Specifications & Acceptance Criteria

### Feature 1: Static Icon Ingestion & Optimization Pipeline
**Goal:** Automate downloading, sanitizing, and indexing open-licensed scientific SVGs.

- **Implementation Tasks:**
  1. Create a Node/TypeScript CLI script at `scripts/build-icon-index.ts`.
  2. Read raw SVGs and metadata from `raw-assets/` (organized by source: Bioicons, NIH BioArt, SciDraw).
  3. Run `svgo` on every SVG to strip `<script>`, inline event handlers, XML comments, and hardcoded `width`/`height` attributes (ensure `viewBox` is preserved).
  4. Output optimized SVGs to `public/assets/icons/<category>/<id>.svg`.
  5. Generate a minified `public/assets/icons-index.json` matching `BioIconMetadata[]`.
- **Acceptance Criteria:**
  - [ ] Running `npm run build:icons` completes with zero errors.
  - [ ] Every output SVG has a valid `viewBox` and zero `<script>` tags.
  - [ ] `icons-index.json` is under 500 KB gzipped.

### Feature 2: Searchable Scientific Icon Sidebar
**Goal:** Allow researchers to find and drag-and-drop icons onto the infinite canvas in under 2 seconds.

- **Implementation Tasks:**
  1. Add a collapsible left sidebar component (`BioIconSidebar`).
  2. Load `icons-index.json` once on app boot and initialize client-side fuzzy search (e.g., `fuse.js` over `name`, `tags`, and `category`).
  3. Render category filter pills (`All`, `Cells`, `Organelles`, `Lab Equipment`, etc.) and a virtualized grid of icon thumbnails (to handle 2,000+ icons at 60fps).
  4. Support **Drag-and-Drop** from sidebar to canvas, and **Click-to-Insert** at canvas center.
  5. When a `BioIconNode` is selected, expose color pickers in the inspector panel to override `fill` / `stroke` colors non-destructively.
- **Acceptance Criteria:**
  - [ ] Typing "mito" filters to mitochondrion icons in <50ms.
  - [ ] Dragging an icon onto the canvas creates a selectable, resizable, rotatable `BioIconNode`.
  - [ ] Grid scrolling remains smooth (60fps) via virtualization.

### Feature 3: Biological Pathway Connectors
**Goal:** Provide standard scientific diagramming connectors (activation, inhibition, dashed/indirect).

- **Implementation Tasks:**
  1. Add a `Pathway Connector` tool to the main toolbar (shortcut: `C`).
  2. Support snapping connector endpoints to the bounding-box anchor points (top, bottom, left, right, center) of any canvas node. When a connected node moves, update the connector endpoints automatically.
  3. Render SVG `<marker>` definitions for:
     - **Activation:** Standard arrowhead (`→`)
     - **Inhibition:** Flat perpendicular T-bar (`⊣`)
     - **Modulation:** Open/filled circle (`—●`)
  4. Allow toggling between straight, quadratic Bezier (with draggable midpoint handle), and dashed/dotted strokes in the inspector.
- **Acceptance Criteria:**
  - [ ] Moving a connected icon dynamically stretches/updates the attached connector.
  - [ ] Users can switch an arrow endpoint to a T-bar (`⊣`) in one click.

### Feature 4: Publication-Grade Export Engine
**Goal:** Output journal-ready figures meeting *Nature*, *Science*, and *Cell* submission standards.

- **Implementation Tasks:**
  1. Build an `ExportModal` accessible from the top bar (`Cmd/Ctrl + E`).
  2. **SVG Export:** Serialize the selected artboard or tight bounding box of all nodes into a clean, standalone `.svg` file.
  3. **High-DPI PNG Export:** Render the SVG onto an offscreen HTML5 `<canvas>` scaled to **300 DPI** or **600 DPI** (with transparent or white background toggle) and trigger download.
  4. **LaTeX-Ready PDF Export:** Use a client-side vector PDF library (e.g., `jspdf` + `svg2pdf.js`) to export a tightly cropped vector `.pdf`.
  5. **Optional Attribution Footer:** Add a checkbox (unchecked by default): *"Include 'Created with BioSlate (Open-Source)' subtle footer"*.
- **Acceptance Criteria:**
  - [ ] 600-DPI PNG export produces crisp, non-blurry raster output without crashing browser memory.
  - [ ] Exported PDF preserves vector sharpness at 400% zoom.

### Feature 5: Automatic CC-BY Attribution Generator
**Goal:** Eliminate legal friction for academic publishing by tracking icon licenses automatically.

- **Implementation Tasks:**
  1. Create a utility `generateFigureCredits(nodes: CanvasNode[]): string`.
  2. Deduplicate all `BioIconNode` attributions currently on the canvas.
  3. Group by `source` and `license` (prioritizing `CC-BY` requirements).
  4. Display a **"Copy Figure Credits"** button in the Export Modal and Top Bar that copies a formatted string to the clipboard:
     > *"Figure created with BioSlate (open-source). Icons adapted from Bioicons (Servier Medical Art, CC-BY 4.0) and NIH BioArt (CC0)."*
- **Acceptance Criteria:**
  - [ ] Adding a CC-BY icon immediately updates the generated attribution string.
  - [ ] Deleting the icon removes its author/source from the attribution string.

### Feature 6: Journal Artboard Presets & Local Project Files
**Goal:** Match standard print column widths and enable Git-friendly saving.

- **Implementation Tasks:**
  1. Add quick artboard frame presets:
     - *Nature / Science Single Column* (89 mm × 89 mm)
     - *Nature / Science Double Column* (183 mm × 120 mm)
     - *Cell Graphical Abstract* (1200 px × 1200 px)
     - *16:9 Slide* (1920 px × 1080 px)
  2. Implement `Save Project (.bioslate.json)` and `Open Project` (plus drag-and-drop `.bioslate.json` onto the canvas).
- **Acceptance Criteria:**
  - [ ] Exporting a project and reloading it in an incognito window restores all icons, colors, connectors, and positions identically.

---

## 4. UI / UX & Branding Requirements

- **Product Name:** `BioSlate`
- **HTML `<title>`:** `BioSlate — Free, Open-Source Scientific Figure & Biology Illustration Studio`
- **Meta Description:** `Create publication-ready scientific figures, pathways, and graphical abstracts for free. Local-first, zero-login, open-source BioRender alternative with 600-DPI & vector PDF export.`
- **Default Theme:** Clean, high-contrast light canvas (essential for scientific figures) with optional dark UI chrome.
- **Color Palette Swatches:** Pre-load the color picker with **Okabe-Ito** (colorblind-safe) and **Nature/Cell** muted scientific palettes.

---

## 5. Step-by-Step Execution Plan for Coding Agent

Execute in the following sequential order. Verify all acceptance criteria before moving to the next phase:

1. **Phase 1 — Rebrand & Scaffold:** Update app metadata, title, `<meta>` tags, and create TypeScript interfaces (`BioIconMetadata`, `BioIconNode`, `PathwayConnectorNode`).
2. **Phase 2 — Asset Pipeline:** Build `scripts/build-icon-index.ts`, seed with an initial starter set of 50+ CC0/CC-BY SVGs across categories, and generate `icons-index.json`.
3. **Phase 3 — Icon Sidebar & Canvas Integration:** Build `BioIconSidebar` with `fuse.js` search, virtualized grid, drag-and-drop insertion, and SVG color override controls.
4. **Phase 4 — Pathway Connectors:** Implement snap-to-node `PathwayConnectorNode` with activation (`→`), inhibition (`⊣`), and dashed/curved routing.
5. **Phase 5 — Export & Attribution:** Implement SVG, 300/600-DPI PNG, and vector PDF exports, plus the automatic `generateFigureCredits` copy button.
6. **Phase 6 — Verification:** Run build (`npm run build`), verify zero TypeScript/lint errors, and test full save/load/export flow in a clean browser session.