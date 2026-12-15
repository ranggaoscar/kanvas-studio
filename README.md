![Kanvas Studio — Design anything. Your agent draws it.](assets/banner.png)

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-Kanvas%20Studio-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/ranggaoscar)
[![License: MIT](https://img.shields.io/badge/License-MIT-101634.svg)](LICENSE)
[![npm](https://img.shields.io/npm/v/kanvas-studio)](https://www.npmjs.com/package/kanvas-studio)

# Kanvas Studio

**Design anything. Your agent draws it.**
**Free forever. Open source. Local first.**
*Built for AI agents. Designed for everyone. Supported by the community.*

Kanvas Studio is an **agent-native visual design engine** — not just another template editor. AI agents (**Hermes Desktop**, **Claude Code**, **Codex**, **Cursor**, or any MCP client) art-direct, build multi-format campaigns and data-driven presentations, insert editable charts/tables/diagrams, Smart Resize across aspect ratios, run autonomous Visual QA, and export editable **PowerPoint (`.pptx`)**, **HTML/React/Tailwind code**, **PNG/JPG/SVG/PDF**, and **`.kanvas.json`** — all locally while you watch every step on a live canvas and edit anything yourself.

**100% free, MIT open-source, and local-first — zero paywalls, zero subscriptions, zero premium tiers, zero cloud lock-in.** Funded strictly through voluntary community sponsorship and donations.

Prefer to try the hosted editor without installing anything? [Kanvas Studio Cloud](https://kanvasstudio.biz.id/) offers an Indonesian workspace, [reports from Excel](https://kanvasstudio.biz.id/buat-laporan-bisnis-ai#contoh-h) and [editable PowerPoint presentations](https://kanvasstudio.biz.id/buat-presentasi-ai#contoh-h). Cloud AI usage is billed in credits via QRIS. The MIT-licensed local engine remains free to use.

[Quick Start](#quick-start) · [Local Chat (BYOK / Ollama)](#standalone-local-chat-byok--ollama) · [Hermes Desktop](#use-inside-hermes-desktop) · [Standalone MCP](#use-locally-without-hermes-mcp) · [Design Intelligence](#design-intelligence) · [MCP Tools (23)](#agent-mcp-tools) · [Roadmap](#roadmap) · [Support Kanvas Studio](#support-kanvas-studio)

---

## Quick Start

### Standalone — Claude Code, Cursor, Codex, Windsurf (any MCP client)

```bash
# Claude Code
claude mcp add kanvas -- npx -y kanvas-studio mcp

# Check Node.js, Chrome/Edge, and workspace health first
npx -y kanvas-studio doctor
```

**Cursor / Windsurf / any stdio MCP client** (`mcp.json`):

```json
{ "mcpServers": { "kanvas": { "command": "npx", "args": ["-y", "kanvas-studio", "mcp"] } } }
```

**Codex** (`~/.codex/config.toml`):

```toml
[mcp_servers.kanvas]
command = "npx"
args = ["-y", "kanvas-studio", "mcp"]
```

No clone, no install step — the studio starts locally at `http://127.0.0.1:4848` on first tool call. `npx -y kanvas-studio init-mcp` prints every snippet above.

### Hermes Desktop

```bash
hermes plugins install https://github.com/ranggaoscar/kanvas-studio
```

Then enable **Kanvas Studio** under **Capabilities → Plugins** and restart Hermes. The canvas opens from the sidebar, the status-bar **Kanvas** button, or **Ctrl+Shift+K**.

### Instant decks and poster concepts

Open the standalone Studio home screen or use the mode selector above the canvas prompt. Each instant request makes a **new editable file** locally, without an API key. Try the built-in examples or paste your own content.

- **Deck instan** accepts a title and one point per line, a pasted table, or a CSV/XLSX attachment with an optional title and one image. For data, use a header row, unique labels and at least two rows. Commas, semicolons and tabs are supported. Keep periods in the desired order. Use semicolons or tabs for decimal commas and include units in the header. Instant mode uses the first populated table, up to 200 rows and three metrics. Source totals are excluded from calculations. Charts show up to eight recent periods or eight highest categories. Tables over 24 rows show the last eight rows. Check the underlying values before presenting, especially Excel dates and percentage formatting.
- **Poster instan** takes the headline on line one, then a subheading, details and an optional final line beginning with `CTA:`. It creates up to three editable 4:5 compositions that fit the copy. A PNG or JPEG can serve as the photo or supply only the accent color. Use the filmstrip to inspect each design. Export the chosen artboard or keep the whole set.
- **Agen AI** accepts free-form briefs and edits. Paste or attach PNG/JPEG references and explicitly select **Vision** to send a JPEG preview (longest edge up to 960 px) to your configured multimodal provider. Without Vision the model receives image metadata and paths. Documents and tool results in agent mode may also share content with your provider. Use instant mode for local processing.

Try this example in **Deck instan**. The figures are illustrative.

~~~text
Pesanan semester pertama
Bulan,Pesanan
Jan,320
Feb,465
Mar,410
Apr,580
Mei,540
Jun,720
~~~

MCP clients can use `kanvas_presentation` with `data: { headers, rows }` in place of `slides` for an Indonesian data deck. Use `kanvas_campaign` with `layout: "concepts"` for poster variations or `layout: "poster"` for one editorial composition. Supported poster formats include `ig-feed`, `ig-story`, `ig-square` and `a4`.

In a presentation, use `chart.unit` or `chart.satuan` to label values. For compact numbers, include the scale in the slide heading, for example “Penjualan cabang (juta rupiah)”. A cover about screen printing, reusable lunch boxes, the water cycle or a concert can use editable vector artwork. Supplying a cover photo takes precedence.

### Referensi AI

The first draft appears a page at a time when a streaming provider sends the style and complete pages in order. The drawer shows a preliminary layout and then the rendered comparison. A provider returning a single JSON response shows previews once its response arrives. Original product photos appear in the rendered comparison only. A preview is temporary and can change during review.

Choose **Referensi AI**, describe the audience, decision and required copy, and enable Vision. A JPG or PNG style reference is optional. Ask for a poster or specify 1–6 slides. A deck defaults to three slides. Use a multimodal model that can return JSON. This mode uses two model calls and local Chrome/Edge rendering. It creates a new design.

The first call gets the brief and, when available, a reduced reference and measurements of color, tone and edge distribution. It identifies the audience, goal, central message and art direction. The engine compares three posters or three complete decks with the same copy. Alternative layouts move charts and their labels together and retain the speaker notes. The order rotates by title.

The second call gets a compressed contact sheet and optional reference. It rates hierarchy (20%), composition (20%), typography (15%), color (10%), originality (15%), relevance (15%) and finish (5%). A clean option takes priority over one with technical blockers. Unavailable ratings are marked as such. The critic can change placement, colors and typography without rewriting the copy. Studio reuses the page checks of a clean, unchanged proposal after host validation. Revisions require a new render and must preserve each clean page's QA score. If no draft passes, no design is published.

Use **3 konsep** to compare any page side by side. Scores apply to a full proposal. Append one page or all slides without a model call. The editor keeps the original pages and includes appended pages in PowerPoint exports. Unselected alternatives stay in the editable file. The engine checks explicit titles and numeric anchors against visible text. Review all claims before sharing.

The document stores the style profile, measurements and critique under `meta.reference`. It also keeps the page count and selected text and numeric details in `meta.brief`. Open **Cek brief** to review discrepancies as you edit. **QA visual** scores layout and contrast separately. Check all claims against the source before sharing. Use **Agen AI** to place an original photo or edit existing work.

### Editable photographic presentations

For a photo-led deck, give `kanvas_presentation` a cover slide with an existing workspace PNG or JPEG in `imageSrc`. Studio reads its dimensions locally. The editor's **Sampul** control can switch among split, folio and panoramic layouts with undo. Each treatment uses the current text, colors and source asset. Select the photo to adjust zoom or focus. Locked or incompatible layers disable replacement.

When composing directly with `buildPresentationDoc`, supply `imageAspect` as width divided by height. Optional `imageFocus` uses normalized `x` and `y` coordinates between 0 and 1. Reuse the same source on a closing slide with `detailCrop: true` to echo a different detail. Photo crops remain editable in PowerPoint. This local workflow uses your own assets and makes no image-provider request.

### Art direction for presentations

Describe the audience and the visual character in the same brief. Try *“Buat presentasi Festival Sela untuk perajin. Gunakan motif anyaman di kiri, sampul terang, dan judul serif.”* Then try *“Gunakan gelombang di bawah, sampul gelap, dan judul sans serif.”* The composer measures the available space for headings, details and charts before placing the artwork. It keeps long labels and multi-series charts in the standard layout.

With `kanvas_presentation` or `buildPresentationDoc`, pass a `deckStyle` like this one.

```json
{
  "direction": {
    "motif": "weave",
    "placement": "left",
    "typeface": "serif",
    "tone": "light",
    "energy": 0.35,
    "paper": "#F7E8D5",
    "ink": "#3A1B27",
    "accent": "#BC3C22"
  }
}
```

Choose a motif from `wave`, `weave`, `bloom`, `terrain`, `fold` or `none`. Placement controls which part of the page holds the artwork (`left`, `right` or `base`). Use `sans` or `serif` for titles, `dark` or `light` for the opening and an energy between 0 and 1 for scale and rhythm. Supply a dark ink and light paper together. A pair with insufficient contrast falls back to the theme. The engine draws editable shapes locally and saves the chosen arrangements under `meta.direction`.

### Editable illustrations and visual checks

On an illustrated agenda, give each point a short title and a concrete detail. For example, *“Dengarkan gitar akustik”, “Coba menenun kain”, “Tukar bibit tanaman”* produce three different drawings. A text-only brief keeps the page typographic. If a point has no suitable drawing or the captions would be too small, the composer keeps the text layout.

The planner can draw unfamiliar subjects in the same response. In a slide's optional `sketches` array, use a phrase from the visible copy as the subject. Keep the drawings in item order. Each uses 2–10 layers on a 100 × 100 grid. The four paint roles are `ink`, `paper`, `accent` and `tint`. The engine accepts only numeric geometry. Boxes and ovals take x, y, width and height. A polygon takes point pairs. A closed curve takes an initial point and one or more cubic segments.

```json
{
  "type": "cover",
  "heading": "Kelas layang-layang",
  "sketches": [{
    "subject": "layang-layang",
    "layers": [
      ["ink", "poly", 8, 35, 50, 4, 92, 35, 50, 86],
      ["accent", "poly", 50, 4, 92, 35, 50, 86],
      ["paper", "box", 19, 34, 62, 2]
    ]
  }]
}
```

An active Brand Kit supplies colors and fonts across artwork, captions and charts. Local contrast checks respect locked layers. A host using the render review can compare page arrangements and verify proposed ink or type size corrections with a second local render. Neither step needs an image generator.

### Kampanye

Choose **Kampanye** on the home screen for a free, local campaign template. Supply a short title, a key message, optional details and a closing line that starts with **CTA:**. Attach one optional PNG/JPEG product photo (up to 8 MiB). Example:

~~~text
Royal Amber
Marmer biru dengan aksen emas
Galeri Senayan · Sabtu, 12 Juni
CTA: Jadwalkan kunjungan
~~~

One workspace file contains a feed post, story, banner, A4 poster, three square carousel panels and three presentation slides. With no upload, the engine draws subject-inspired vectors. With a product, it fits the original photo without cropping. Choose an industry palette or a visual treatment, with default Brand Kit colors and type taking precedence.

**Edit kampanye** updates linked copy in one undo step, preserving hidden, locked and manually edited text. **ZIP kampanye** downloads ten native-size PNGs, an editable 16:9 presentation, the feed caption, the project and its local image assets. The campaign PowerPoint includes the three slide artboards only. Extract the complete archive before opening the project. Agents can use **kanvas_campaign** with **layout** set to **kit** and the same prompt as **brief**, or pass **headline**, **subhead**, **details**, **cta** and optionally **imageSrc** plus **imageAspect**.

### Product photography and catalogs

In **Referensi AI**, select **Pasang foto produk asli** after attaching a PNG/JPEG to place the product in all three opening layouts. The default **Acuan gaya saja** keeps the attachment off the canvas. Product mode keeps the original file in the workspace and uses reduced previews for Vision. The engine reserves a separate image slot without stretching or cropping. Use images no larger than 8 MiB and 32 megapixels.

Use **Katalog foto** in standalone Studio to create a 16:9 deck without AI. Attach 1–6 photographs. Enter a title, optionally one line per image in upload order, and an optional final call to action. Without item lines the file names supply the product names. Example:

~~~text
Pilihan Material
Calacatta Gold | Putih dengan aksen keemasan
Guci Black | Hitam dengan urat terang
CTA: Pilih sampel untuk ditinjau
~~~

Save the asset folder with the editable document when moving a project. PowerPoint embeds repeated originals once. **3 konsep** can remember one preferred arrangement for photos and another for illustration, scoped to the current workspace in this browser. A preference only affects clean candidates within four points on both visual rating and QA. It never changes the ratings. Choose **Lupakan favorit** to reset it.

### Art series and conversational edits

In **Poster instan**, use the series selector for the original editorial, scenic and print directions or the illustrated **Botani, Orbit, Bauhaus** set. Both use the current brief. The latter adds botanical prints, a ringed planet and modular geometric art. The illustrations are editable paths and shapes. Outline decks can also use these illustrations on the cover when the subject matches. In MCP, set the campaign layout to `explore` for the new poster series.

On the canvas choose **Revisi lokal** in the prompt bar. It operates on the active document without an AI provider. Type an Indonesian instruction, press Enter, and check the result in the canvas. Select the target layer first or specify a page and role.

| Try this prompt | Effect |
| --- | --- |
| Poster 2, ganti judul jadi “Ruang Rupa” lalu kecilkan judul 15% | Change the heading and size together. |
| Sedikit lagi | Repeat the last size adjustment by 5% on the same page. |
| Ganti teks “Mei” jadi “Juni” | Replace one exact, unique text layer on the active page. |
| Semua slide, ubah aksen jadi ungu | Recolor the accent across a deck. |
| Buat lebih elegan | Apply a dark palette and serif headline. Also try hangat, ceria or minimalis. |
| Ambil warna dari foto | Sample an attached PNG or JPEG locally and use it as the accent. |
| Coba versi Botani | Append a new artboard using the instant poster's current copy and image. |
| Tambahkan 3 konsep baru | Generate the other poster series where the copy fits. |
| Undo or Redo | Use the editor's existing history, one step per message. |

Local edits are rule-based and work on editable layers. They do not recalculate data or infer the meaning of an image. Multiple changes can be joined with “lalu”. A failed edit leaves the draft unchanged. Alternatives recompose the poster and leave the source intact. They do not copy arbitrary hand-added decorations. The saved file retains the edits. Follow-up context and undo history are session-only. Choose **Agen AI** for other requests.

### Standalone Local Chat (BYOK / Ollama)

Prefer chatting directly inside the local studio browser without configuring an external MCP client? Start the studio (`npx -y kanvas-studio`) and use the built-in **Floating Prompt Bar** at the bottom of the canvas:

- **1-click presets (`⚙`):** connect to **Ollama Lokal** (`http://localhost:11434/v1`, free & offline), **OpenRouter**, **OpenAI**, or any **Custom OpenAI-Compatible URL** + model name.
- **Direct access to all 23 `kanvas_*` tools:** streams progress live into a collapsible **Agent Progress Drawer** and updates the canvas in real time.
- **File attachments (`+`):** attach `.pdf`, `.xlsx`, `.csv`, `.png`, `.jpg`, or `.svg` files straight into the workspace so the agent can build A4 reports, run PDF Quick Edit, or place images immediately.
- **Local-only privacy & Hermes compatibility:** settings are stored locally in `<workspace>/_llm.json` (the server never returns raw API keys to the browser or prints them in logs). Inside **Hermes Desktop**, the Floating Prompt Bar is automatically hidden so it never duplicates Hermes's native chat panel.

---

## See it in action

### Home screen, Art Direction lenses & multi-brand Brand Kits
Pick an aesthetic direction (*Swiss Editorial*, *Luxury*, *Brutalist*, *Cinematic*, *Corporate*, *Experimental*, or *Auto*), manage reusable local **Brand Kits** (colors, fonts, logos, direction), resume recent work, or start from built-in/community templates.

![Kanvas Studio home screen with Art Direction selector, Brand Kits, and template gallery](assets/screenshot-home.png)

### Data-driven Presentations, native charts & Live Visual QA (`100/100`)
Generate structured multi-slide decks with editable native **Bar, Horizontal Bar, Line, Donut, Table, and Diagram** visuals — verified automatically by the **Visual QA engine** (0–100 score, whitespace, margins, contrast, hierarchy, and font discipline) both in the canvas toolbar and over MCP.

![Kanvas Studio data-driven investor slide with native bar chart and Live Visual QA 100/100 popover](assets/screenshot-dataviz-deck.png)

### Multi-format Campaigns, Smart Resize & Export (`.pptx`, `HTML/CSS`, `React`)
Turn one brief + Brand Kit into coordinated **IG Feed, IG Story, Carousel, A4 Poster, Web Banner, and YouTube Thumbnail** artboards, Smart Resize any artboard across aspect ratios, and export editable **PowerPoint (`.pptx`)**, **Flexbox HTML/CSS**, **React JSX**, **PDF**, **SVG**, or **PNG/JPG (`1×–4×`)**.

![Kanvas Studio multi-format Swiss Editorial campaign pack and upgraded Export menu showing PowerPoint PPTX, HTML/CSS, and React JSX](assets/screenshot-campaign.png)

### Live multi-artboard canvas, layers & Figma-style components
Every agent edit appears live with a moving cursor, work frame, and artboard scan. Reusable **components** keep repeated cards, stats, and buttons in sync while allowing per-copy overrides.

![Kanvas Studio multi-slide pitch deck canvas with layers and reusable components](assets/screenshot-canvas.png)

### Full visual editor with auto-layout, Google Fonts & 2,100+ icons
Jump into the canvas whenever you like — edit typography (any Google Font), solid/gradient fills, Figma-style auto-layout frames, vector paths (Pen tool), native charts/tables, and Lucide icons directly.

![Kanvas Studio visual editor showing auto-layout group selection and inspector panel](assets/screenshot-editor.png)

### Pin comments & send feedback back to your agent
Press **C**, click any spot on an artboard, leave a note, and click **Send to agent**. Your agent reads exact element IDs and coordinates via `kanvas_comments`, applies the edits, and resolves each pin with a reply.

![Kanvas Studio comment pins, resolved agent reply, and Comments toolbar drawer](assets/screenshot-comments.png)

---

## Design Intelligence

Most agent design tools produce repetitive, cookie-cutter slides because their skills hardcode a single gradient and fixed coordinates. Kanvas Studio includes an adaptive **Design Intelligence** engine (`kanvas_art_direction`) so agents choose aesthetics, proportional grids, typography, and composition from the user's actual brief and brand context:

- **7 open reference lenses (freely mixable, extensible via community JSON, never creative limits):**
  - **Swiss Editorial** — modular grids, crisp hairlines, asymmetric typography, paper/ink + 1 decisive signal color
  - **Luxury Minimalism** — refined serif display, tracked uppercase sans, generous 10–14% margins, quiet authority
  - **Neo-Brutalism** — raw monumental display type, thick solid borders, stark geometric blocks, high-voltage tension
  - **Cinematic** — atmospheric full-bleed visuals, dramatic scale contrast, whisper-quiet tracked captions
  - **Corporate Premium** — insight-first executive clarity, oversized tabular KPIs, disciplined structural rules
  - **Experimental** — sculptural vector `path` geometry, intentional diagonal/rotated tension, chromatic surprises
  - **Contemporary Product** — modern neo-grotesque type, varied-weight bento layouts, crisp Lucide line icons
- **Multi-Brand Brand Kit (`kanvas_brand`):** Save unlimited local brand identities (`<workspace>/brands/`) with colors, fonts, logos, reusable visual assets, voice, and guidelines — then weave them directly into art direction or apply them to designs with automatic contrast safety.
- **Autonomous Visual Quality Assurance (`kanvas_view`):** Renders PNGs with the exact same engine as the live canvas and produces a **Visual QA Score (0–100)**, per-artboard metrics (whitespace, margins, font count, type hierarchy ratio), multi-point & worst-case gradient WCAG contrast checks, near-miss alignment detection, overlap/overflow checks, and Brand Kit font consistency checks so agents self-correct before finishing.

---

## Key features

- **P0 — Design Intelligence, Brand Kit & Visual QA:** Adaptive art direction (`kanvas_art_direction`), multi-brand local Brand Kits (`kanvas_brand`), and quantitative Visual QA (`kanvas_view` with QA Score 0–100 and per-artboard metrics).
- **P1 — Marketing Automation & Smart Resize:** Generate coordinated multi-format campaign sets and swipeable carousels from one brief (`kanvas_campaign`), or Smart Resize any artboard across aspect ratios with automatic stack reflow (`kanvas_resize`).
- **P1 — Presentation Engine + Editable `.pptx` Export:** Build non-monotonous research/data-driven decks with speaker notes (`kanvas_presentation`) and export zero-dependency **editable PowerPoint (`.pptx`)** files (`kanvas_export { format: "pptx" }`) with real text boxes, shapes, gradients, vector paths, embedded images, and presenter notes.
- **P1 — Native Data Visualization:** Insert editable `bar`, `hbar`, `line`, `donut`, `table`, and `diagram` primitives (`kanvas_dataviz`) built from standard Kanvas Studio vectors, groups, and text.
- **P2 — Design-to-Code:** Export artboards to clean semantic **HTML/CSS**, **React (JSX + CSS)**, or **Tailwind** markup (`kanvas_to_code`) mapping auto-layout groups to genuine Flexbox.
- **P2 — Reusable Asset Library & Community Ecosystem:** Searchable local asset library (`kanvas_assets`) for images and SVG marks, plus pure-JSON community templates, aesthetic directions, and workflows (`kanvas_community`, [docs/COMMUNITY.md](docs/COMMUNITY.md)).
- **Live visual canvas:** Agent cursor choreography, Pen vector tool, Figma-style auto-layout (`tata`) & reusable components, 2,100+ bundled Lucide icons, any Google Font, canvas comment pins, and one-click export (`PNG`/`JPG` `1×–4×`, `SVG`, multi-page `PDF`, editable `PPTX`, `.kanvas.json`).
- **100% free & local-first:** MIT licensed, zero runtime npm dependencies, zero Python dependencies, no accounts, no paywalls, no telemetry.

---

### New in v0.4.0

- **Chat-first document bridge:** use `kanvas_document` for PDF, XLSX, and CSV files in the workspace. Standalone Home also has one **Impor PDF / Excel** action. XLSX/CSV can become an editable A4 report draft; Hybrid PDF reopens its embedded Kanvas design. External PDF Quick Edit uses a locked raster background and auto-fitted text overlays; it does not reconstruct editable PDF text or run OCR.
- **Smart Presentation:** when the layout is not specified, a structured numerical series can become a chart, steps a diagram, and comparisons a table or KPI callout. Narrative slides keep an editorial layout instead of receiving a chart by default.
- **Faster iteration:** use `kanvas_guide {topic:"quick"}`, `kanvas_read {mode:"summary"}`, `kanvas_view {mode:"fast_qa"}` for estimated checks or `mode:"qa_only"` for browser QA without PNGs. Inspect rendered PNGs before export. `kanvas_edit {auto_heal:true}` is opt-in.

## Requirements

- **Node.js 18+**
- **Google Chrome or Microsoft Edge** (used locally in headless mode for PNG/JPG/PDF rendering and Visual QA via `kanvas_view`, `kanvas_export`, and `kanvas render`; `.pptx` and code export require no browser)
- **External PDF Quick Edit only:** Windows.Data.Pdf on Windows, or local Poppler (`pdfinfo` + `pdftoppm` on Linux/macOS/Windows). `pdftotext` is optional for extracting a text layer. Hybrid PDF import needs neither renderer.

## Use inside Hermes Desktop

Kanvas Studio ships as a **Portable Agent Plugin (`plugin.json` + `mcp.json` + `skills/` + `desktop/plugin.js`)**, so Hermes automatically wires up the **Desktop canvas tab**, all **23 `kanvas_*` MCP tools**, and the **`kanvas-studio` skill** on Windows, macOS, and Linux — with zero Python dependencies and zero npm runtime dependencies.

Install from the [Quick Start](#quick-start) above, or from the Hermes plugin catalog once listed:

```bash
hermes plugins install kanvas-studio
```

- Open the canvas from **Kanvas Studio** in the sidebar, the **Kanvas** button in the status bar, the command palette, or **Ctrl+Shift+K**.
- Closing the tab never disables the plugin — and as soon as your agent calls a Kanvas tool, the canvas tab opens automatically.
- Designs, Brand Kits, Asset Library, and Community extensions live locally in Hermes's plugin data folder (`plugin-files/data/kanvas-studio`), shared automatically between the Desktop tab and the MCP server.

#### Local development install (Windows, macOS, Linux)

```bash
git clone https://github.com/ranggaoscar/kanvas-studio
cd kanvas-studio

# Check environment (Node, Chrome/Edge, workspace):
node bin/kanvas.js doctor

# Windows (PowerShell):
powershell -ExecutionPolicy Bypass -File .\install.ps1

# macOS / Linux:
bash ./install.sh
```

Then reload plugins in Hermes Desktop (`Ctrl+K` / `Cmd+K` → **Reload desktop plugins**).

---

## Use locally without Hermes (MCP)

The [Quick Start](#quick-start) covers the `npx` path for Claude Code, Codex, Cursor, and Windsurf. Use this section only when you want a local checkout or need the full CLI.

### Work from a clone (optional)

Clone only if you want to modify the engine, run the test suite, or render from the terminal:

```bash
git clone https://github.com/ranggaoscar/kanvas-studio
cd kanvas-studio
npm install          # dev dependencies only; there are no runtime dependencies

node bin/kanvas.js doctor
node bin/kanvas.js init-mcp
node bin/kanvas.js                                   # open the studio (http://127.0.0.1:4848)
node bin/kanvas.js render design.kanvas.json          # render + Visual QA
node bin/kanvas.js render design.kanvas.json --format pptx
```

> **Note:** `npx -y github:ranggaoscar/kanvas-studio mcp` (a Git URL) is blocked by npm 12+ / Node 24+ (`EALLOWGIT`) unless you pass `--allow-git=root`. Use the published `kanvas-studio` package or `node /path/to/kanvas-studio/bin/kanvas.js mcp` instead.

Then ask your agent:

> *"Build a 6-slide Q4 investor presentation with a Swiss Editorial aesthetic, include a revenue bar chart and KPI table, check it with Visual QA, and export an editable PowerPoint (.pptx)."*

The studio opens at `http://127.0.0.1:4848` (designs, Brand Kits, Asset Library, and Community extensions live in `~/KanvasStudio` by default, configurable via `KANVAS_HOME`).

---

## Agent MCP tools

| Tool | Area | What it does |
|---|---|---|
| `kanvas_guide` | Core | Quick start or targeted schema, edit, design, and Brand Kit topics; full reference available |
| `kanvas_status` | Core | Active workspace, open design, user selection (`terpilih`), open comments, Brand Kits, assets, community counts |
| `kanvas_art_direction` | **P0** | Contextual Art Direction Brief (aesthetic lens, proportional grid, type scale, palette, Brand Kit & community lenses) |
| `kanvas_brand` | **P0** | Multi-brand Brand Kit manager (`list`, `get`, `save`, `set_default`, `import_asset`, `apply`, `delete`) |
| `kanvas_view` | **P0** | Browser QA with PNGs (`full`) or without (`qa_only`); estimated structural checks (`fast_qa`) |
| `kanvas_campaign` | **P1** | Marketing Automation: one brief → multi-format campaign pack & swipeable carousel |
| `kanvas_resize` | **P1** | Smart Resize across aspect ratios with automatic margin, type scale, and stack reflow |
| `kanvas_presentation` | **P1** | Smart Presentation: data-aware layouts, editable visuals, and speaker notes |
| `kanvas_dataviz` | **P1** | Native editable `bar`, `hbar`, `line`, `donut`, `table`, and `diagram` elements |
| `kanvas_document` | **P1** | Import spreadsheets/PDFs, create report drafts, or export XLSX in the workspace |
| `kanvas_export` | **P1** | Export PNG, JPG, SVG, Hybrid PDF, editable PPTX, XLSX, or portable Kanvas design |
| `kanvas_to_code` | **P2** | Design-to-Code: semantic `html`, `react` (JSX + CSS), or `tailwind` with Flexbox auto-layout mapping |
| `kanvas_assets` | **P2** | Reusable local Asset Library (`list`, `get`, `import`, `save_svg`, `delete`) |
| `kanvas_community` | **P2** | Pure-JSON Community Ecosystem (`list`, `save_template`, `save_direction`, `save_workflow`, `get_workflow`, `delete`) |
| `kanvas_create` | Core | Create a new design from preset, custom size, built-in/community template, or Brand Kit |
| `kanvas_read` | Core | Read a summary, selected artboards/elements, or full design JSON |
| `kanvas_edit` | Core | Atomic edits: add / update / delete / reorder / group / ungroup / make component / detach |
| `kanvas_templates` | Core | List built-in and community starter templates |
| `kanvas_icons` | Core | Search 2,100+ bundled Lucide line icons |
| `kanvas_import_image` | Core | Copy a local image into the workspace `gambar/` folder |
| `kanvas_comments` | Core | Read user-pinned comments (artboard, coordinates, target element) |
| `kanvas_resolve_comment` | Core | Resolve comment(s) with a short reply displayed on the pin |
| `kanvas_open` | Core | Open the studio UI in the default browser |

Full document & operation spec: [docs/FORMAT.md](docs/FORMAT.md).

---

## Roadmap

The v0.3.0 foundation remains available. **v0.4.0** adds faster QA and partial document reads, structured design blueprints, A4 admin reports, Document Bridge, and Smart Presentation. See [the changelog](CHANGELOG.md) for release details.

| Priority | Feature | Focus | Status |
|---|---|---|---|
| **P0** | **Design Intelligence** | Adaptive art direction, proportional grids, typographic craft, 7 mixable aesthetic lenses | **Shipped (v0.3.0)** |
| **P0** | **Brand Kit** | Multi-brand local storage (colors, fonts, logos, assets, guidelines) + contrast-safe apply + UI drawer | **Shipped (v0.3.0)** |
| **P0** | **Visual Quality Assurance** | QA Score (0–100), metrics, multi-point/gradient contrast, margins, hierarchy, alignment, live UI badge | **Shipped (v0.3.0)** |
| **P1** | **Marketing Automation** | One brief → coordinated multi-format campaign pack & swipeable carousel | **Shipped (v0.3.0)** |
| **P1** | **Smart Resize** | Automatic cross-aspect-ratio layout recomposition & horizontal→vertical stack reflow | **Shipped (v0.3.0)** |
| **P1** | **Presentation Engine** | Structured decks with zero-dependency **editable `.pptx` export** & speaker notes | **Shipped (v0.3.0)** |
| **P1** | **Data Visualization** | Native editable `bar`, `hbar`, `line`, `donut`, `table`, and `diagram` primitives | **Shipped (v0.3.0)** |
| **P2** | **Design-to-Code** | Semantic HTML/CSS, React (JSX + CSS), and Tailwind export with Flexbox mapping | **Shipped (v0.3.0)** |
| **P2** | **Asset Library** | Reusable local library for images, SVGs, logos, and vector marks | **Shipped (v0.3.0)** |
| **P2** | **Community Ecosystem** | Pure-JSON community templates, aesthetic directions, and workflows | **Shipped (v0.3.0)** |
| **P2** | **Easy Installation** | `npx -y kanvas-studio mcp` quickstart, `kanvas doctor`, `kanvas init-mcp`, `install.sh` / `install.ps1`, npm package | **Shipped (v0.4.1)** |

---

## Edit on the canvas yourself

With **Agent animation** enabled, the editor highlights known edit targets while work is in progress. A short sweep marks changed layers when the result arrives. For a single-line change inside a paragraph, the highlight follows the edited line. No target means no speculative page scan. The overlay stays out of thumbnails and exports. Switch it off in the footer or use reduced motion for static feedback.

| Action | Shortcut / How |
|---|---|
| Tools | `V` Select · `H` / `Space` Pan · `T` Text · `R` Rectangle · `O` Ellipse · `P` Pen · `I` Icons · `C` Comment |
| Pen tool | Click = corner point · Drag = Bezier curve · Click first point = close · `Enter`/`Esc` = finish · Double-click vector = edit points (`Alt` breaks handles, `Delete` removes point) |
| Groups & components | `Ctrl+G` Group · `Ctrl+Shift+G` Ungroup · `Ctrl+Alt+K` Make component · Click = group, click again = child, `Ctrl+Click` = direct select |
| Zoom & view | `Ctrl+Scroll` Zoom · `Shift+1` Fit all · `Shift+2` Fit active artboard · `Ctrl+.` Focus mode |
| Edit | Drag with smart guides (`Alt` disables snap) · `Shift` locks aspect ratio · Double-click text to edit · `Ctrl+D`, `Ctrl+C`/`V`, `Delete`, arrow keys |
| Comments | Press `C` → click a spot → post note → open **Comments** in the toolbar → **Send to agent** |

---

## Privacy, security & disclosures

- **Local-only server:** The local studio binds strictly to `127.0.0.1`, checks `Host` and `Origin`, and requires the `X-Kanvas: 1` header so third-party websites cannot call the local API.
- **No accounts, no paywalls, no telemetry:** Designs, Brand Kits, Asset Library, and Community extensions stay on your machine. Nothing is uploaded to any cloud service.
- **Pure-JSON extensions:** Community templates, aesthetic directions, and workflows are schema-validated JSON data only — zero arbitrary code execution.
- **Network use:** Only Google Fonts stylesheets/font files are fetched when rendering designs (plus any external public `https://` image URL you explicitly add to a design).
- **Local subprocesses:** Headless Chrome or Microsoft Edge is launched on demand only for `kanvas_view`, `kanvas_export` (`png`/`jpg`/`pdf`), and `kanvas render`, with a **minimal environment** (`envMinimal()`) so Hermes API keys, `GH_TOKEN`, and other host secrets are never passed to child processes. In headless render mode, external image URLs are restricted to public `https://` hosts (private, loopback, and cloud-metadata addresses are refused).
- **File access:** Studio HTTP APIs, Brand Kits (`brands/`), Asset Library (`assets-library/`), and Community extensions (`community/`) are confined strictly to the active workspace folder (`~/KanvasStudio` standalone, or Hermes's `plugin-files/data/kanvas-studio` inside Hermes Desktop). `kanvas_import_image`, `kanvas_brand (import_asset)`, `kanvas_assets (import)`, `kanvas_export`, and `kanvas_to_code` (when `folder` is given) read/write only paths explicitly passed in tool calls.

---

## Repository layout

| Path | Purpose |
|---|---|
| `plugin.json`, `mcp.json` | Portable Agent Plugins v1 manifest + local stdio MCP server declaration for Hermes |
| `desktop/plugin.js` | Canvas UI, renderer (Canvas 2D, SVG, PDF), auto-layout, components, pen tool, and comments — shared by Hermes Desktop **and** the local web app |
| `app/` | Local browser host adapter (`host.js`, `main.js`), headless render entry (`render.html`), Visual QA linter (`lint.js`), and prebuilt `dist/` assets |
| `server/` | Local studio HTTP server (`studio.js`), MCP stdio server (`mcp.js`), Design Intelligence (`design-intelligence.js`), Brand Kit (`brand.js`), layout resolver (`layout.js`), Smart Resize (`resize.js`), Marketing Automation (`campaign.js`), Data Viz (`dataviz.js`), Presentation Engine (`presentation.js`), editable PPTX exporter (`pptx.js`), Design-to-Code (`codegen.js`), Asset Library (`assets.js`), Community Ecosystem (`community.js`), atomic edit ops (`ops.js`, `komponen.js`, `pena.js`), workspace manager (`ruang.js`), and headless renderer (`render.js`) |
| `bin/kanvas.js` | Cross-platform CLI (`kanvas`, `kanvas mcp`, `kanvas render`, `kanvas doctor`, `kanvas init-mcp`) |
| `install.ps1`, `install.sh` | Local Hermes Desktop dev installers for Windows and macOS/Linux |
| `skills/kanvas-studio/` | Agent skill (`SKILL.md`, `kanvas_cek.py`, Design Intelligence & QA references) |
| `templates/` | 6 built-in `.kanvas.json` starter templates (generated by `scripts/template.js`) |
| `docs/` | Format spec ([FORMAT.md](docs/FORMAT.md)), product roadmap ([ROADMAP.md](docs/ROADMAP.md)), and community guide ([COMMUNITY.md](docs/COMMUNITY.md)) |
| `test/` | Automated regression & integration test suite (`npm test`) |

> The `.kanvas.json` file format keeps its original Indonesian schema keys (`teks`, `ukuran`, `warna`, `kotak`, `grup`, …) for backward compatibility; all keys are documented in [docs/FORMAT.md](docs/FORMAT.md) and served to agents via `kanvas_guide`.

---

## Development & Contributing

```bash
npm ci                         # install the locked development tools
node scripts/template.js       # regenerate templates/*.kanvas.json
npm run build                  # build app/dist/kanvas.js, ikon.json, template.json
npm test                       # run full test suite (P0/P1/P2, studio security, MCP, 2,100+ icons)
npm run release:check          # build, test, pack and verify an isolated offline install
hermes plugins validate .      # run Hermes catalog admission checks
```

The release check writes `_uji/release/kanvas-studio-<version>.tgz` and prints its SHA-512 integrity value. It starts the installed MCP server and checks a ten-page campaign and its three-slide PowerPoint export. It runs without AI credits or registry publication. Commit the generated `app/dist` files with their source. CI checks that a rebuild leaves them unchanged.

Contributions of code, templates, aesthetic directions, workflows, QA checks, and documentation are welcome! See [CONTRIBUTING.md](CONTRIBUTING.md), [docs/COMMUNITY.md](docs/COMMUNITY.md), and [CHANGELOG.md](CHANGELOG.md).

---

## Support Kanvas Studio

Kanvas Studio is **100% free, open-source (MIT), and local-first** — there is **no paywall, no subscription, and no gated "Pro" version**, and there never will be. Every capability built into Kanvas Studio belongs to the community.

If Kanvas Studio saves you hours of design work or powers your AI agent workflows, you can support ongoing development voluntarily via GitHub Sponsors:

[![GitHub Sponsors](https://img.shields.io/badge/Sponsor-Kanvas%20Studio-ea4aaa?logo=githubsponsors)](https://github.com/sponsors/ranggaoscar)

## License

MIT — see [LICENSE](LICENSE). Bundled icons are from [Lucide](https://lucide.dev) (ISC License, © Lucide Icons and Contributors).
