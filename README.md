# Marvel Multiverse Watchlist & Timeline

**[Live Demo → mokhytonium.github.io/marvel-multiverse-timeline](https://mokhytonium.github.io/marvel-multiverse-timeline/)**

A minimal, Swiss-styled **Marvel Watchlist** paired with an interactive **2D horizontal multiverse timeline** — built with pure **HTML/CSS and SVG** (zero 3D/WebGL overhead) for crisp, fast 60 FPS tracking and exploration in both **Light** and **Dark** mode.

Track **122 movies, series, specials, and one-shots**, **65 time & multiverse travel events**, **79 direct prerequisite chains**, and **554 curated characters** across Earth rails and outside-time realms — all stored locally in your browser and driven by four validated CSV datasets.

![React](https://img.shields.io/badge/React-18.3-18181B?style=flat-square&logo=react&logoColor=61DAFB)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-18181B?style=flat-square&logo=typescript&logoColor=3178C6)
![Vite](https://img.shields.io/badge/Vite-5.4-18181B?style=flat-square&logo=vite&logoColor=646CFF)
![Pure SVG](https://img.shields.io/badge/Rendering-HTML%2FCSS%20%2B%20SVG-2563EB?style=flat-square)
![Bundle](https://img.shields.io/badge/Bundle-~110%20kB%20gzip-059669?style=flat-square)
![License: MIT](https://img.shields.io/badge/License-MIT-0EA5E9?style=flat-square)

---

## Promo Video



https://github.com/user-attachments/assets/97e35a99-fa7c-441a-a123-875e61398162



---

## Screenshots

### Watchlist — Light Mode (Poster Grid & Smart Recommendations)
![Primary Watchlist view in Swiss light mode with editorial progress header, Smart Hybrid Recommendations, CSV backup, notification bell, and 2:3 poster grid](img/watchlist-light.png)

### Watchlist — List / Diary View
![Watchlist compact list view with inline 1-5 star ratings, watched dates, runtimes, and quick actions](img/watchlist-list-view.png)

### Watchlist — Dark Mode
![Primary Watchlist view in Dark Mode](img/watchlist-dark.png)

### Timeline Swimlanes — Light & Dark Mode
![Horizontal swimlane timeline in light mode showing TVA, The Void, and Earth rails](img/timeline-light.png)
![Horizontal swimlane timeline in dark mode showing TVA, The Void, and Earth rails](img/timeline-dark.png)

### Fit All Overview (All 14 Realities, Bold Travel + Prerequisite Arcs)
![Fit All single-screen overview with circular transit dots, bold travel lines, and green prerequisite arcs](img/overview-fit-all.png)

### Animated Connection Focus Map
![Connection Focus Map displaying Doctor Strange in the Multiverse of Madness with green prerequisite nodes and travel arcs](img/connection-focus-map.png)

---

## Highlights & Features

### 0. Watchlist-First Tracker (Default View)
- **Editorial Swiss header:** Flat monochrome progress readout (`%`, watched count, hours watched/total, average rating, queued, saved) with a razor-thin `2px` progress rail.
- **Smart Hybrid Recommendations (`Recommended for you`):** Personalized, explainable picks ranked from your **watched history**, **watched dates**, **queue**, **favorites**, and **1–5★ ratings** (including negative weight for low ratings), combining TF-IDF character similarity, attribute affinity, sequel continuation, queue-unlock boosts, and MMR diversity — with a persistent **`More`** button that keeps your spot across tab switches.
- **Rating Reminders & Notification Bell:** Inline **`ToastBar`** prompts let you rate newly watched titles immediately, while the persistent top-bar **`NotificationBell`** tracks unrated watched titles and unlocked queued items with an unread badge.
- **Full CSV Export & Import:** One-click **`Export CSV`** / **`Import CSV`** backup of all 122 titles (watched status, watched dates, queue, favorites, ratings, and personal notes) powered by PapaParse.
- **Poster Grid & List views:** Toggle between a crisp `2:3` poster grid and a compact diary list with inline 1–5 star ratings.
- **3-status local tracking:** Mark titles as **Watched**, add to **Queue**, or **Save** (favorite), plus automatic watched-date logging and personal notes/reviews in the detail drawer — all persisted locally in `localStorage`.
- **Search, filter & sort:** Filter by Saga, Type, or Earth; sort by Story Order, Release Year, Rating, Runtime, or A–Z.
- **Seamless Timeline switch:** Jump from any watchlist title straight to its exact spot on the 2D multiverse timeline.

### 1. Pure Horizontal-Only Swimlane Canvas
- **All realities visible at a single glance** with **strictly horizontal scrolling** (`overflow-y: hidden`) — lane heights adapt automatically to your viewport via `ResizeObserver`.
- **Rank-based chronological rhythm** ordered by `chronological_order` (`1..122`) so 1942–2008 never stretches into an empty desert and 2021–2026 is never crushed together.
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
- Click **`Fit All`** in the top bar to smoothly compress all 122 stories into **one zero-scroll screen** rendered as crisp circular Swiss transit-map station dots (dark filled = movie, outlined = series, blue = multiverse hub, amber = time travel, orange = TVA, slate = Void).
- Staggered collision-free micro-labels identify key landmark hubs (`Iron Man`, `Avengers`, `Infinity War`, `Endgame`, `Loki S1/S2`, `No Way Home`, `MoM`, `Doomsday`, `Logan`, `SM 3`, `TASM 2`, `Venom 1–3`, etc.).
- Instant floating **poster preview tooltip** shows full title, year, Earth, jump count, and direct prerequisites on hover.
- Dedicated **`Lines: Bold` / `Lines: Dim`** toggle highlights every travel route across the entire multiverse, with an optional **`+ Prereqs` / `Prereqs: On`** sub-toggle to reveal green prerequisite arcs simultaneously.

### 6. Full Character Search, Command Palette & Stepper
- Powered by `marvel_characters.csv` (**554 unique characters across all 122 titles**).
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
| `marvel_timeline_web.csv` | 122 | 21 | Master catalog: chronological order, metadata, Earth rails, travel flags, poster URLs |
| `marvel_travel_events.csv` | 65 | 10 | Time & multiverse travel events with origin/destination Earths, years, methods, travelers |
| `marvel_prerequisites.csv` | 122 | 6 | Direct, essential must-watch prerequisites (79 titles with ≥1 prereq, 0 chronology inversions) |
| `marvel_characters.csv` | 122 | 4 | Curated character catalog (554 unique characters) powering search & character stepping |

> **Poster note:** 121 of 122 entries include verified Wikimedia poster URLs loaded lazily with `loading="lazy"`, `decoding="async"`, and `referrerPolicy="no-referrer"`. `Wonder Man (Season 1)` (`mcu-dplus-wm-001`) renders a clean typographic fallback card.

---

## Keyboard Shortcuts

| Shortcut | Action |
|---|---|
| `Ctrl + K` / `Cmd + K` / `/` | Open Quick-Search Command Palette |
| `Enter` / `→` (while searching) | Smoothly jump to the **next** matching title |
| `Shift + Enter` / `←` (while searching) | Smoothly jump to the **previous** matching title |
| `↑` / `↓` (in Command Palette) | Navigate search results |
| `Escape` | Close Command Palette, Focus Map, Drawer, popovers, or **exit active search / character focus** |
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
├── marvel_timeline_web.csv       # 122 media entries (master dataset)
├── marvel_travel_events.csv      # 65 time & multiverse travel events
├── marvel_prerequisites.csv      # 122 entries with direct must-watch prerequisites
├── marvel_characters.csv         # 122 entries with 554 unique characters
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
    ├── index.css                 # Swiss minimal Light & Dark design system
    ├── data/
    │   ├── types.ts              # Strict TypeScript interfaces
    │   └── loadData.ts           # CSV loader, normalizer, and relational lookup maps
    ├── lib/
    │   ├── format.ts             # Display formatters for Earths, years, sagas, titles
    │   ├── recommender.ts        # Hybrid recommendation engine (TF-IDF, affinity, MMR)
    │   ├── watchlistCsv.ts       # Full 122-title CSV export/import backup
    │   └── timelineLayout.ts     # Adaptive 2D swimlane layout & strict SVG arc routing
    └── components/
        ├── WatchlistView.tsx     # Primary local-first Watchlist (Grid/List, ratings, Queue, Recommendations)
        ├── TopBar.tsx            # Sticky header with Watchlist | Timeline switcher, Bell & controls
        ├── NotificationBell.tsx  # Persistent bell popover for unrated & queued reminders
        ├── ToastBar.tsx          # Inline rating reminder & feedback toast bar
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

## Architecture & Engineering Notes

- **Why Pure HTML/CSS + SVG over WebGL:** Keeps initial load fast (~110 kB gzip), text razor-sharp at any DPI, and full DOM accessibility (`button`, `aria-label`, keyboard shortcuts).
- **Local-First Watchlist (`src/store.ts`):** Persists watched status, queue, favorites, ratings, notes, watched dates, recommendation offset, theme, and spoiler cutoff directly in `localStorage` with full `CSV` export/import backup — zero backend and spotless URLs.
- **Hybrid Recommendation Engine (`src/lib/recommender.ts`):** Combines weighted user signals (watched, ratings, queue, favorites), TF-IDF character similarity, sequel continuation, unlocks-queue boost, and MMR diversity with explainable one-line reasons.
- **DAG Prerequisite Engine (`src/lib/watchGraph.ts`):** Reverse BFS, Kahn's topological sort, critical path DP, and transitive reduction power the **Recommended for you** readiness checks and **Full Watch Chain** traversal.
- **Character Journey Splines (`src/lib/splines.ts`):** Converts discrete swimlane coordinates into smooth **Centripetal Catmull-Rom → Cubic Bézier** SVG curves.
- **Light & Dark Themes:** Full CSS custom-property theming across the Watchlist, Timeline, Sidebar, Ruler, Drawers, and SVG arcs.

## Contributing & Community

Contributions are welcome! Please review these documents before opening an issue or pull request:

- [Contributing Guidelines](CONTRIBUTING.md)
- [Code of Conduct](CODE_OF_CONDUCT.md)
- [Security Policy](SECURITY.md)
- [Issue Templates](https://github.com/Mokhytonium/marvel-multiverse-timeline/issues/new/choose) (Bug Report, Data Correction, Feature Request)
- [Pull Request Template](.github/pull_request_template.md)

## License

This project's source code is licensed under the [MIT License](LICENSE).

## Disclaimer

This is an unofficial, fan-made visualization project created for educational and exploration purposes. Marvel characters, titles, and poster artwork are the property of their respective copyright holders (Marvel Studios / The Walt Disney Company, Sony Pictures, and 20th Century Studios).
