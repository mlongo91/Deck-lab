# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **APPROVED** (entered 30 Nov 2026; D-09, D-10) |
| Web app baseline | live: build 17 · branch: **build 18** ("Archidekt link import + MTGO/Moxfield commander fix") |
| Latest iOS release | none |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.4 |
| App source of truth | `index.html` (repo root) | **build 18 on branch `claude/new-project-p6a7ki`**; live site still build 17 |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates (blocking APPROVED → DESIGNED)

1. **Deploy build 18 to the website** (merge to `main`). Owner decision: it changes the live site. Then verify Archidekt link import in real Safari (T-04 live).
2. **R-03** Whether a free Personal Team can use App Groups (needed by the share extension); checked at the first Mac build.
3. Optional, owner: send the Moxfield API-access request (draft in session chat, 30 Nov 2026).

## Next action

**Owner:** Decide whether to merge build 18 to `main` (live site fix + Archidekt links), then try an Archidekt link on the live site in Safari and report what happens. **AI then:** records T-04 live and prepares the Capacitor setup package for the Mac.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
