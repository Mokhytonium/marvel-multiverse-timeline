# Marvel Multiverse Timeline

An ultra-minimal, light-mode **2D horizontal swimlane map** of the Marvel Multiverse — engineered with pure **HTML/CSS and SVG** (zero 3D/WebGL overhead) for crisp, fast 60 FPS exploration inspired by Swiss transit diagrams and Linear/Apple design clarity.

Explore **123 movies, series, specials, and one-shots**, **66 time & multiverse travel events**, **79 direct prerequisite chains**, and **559 curated characters** across Earth rails and outside-time realms — all driven by four validated CSV files.

![React](https://img.shields.io/badge/React-18.3-18181B?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-18181B?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-5.4-18181B?style=flat-square&logo=vite&logoColor=646CFF)
![Pure SVG](https://img.shields.io/badge/Rendering-HTML%2FCSS%20%2B%20SVG-2563EB?style=flat-square)
![Bundle](https://img.shields.io/badge/Bundle-~96%20kB%20gzip-059669?style=flat-square)

---

## Highlights & Features

### 1. Pure Horizontal-Only Swimlane Canvas
- **All realities visible at a single glance** with **strictly horizontal scrolling** (`overflow-y: hidden`) — lane heights adapt automatically to your viewport via `ResizeObserver`.
- **Rank-based chronological rhythm** ordered by `chronological_order` (`1..123`) so 1942–2008 never stretches into an empty desert and 2021–2026 is never crushed together.
- **Smooth navigation:** Mouse wheel pans horizontally, Shift+wheel pans horizontally, and click-and-drag pans freely across the canvas.
- **Era Jump Strip:** Quick pills (`1940s`, `2008`, `2012`, `2018`, `2021`, `2024`, `2026`) glide smoothly straight to each era.
- **Subtle Saga & Phase Bands:** Delicate top-edge ruler bands distinguish contiguous runs of **Infinity Saga (P1–P3)** and **Multiverse Saga (P4–P6)** without cluttering the canvas.
- **Adaptive Card Density:** Displays crisp `2:3` vertical poster cards on taller displays and automatically transitions to sleek horizontal poster-chip cards on compact screens or when minor Earths are expanded.

### 2. Distinct Outside-Time Zones
Rather than forcing non-linear stories onto a fake calendar year, outside-time realms sit as **two separate, pinned horizontal bands** above the Earth rails:
- **TVA (`OUTSIDE TIME`):** Soft amber-orange band (`#FFF7ED`, border `#FDBA74`, label `#C2410C`).
- **The Void (`END OF TIME`):** Quiet cool slate-gray band (`#F1F5F9`, border `#CBD5E1`, label `#475569`) displaying linked `In Void` reference cards (`Loki (Season 1)`, `Deadpool & Wolverine`).

### 3. Core vs. Minor Earths Hierarchy
- **Default view:** Shows the 5 major Earth rails (`Earth-616` trunk, `Earth-10005`, `Earth-96283`, `Earth-120703`, `Earth-688`) alongside `TVA` and `The Void`.
- **`Show minor Earths` toggle:** Cleanly reveals 7 additional secondary Earth rails (`Earth-10005 (Rev.)`, `Earth-92131`, `Earth-828`, `Earth-86445`, `Earth-19859`, `Multiverse`, `Earth-89521`). Minor rails referenced by search results or selected characters auto-reveal so nothing is ever hidden.

### 4. Animated Connection Focus Map & Full Watch Chain
Click any title that has travel events or direct prerequisites to open the single-glance **Connection Focus Map**:
- Places the selected title in the center and smoothly glides connected movies/realms inward around it:
  - **Left:** Incoming origins & direct prerequisites
  - **Right:** Outgoing destinations
  - **Top:** TVA connections
  - **Bottom:** The Void, Battleworld, and local temporal loops
- Animated SVG Bezier curves with moving directional pulse dots clarify exact travel direction (`origin → destination`).
- Click any connected movie node to smoothly re-center the graph around it and hop effortlessly across the multiverse.
- **`Full Chain (N)`** computes the complete recursive prerequisite watch order (BFS over `marvel_prerequisites.csv`), highlighting **Direct** must-watch prerequisites in emerald green versus earlier background titles.

### 5. Single-Screen `Fit All` Overview Mode
- Click **`Fit All`** in the top bar to smoothly compress all 123 stories into **one zero-scroll screen** rendered as crisp circular Swiss transit-map station dots (dark filled = movie, outlined = series, blue = multiverse hub, amber = time travel, orange = TVA, slate = Void).
- Staggered collision-free micro-labels identify key landmark hubs (`Iron Man`, `Avengers`, `Infinity War`, `Endgame`, `Loki S1/S2`, `No Way Home`, `MoM`, `Doomsday`, `Logan`, `SM 3`, `TASM 2`, `Venom 1–3`, etc.).
- Instant floating **poster preview tooltip** shows full title, year, Earth, jump count, and direct prerequisites on hover.
- Dedicated **`Lines: Bold` / `Lines: Dim`** toggle highlights every travel route across the entire multiverse, with an optional **`+ Prereqs` / `Prereqs: On`** sub-toggle to reveal green prerequisite arcs simultaneously.

### 6. Full Character Search, Command Palette & Stepper
- Powered by `marvel_characters.csv` (**559 unique characters across all 123 titles**).
- **`Ctrl+K` / `Cmd+K` / `/`** opens a Spotlight-style Command Palette to jump directly to any movie, series, Earth, or character.
- Typing a query or picking a character dims all unrelated titles (`opacity: 0.1`, grayscale), smoothly glides to the first match with a pulsing focus ring, and opens a **horizontal match stepper** (`<` `>` arrows + `1 / N` counter) for effortless stepping through every appearance.
- Press **`Enter`** to jump to the next match and **`Shift+Enter`** to step back.

### 7. Slide-Over Detail Drawer & Restrained Filters
- Pure white right slide-over panel with larger poster (plus graceful typographic fallback for missing/failed posters like `Wonder Man (Season 1)`), official/estimated date certainty badge, studio/saga/phase metadata, **`Must-Watch Before This (N)`** prerequisite jump list, reality pills, structured travel events with clickable traveler pills, and same-Earth prev/next links.
- Single compact **`Filters`** popover supporting **Saga**, **Phase**, **Type**, **Studio**, **Canon Status**, and **Travel Type**.
- Persistent, collapsible bottom-right **`Arrow Guide`** plus a collapsed **`?`** legend popover in the top bar.

---

## Visual Arrow System

| Style | Color | Meaning |
|---|---|---|
| Solid line + arrow | `#2563EB` (Blue) | Multiverse travel across realities |
| Dashed line + arrow | `#D97706` (Amber) | Time travel along the same rail |
| Thick blue + dashed amber | `#2563EB` / `#D97706` | Combined time + multiverse travel |
| Dotted line + arrow | `#7C3AED` (Violet) | Post-credits travel event |
| Dashed emerald + arrow | `#059669` (Green) | Direct must-watch prerequisite |
| Hollow terminal ring (`○`) | Matches route | Drops to a visible Earth rail with no film in that exact year |
| Stacked pill label (`→ Earth-838`) | Matches route | Off-map / hidden reality destination (shown on focus only, zero overlap) |

---

## Data Architecture (4 Validated CSV Files)

All data is bundled directly from root-level CSV files using Vite `?raw` imports and parsed via PapaParse:

| File | Rows | Columns | Purpose |
|---|---:|---:|---|
| `marvel_timeline_web.csv` | 123 | 21 | Master catalog: chronological order, metadata, Earth rails, travel flags, poster URLs |
| `marvel_travel_events.csv` | 66 | 10 | Time & multiverse travel events with origin/destination Earths, years, methods, travelers |
| `marvel_prerequisites.csv` | 123 | 6 | Direct, essential must-watch prerequisites (79 titles with ≥1 prereq, 0 chronology inversions) |
| `marvel_characters.csv` | 123 | 4 | Curated character catalog (559 unique characters) powering search & character stepping |

> **Poster note:** 122 of 123 entries include verified Wikimedia poster URLs loaded lazily with `loading="lazy"`, `decoding="async"`, and `referrerPolicy="no-referrer"`. `Wonder Man (Season 1)` (`mcu-dplus-wm-001`) renders a clean typographic fallback card.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` / `Cmd + K` / `/` | Open Quick-Search Command Palette |
| `Enter` (while searching) | Smoothly jump to the **next** matching title |
| `Shift + Enter` (while searching) | Smoothly jump to the **previous** matching title |
| `↑` / `↓` (in Command Palette) | Navigate search results |
| `Escape` | Close Command Palette, Connection Focus Map, Detail Drawer, or popovers |
| `Shift + Wheel` / Mouse Wheel | Pan horizontally across the timeline |

---

## Getting Started

### Prerequisites
- **Node.js** `18+`
- **npm** `9+`

### Installation

```bash
git clone https://github.com/Mokhytonium/marvel-multiverse-timeline.git
cd marvel-multiverse-timeline
npm install
```

### Available Scripts

```bash
npm run dev       # Start Vite dev server at http://127.0.0.1:5173
npm run build     # Type-check with tsc and build production bundle to dist/
npm run preview   # Preview the production build locally at http://127.0.0.1:4173
npm run validate  # Run schema, foreign-key, travel flag, and poster integrity checks
```

---

## Project Structure

```text
├── marvel_timeline_web.csv       # 123 media entries (master dataset)
├── marvel_travel_events.csv      # 66 time & multiverse travel events
├── marvel_prerequisites.csv      # 123 entries with direct must-watch prerequisites
├── marvel_characters.csv         # 123 entries with 559 unique characters
├── scripts/
│   └── validate-data.mjs         # Automated CSV schema & FK integrity validator
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── main.tsx
    ├── App.tsx                   # App state orchestration, search stepper, shortcuts
    ├── store.ts                  # Zustand UI store (filters, overview, focus)
    ├── index.css                 # Pure light-mode Swiss transit design system
    ├── data/
    │   ├── types.ts              # Strict TypeScript interfaces
    │   └── loadData.ts           # CSV loader, normalizer, and relational lookup maps
    ├── lib/
    │   ├── format.ts             # Display formatters for Earths, years, sagas, titles
    │   └── timelineLayout.ts     # Adaptive 2D swimlane layout & strict SVG arc routing
    └── components/
        ├── TopBar.tsx            # Sticky header, search, Filters, Fit All, Bold Lines
        ├── EraJumpStrip.tsx      # Quick era jump pills & active character chip
        ├── TimelineCanvas.tsx    # Sticky sidebar, ruler, Saga bands, lanes & tooltips
        ├── PosterCard.tsx        # Vertical / compact / circular overview dot modes
        ├── TravelArcsLayer.tsx   # Pure SVG travel & prerequisite arcs layer
        ├── ConnectionFocusMap.tsx# Single-glance constellation modal & Full Watch Chain
        ├── ConnectionNavigator.tsx# Bottom pill bar for gliding to connected movies
        ├── SearchStepper.tsx     # Horizontal Prev/Next match stepper bar
        ├── CommandPalette.tsx    # Ctrl+K / "/" Spotlight quick-search modal
        ├── OverviewTooltip.tsx   # Instant poster preview tooltip for Fit All mode
        ├── CornerLegend.tsx      # Collapsible bottom-right Arrow Guide
        └── DetailDrawer.tsx      # Pure white slide-over detail & prerequisite panel
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| UI Framework | React 18 + TypeScript 5.6 |
| Build Tool | Vite 5.4 |
| State Management | Zustand 4.5 |
| CSV Parsing | PapaParse 5.4 |
| Icons | Lucide React |
| Typography | Space Grotesk + Manrope (`@fontsource-variable`) |
| Graphics | Pure HTML/CSS + inline SVG (zero WebGL / Three.js) |

---

## Disclaimer

This is an unofficial, fan-made visualization project created for educational and exploration purposes. Marvel characters, titles, and poster artwork are the property of their respective copyright holders (Marvel Studios / The Walt Disney Company, Sony Pictures, and 20th Century Studios).
