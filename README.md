# leadportfolio

**Lead Portfolio** — a project and product portfolio management platform.
Work is planned as a breakdown (portfolio → projects/products → work items);
people **invest time or money** in the pieces they believe in, or **work on**
them, and are **remunerated** in different ways according to the terms set on
the work.

Built the **unframe** way (see `.claude/skills/unframe/SKILL.md`): plain
HTML/CSS/JS, a small Proxy reactivity core, and an `awk`-based Makefile that
composes everything into one static `ui/dist/index.html`. No framework, no npm.
Its sibling [vequir](https://github.com/anroleroux/vequir) follows the same
conventions.

Served at **anroleroux.co.za/leadportfolio** (the `anroleroux` GitHub Pages
project site under the user site's custom domain).

## Status

An **empty scaffold**: one home view that explains the idea and an empty
portfolio list. No models exist yet — they are the next step (see "Draft
concept" below). Offline build only; a back end (Supabase or Go + Postgres)
and the `stg`/`prd` builds come later, behind `//online` markers.

## Build

```bash
make dev                         # → ui/dist/index.html (+ 404.html, img/)
make dev BASE=/leadportfolio/    # what the Pages workflow builds
make clean
```

`BASE` is written into `<base href>`; the router and every relative URL
resolve against it. The default (`/ui/dist/`) suits a static server at the
repo root (`python3 -m http.server`, then open `/ui/dist/`). The page is also
published as `404.html`, so deep links load the app on GitHub Pages.

`.github/workflows/pages.yml` builds and deploys on every push to **any
branch** — staging: the most recent push is what is live.
One-time setup: **Settings → Pages → Source: GitHub Actions**, and under
**Settings → Environments → github-pages → Deployment branches and tags**
allow all branches (by default only `main` may deploy).

## Layout

```
ui/
  layout.html  layout.css  layout.js  reactivity.js  demo.js
  comps/   header  home
  img/     favicon.svg
make/      tpl.mk (compose macro)  js.map  web.map
```

## Routes

| Path | View |
|---|---|
| `""` | Home (any unknown path falls back to it) |

## Models

None yet. One localStorage key per model, each a JSON array of rows;
relations are ids. Each model is documented here, exactly, as it is added.

### Draft concept (not implemented — to confirm)

A starting sketch of the entities the idea implies, for discussion only:

- **portfolios** — a set of projects/products under one lead.
- **projects** / **products** → `portfolio_id` — the things being delivered.
- **work_items** → `project_id`, `parent_id` — the breakdown of work (a tree).
- **people** — contributors, investors, leads.
- **contributions** → `work_item_id`, `person_id` — `kind` time | money, amount.
- **remuneration_terms** → `work_item_id` — how contributions are rewarded
  (cash payout, equity/stake, revenue share, credits …).
- **payouts** → `contribution_id` — what was actually paid or credited.
