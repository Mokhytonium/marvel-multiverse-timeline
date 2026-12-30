# Contributing to Marvel Multiverse Watchlist & Timeline

Thank you for your interest in contributing to **Marvel Multiverse Watchlist & Timeline**! Whether you're fixing a canon detail in the CSV datasets, improving the Watchlist or SVG swimlane timeline UI, or reporting a bug, your help is appreciated.

Before participating, please read our [Code of Conduct](CODE_OF_CONDUCT.md).

## Ways to Contribute

1. **Data corrections & additions** — Fix chronological order, Earth designations, time/multiverse travel events, post-credits metadata, prerequisites, or character lists in the four root CSV files.
2. **Bug reports** — Report rendering, layout, navigation, search, or data issues using our [Issue Templates](https://github.com/Mokhytonium/marvel-multiverse-timeline/issues/new/choose).
3. **Feature requests** — Propose UX, accessibility, visualization, or filtering improvements.
4. **Code & documentation** — Submit focused pull requests for UI components, layout logic, validation checks, or documentation.

## Development Setup

### Prerequisites

- **Node.js** `18+`
- **npm** `9+`

### Getting Started

```bash
git clone https://github.com/Mokhytonium/marvel-multiverse-timeline.git
cd marvel-multiverse-timeline
npm install
npm run dev
```

The app will be available at `http://127.0.0.1:5173`.

## Working with the Datasets

All timeline data lives in four root-level CSV files bundled at build time:

| File | Purpose |
|---|---|
| `marvel_timeline_web.csv` | Master catalog (chronology, metadata, Earth rails, travel flags, posters) |
| `marvel_travel_events.csv` | Time & multiverse travel events with origins, destinations, methods, and travelers |
| `marvel_prerequisites.csv` | Direct must-watch prerequisite chains (must remain acyclic / DAG) |
| `marvel_characters.csv` | Curated character catalog powering search and character stepping |

When editing CSV files:

- Keep IDs stable and ensure foreign keys remain bidirectional (`marvel_timeline_web.csv` ↔ `marvel_travel_events.csv`).
- Keep `has_time_travel`, `has_multiverse_travel`, and `post_credits_earth` aligned with the associated travel events.
- Provide a brief source or reasoning in your issue/PR description for canon, chronology, or multiverse corrections.
- If you intentionally add or remove rows, update the `EXPECTED` counts in `scripts/validate-data.mjs` and note it in your PR.
- Keep commits minimal and avoid introducing unrelated formatting or line-ending changes.

## Validation & Checks

Before opening a pull request, make sure both commands pass locally:

```bash
npm run validate   # Schema, foreign-key, DAG, travel flag, and poster checks
npm run build      # TypeScript type-check (tsc --noEmit) + Vite production build
```

## Pull Request Workflow

1. Fork the repository and create a branch from `main` (e.g., `fix/xmen97-travel-dates` or `feat/keyboard-nav`).
2. Make your focused changes and keep diffs easy to review.
3. Run `npm run validate` and `npm run build` and verify there are no errors.
4. Use a clear commit message (e.g., `fix(data): ...`, `feat(ui): ...`, `docs: ...`).
5. Open a pull request and complete the [Pull Request Template](.github/pull_request_template.md).

## Licensing

By contributing to this repository, you agree that your contributions will be licensed under the [MIT License](LICENSE).
