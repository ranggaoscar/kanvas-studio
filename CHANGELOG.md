# Changelog

All notable changes to **Kanvas Studio** are documented here.
This project follows [Semantic Versioning](https://semver.org/).

## [0.13.1]

- Keep protected portraits and full-body photos in frame across all cover alternatives and PowerPoint export.
- Preserve longer point lists and status labels. Separate layout scoring, page count and content checks in the editor.
- Bind requested cover and closing illustrations to the intended page without adding an instruction to the visible text.

## [0.13.0]

- Compose slides around the subject, audience and reference. Combine editable motifs, title placement, typography, palette and visual rhythm across the deck.
- Draw illustrations for individual agenda items and accept bounded shape sketches tied to the visible copy. Export the artwork as editable PowerPoint shapes.
- Apply the selected Brand Kit to captions, charts and artwork. Compare layout alternatives and verify suggested text repairs against a fresh render.
- Preserve event details and long table cells, favor crops that keep people in frame, and measure contrast through transparent outlines.
- Keep embedded documents scoped to the current tab and ignore stale file reads.

## [0.12.0]

- Compare three editable photo covers, switch composition without regenerating an image, and adjust focus and zoom. Reuse the same asset for a detail on the closing slide.
- Compose proposals, summaries and process slides around their content. Preserve structured bullet details, decision headings and monetary units in the visible slide.
- Align PowerPoint font size, tracking, spacing and image crops with the editor. Embed a repeated raster once and preserve its original bytes.
- Keep chart signs, make zero values truthful, and format rupiah totals. Check brief changes against explicit edit instructions and flag unreadable generated content.

## [0.11.0]

- Review the requested page count, title and numeric details alongside the visual QA score. The editor flags changes as you work.
- Preserve numeric boundaries in dates and quarters. Filter common layout ratios, pixel dimensions and outline numbering from the brief checks.
- Draw editable illustrations for screen printing, reusable containers, the water cycle and live music. Keep supplied photos in their own layouts.
- Respect the Indonesian `satuan` field on presentation charts and ask the visual planner for proportional charts with explicit units.

## [0.10.0]

- Trace AI edits on their actual layers. The sweep follows zoom, pan, rotation and measured text. It stays out of exports and respects reduced motion.
- Preview each validated page of a streamed visual plan before final review. Buffered providers remain supported.
- Expand concise layer descriptions, proportional bars and numbered processes locally. The original full plan format still works.
- Show a temporary three-concept comparison during review. Only a complete, checked document enters the workspace.

## [0.9.0]

- Streamline Vision review input. Reuse rendered pages when the selected design is unchanged, clean and validated by the host.
- Compare three complete presentations, review any page side by side and append an editable slide or deck. The two model calls now evaluate the entire sequence.
- Check text against sampled canvas pixels and measured lines. Preview local contrast and fit corrections and reject changes that regress previously clean pages.
- Distinguish target attainment from variance in spreadsheet reports. Use an explicit quarter when available and avoid dating an undated report with the current month.

## [0.8.0]

- Create editable slides from an outline or raw data, generate poster concepts and revise copy or layout through local chat.
- Compare three compositions with optional AI review. A reference image can guide palette, contrast and visual rhythm. Keep an original product photo in the design by opting in separately.
- Build photo catalogs and ten coordinated campaign assets. Linked copy edits respect locked layers and manual overrides. Export the campaign as a ZIP or its three presentation pages as PowerPoint.
- Share PowerPoint generation between the browser and server. Identify browser builds by content and exercise the packaged CLI and exports before release.

## [0.7.1]

- Presentations: structured `comparison` and `spotlight` cards with `CRITICAL`/`WARNING`/`PASS` status badges, bold titles, 1-line supporting detail, hairline dividers, and content-fitted `sebar: 'antara'` layout eliminating empty bottom whitespace with 0 overlaps.
- Presentations: native framed browser (`imageFrame: 'browser'`) and mobile device (`imageFrame: 'device'`) mockups for `cover`, `split`, and `showcase` slides.
- Tokens & Accent: optional `accent` override on `kanvas_presentation` / `buildPresentationDoc` sets `$color.accent` + contrast-safe `accentInk` with WCAG AA checks on dark/light surfaces, and `restyleDeckTheme` cleanly swaps custom extracted accents during 1-click Vibe Switching.

## [0.7.0]

- Infinite Canvas v1.0, Scene Graph v2 Design Tokens (`server/tokens.js`), Vector Text PDF export, and Presentation Upgrade Engine (`spotlight`, `comparison`, full-bleed `showcase`, 1-click `restyleDeckTheme`).

## [0.6.1]

- Presentations: full-bleed right-column cover photos, cinematic dark gradients, and a dedicated closing CTA. Split photos have a framed treatment with vertically balanced copy.
- White elevated bento and metric cards, plus compact, content-measured horizontal timelines.

## [0.6.0]

- Presentations: five editorial colour systems (`tema`), automatic selection by lens (`gaya` or `style`), dark chapter pages and light data pages. Native charts inherit the slide palette, including charts added later.
- Added editable 2×2 bento and section-divider layouts and width-aware text fitting. Existing A4 report generation stays separate.

## [0.5.2]

- Data viz: charts take their colours from the slide accent (one hue, tonal steps, the highlighted bar in full accent) instead of a rainbow palette.
- Taste lint: fast QA now suggests fixes for common machine-made tells (emoji used as icons, card inside card, centred multi-line body text, more than 3 font families). Suggestions only; nothing is changed.
- Auto-heal: text the current edit touched that is unreadable on a known solid backdrop is lifted to WCAG AA, keeping its hue. Text over images, shapes, translucent fills, watermarks and component instances is left alone, and untouched elements are never changed.

## [0.5.1]

- Canvas: the agent animation scans the exact part a tool is editing (tools now send their target in _agen.json) instead of cycling random elements, and changed elements are revealed one by one — old version until the scan reaches it, then the new one wipes in. Respects prefers-reduced-motion.

## [0.5.0]

- **Creative Reports & Editable Auto-Chart Engine:** added deterministic `analyzeTabularData(sheet)` profiler (`server/xlsx.js`, `server/presentation.js`) that auto-detects time vs category dimensions and numeric metrics (`Rp`/currency, percent, target vs actual, variance), computes executive KPIs & insights, and inserts 100% native editable charts (`bar`/`line`, sorted `hbar`, `donut` ≤ 6 categories via `server/dataviz.js` with responsive A4/split geometry and 60-30-10 tonal palettes). Upgraded `buildAdminReportDoc()` and `import_xlsx { create_report: true }` (`buildReportFromSheets()`) with dynamic editorial covers (signal stripes + dark Hero KPI Bento), 62/38 Split Visual Insight pages with automatic insight cards, and characterful paginated data tables with tabular right-aligned numbers, positive/negative variance cues, prominent summary total rows, and automatic WCAG AA text contrast across lenses and Brand Kits.
- **Standalone Local Chat (BYOK / Ollama):** added a zero-dependency local agent loop (`server/chat.js`, `POST /api/chat` SSE streaming, `GET/POST /api/chat/config`) supporting any OpenAI-compatible `/chat/completions` provider (**Ollama Lokal**, **OpenRouter**, **OpenAI**, or **Custom URL**) with direct tool calling across all 23 `kanvas_*` tools and workspace attachment uploads (`.pdf`, `.xlsx`, `.csv`, `.png`, `.jpg`, `.svg`).
- **Floating Prompt Bar & Progress Drawer:** added a clean floating bottom prompt bar with `+` file attachments, 3 contextual starter chips, 1-click BYOK/Ollama setup modal, and a collapsible human-friendly Agent Progress Drawer. Automatically hidden inside **Hermes Desktop** (only shown in standalone mode or hosts implementing the cloud-ready `host.chat` contract).
- **Security & UI polish:** isolated `<workspace>/_llm.json` from workspace file APIs and never returns or logs raw API keys (`hasApiKey` + masked preview only). Polished Home screen and toolbar visual hierarchy while keeping all shortcuts, layer locks, PDF Patch, and unified PDF/Excel import intact.

## [0.4.2]

- **`npx` fix:** publishes both `kanvas` and `kanvas-studio` bin aliases, so `npx -y kanvas-studio mcp` resolves an executable instead of failing with "could not determine executable to run".

## [0.4.1]

- **npm package polish:** excludes `__pycache__`/`*.pyc` from the published tarball and documents the `npx -y kanvas-studio mcp` quickstart for Claude Code, Codex, Cursor, and Hermes.

## [0.4.0]

- **Faster agent workflow:** smaller MCP schemas, `kanvas_guide` quick topics, partial `kanvas_read`, `fast_qa` and `qa_only`, and opt-in deterministic `auto_heal`.
- **Design Taste:** structured blueprints across seven lenses, taste checks for text density, visual balance/focal point and palette/spacing, plus an A4 `admin-report` preset and starter template.
- **Document Bridge:** `kanvas_document`, zero-npm-runtime-dependency XLSX I/O and CSV import, editable Hybrid PDF round-trip, and PDF Quick Edit with a locked background and single-line patch auto-fit. PDF and spreadsheets enter through the same Studio Home import.
- **Smart Presentation:** untyped slides choose charts, diagrams, tables, KPI callouts, or editorial layouts based on structured content. External PDF Quick Edit uses Windows.Data.Pdf or optional local Poppler, including on Linux and macOS.

## [0.3.0] - 2026-11-25

### Added — P0, P1 & P2 Agent-Native Design Engine + Live Canvas UI Upgrade (Zero Runtime Dependencies)
- **Design Intelligence (`kanvas_art_direction`, `server/design-intelligence.js`, `skills/kanvas-studio/references/design-intelligence.md`):**
  - Adaptive art direction engine tailoring visual direction, proportional canvas grids, typography pairings, color systems, and compositional options to any brief and canvas size.
  - 7 open reference aesthetic directions (**Swiss Editorial**, **Luxury Minimalism**, **Neo-Brutalism**, **Cinematic**, **Corporate Premium**, **Experimental**, and **Contemporary Product**) designed as mixable creative lenses rather than rigid layout recipes, plus Art Direction selector pills right on the Home screen.
  - Rewrote `skills/kanvas-studio/SKILL.md` and `docs/FORMAT.md` to eliminate monotonous default recipes while preserving full backward compatibility with `.kanvas.json`.
- **Multi-Brand Brand Kit (`kanvas_brand`, `server/brand.js`, `GET /api/brands`, live UI Brand Kit panel & drawer):**
  - Local-first multi-brand storage inside `<workspace>/brands/` (`brands/index.json` + `brands/<slug>/` logos & assets), working identically in Hermes Desktop and standalone MCP.
  - Full lifecycle actions (`list`, `get`, `save`, `set_default`, `import_asset`, `apply` with WCAG-safe contrast preservation, `delete`) plus visual Brand Kit cards on Home and a Brand Kit toolbar drawer in the canvas editor.
- **Upgraded Visual Quality Assurance (`app/lint.js`, `kanvas_view`, `bin/kanvas.js render`, `skills/kanvas-studio/kanvas_cek.py`, live UI QA badge):**
  - Quantitative **Visual QA Score (0–100)** and per-artboard diagnostics (`whitespacePct`, `minMarginPx`, `fontFamilies`, `typeRatio`).
  - Multi-point horizontal contrast sampling, worst-case gradient contrast, safe edge margins, colliding line-height (`lh < 0.85`), text-on-icon overlap, font family count (>3), flat hierarchy, wall-of-text measure, near-miss alignment, vertical balance, and Brand Kit font consistency — surfaced both over MCP and via a live **QA Score badge & inspector popover** in the canvas toolbar.
- **Smart Resize (`kanvas_resize`, `server/resize.js`, `server/layout.js`, Artboard menu Smart Resize):**
  - Deterministic server-side auto-layout resolver plus aspect-ratio-aware Smart Resize (`copy` or `in_place`) preserving circle/icon aspect ratios, scaling typography above legibility floors, and reflowing wide horizontal `baris` stacks into portrait `kolom` stacks automatically.
- **Marketing Automation (`kanvas_campaign`, `server/campaign.js`):**
  - Single-brief multi-format campaign generator producing coordinated `ig-feed`, `ig-story`, swipeable `carousel` slides with counters, `a4`, `yt-thumbnail`, `banner-web`, `og-image`, and `slide` artboards driven by Design Intelligence and Brand Kit.
- **Native Data Visualization (`kanvas_dataviz`, `server/dataviz.js`, toolbar Insert Data Viz menu):**
  - Generates fully editable `bar`, `hbar`, `line`, `donut`, `table`, and `diagram` primitives built from standard Kanvas Studio elements (vectors, auto-layout groups, and text) with automatic dark/light and Brand Kit theming.
- **Presentation Engine + Editable PowerPoint `.pptx` Export (`kanvas_presentation`, `server/presentation.js`, `server/pptx.js`, `kanvas_export { format: "pptx" }`, UI Export menu):**
  - Multi-slide presentation engine (`cover`, `agenda`, `narrative`, `split`, `stats`, `chart`, `table`, `timeline`/`diagram`, `quote`, `closing`) with presenter speaker notes.
  - Zero-dependency OOXML `.pptx` exporter generating real editable PowerPoint text boxes, shapes, linear gradients, vector paths (including arc-to-cubic conversion), embedded images, and speaker notes — available via MCP, CLI, and directly from the canvas Export menu.
- **Design-to-Code (`kanvas_to_code`, `server/codegen.js`, UI Export menu):**
  - Exports any artboard into semantic `html` (single-file HTML + CSS + Google Fonts), `react` (JSX + CSS), or `tailwind` JSX — translating auto-layout groups into genuine CSS Flexbox.
- **Reusable Local Asset Library (`kanvas_assets`, `server/assets.js`, `GET /api/assets`, toolbar Insert menu):**
  - Searchable, tagged `<workspace>/assets-library/` for importing images and saving reusable custom SVG vector marks across projects.
- **Community Ecosystem (`kanvas_community`, `server/community.js`, `GET /api/community`, `docs/COMMUNITY.md`):**
  - Pure-JSON `<workspace>/community/` extensions for custom templates (auto-discovered by `kanvas_templates` / `kanvas_create`), custom aesthetic directions (auto-merged into `kanvas_art_direction`), and workflow playbooks — zero arbitrary code execution.
- **Easy Installation, Open-Source Readiness & GitHub Sponsors:**
  - Added `kanvas doctor`, `kanvas init-mcp [claude|codex|cursor|hermes]`, `kanvas render --format pptx`, macOS/Linux `install.sh`, `.github/FUNDING.yml` (`github: ranggaoscar`), Sponsors badge & subtle Home footer link, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/ROADMAP.md`, and structured GitHub issue templates.

### Fixed
- Eliminated intermittent empty-page race condition in headless Chrome PDF rendering by switching headless PDF JPEG encoding to synchronous `toDataURL` + `buatPdfBytes` in `desktop/plugin.js` and `app/main.js`.

## [0.2.0] - 2026-11-24

### Added
- **Portable Agent Plugins v1** packaging (`plugin.json` + `mcp.json` + `skills/kanvas-studio` + `desktop/plugin.js`) with zero Python dependencies and zero runtime npm dependencies.
- Automatic cross-OS seeding of `ikon.json` and `template.json` into Hermes Desktop's plugin data directory.
- Security hardening: minimal child process environment (`envMinimal()`) stripping host API tokens/keys, SSRF guard (`urlGambarAman()`) blocking private/loopback/cloud-metadata image URLs in headless render mode, and explicit prompt-injection guard guidance for canvas files and comments.
- Live UI screenshots, 2:1 catalog banner, and polished documentation.

### Fixed
- Group/component tree duplication (`Ctrl+D`, `Ctrl+C`/`Ctrl+V`, duplicate artboard) and slide strip dropdown placement.
- Serialized MCP JSON-RPC writes, atomic temp-file uniqueness, duplicate artboard export filenames, and `kanvas_resolve_comment` empty `ids` handling.
- Sanitized Lucide icon tags for Hermes plugin security validation.

## [0.1.0] - 2026-11-20

### Added
- Initial local-first visual design studio and stdio MCP server (13 tools).
- Live canvas editor with agent cursor choreography, auto-layout groups (`tata`), Figma-style components, vector Pen tool (`path`/`titik`), 2,100+ bundled Lucide icons, Google Fonts loading, comment pins, 6 built-in templates, and PNG/JPG/SVG/PDF/`.kanvas.json` export.
