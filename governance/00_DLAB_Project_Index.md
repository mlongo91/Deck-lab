# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **PROPOSED** (30 Nov 2026): requirements v2 and the re-foundation design are drafted and await owner approval |
| Web app baseline | **build 18** on `main` ("Archidekt link import + MTGO/Moxfield commander fix"). Pages deploy **confirmed live** (E-05). **Build 19** (Archidekt diagnostics + export fallback) prepared on branch |
| Latest iOS release | none |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Requirements Register v2 | `governance/03_DLAB_Requirements_Register.md` | draft v0.1 |
| Re-foundation Design | `governance/04_DLAB_Design.md` | draft v0.1 |
| Foundation Review (objectives O1–O5, code review, options) | `governance/02_DLAB_Foundation_Review.md` | active, v1.0 |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.4 |
| App source of truth | `index.html` (repo root) | build 18 on `main` (PR #1, merged 30 Nov 2026) |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates (blocking PROPOSED → APPROVED)

1. Owner approval of `03_DLAB_Requirements_Register.md` and `04_DLAB_Design.md`.
2. (In M2) Capture WotC's hard-line bracket table verbatim (R-08).

## Next action

**Owner:** Review and approve, or amend, the requirements and the design. **AI then:** starts M1 (scaffold, parse, rules, Scryfall adapter) on this branch. **AI then:** records T-04 live and prepares the Capacitor setup package for the Mac.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
