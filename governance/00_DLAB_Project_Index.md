# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **APPROVED** (entered 30 Nov 2026; D-09, D-10) |
| Web app baseline | **build 18** on `main` ("Archidekt link import + MTGO/Moxfield commander fix"). Pages deploy: **not yet confirmed** on the live URL |
| Latest iOS release | none |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.4 |
| App source of truth | `index.html` (repo root) | build 18 on `main` (PR #1, merged 30 Nov 2026) |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates (blocking APPROVED → DESIGNED)

1. **Verify build 18 live:** confirm the gold stamp reads build 18 at mlongo91.github.io/Deck-lab, then test an Archidekt link in iPhone Safari (T-04 live).
2. **R-03** Whether a free Personal Team can use App Groups (needed by the share extension); checked at the first Mac build.
3. Optional, owner: send the Moxfield API-access request (draft in session chat, 30 Nov 2026).

## Next action

**Owner:** On iPhone Safari, open the live site, check the stamp says build 18, paste `https://archidekt.com/decks/6182278/golgari_elf_tribal`, tap Analyze, and report the result. Also paste the Moxfield download file's text and check for 100 cards with Wyleth as commander. **AI then:** records T-04 live and prepares the Capacitor setup package for the Mac.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
