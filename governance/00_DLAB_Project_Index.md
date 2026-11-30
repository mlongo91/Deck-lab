# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **APPROVED** (entered 30 Nov 2026; D-09, D-10) |
| Web app baseline | `index.html` **build 17** · "categorized upgrades + rules-verified commander eligibility" |
| Latest iOS release | none |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.3 |
| App source of truth | `index.html` (repo root) | build 17 |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates (blocking APPROVED → DESIGNED)

1. **E-03 follow-up** How Moxfield's export text marks the commander and the sideboard. Needs the exact copied text.
2. **R-03** Whether a free Personal Team can use App Groups (needed by the share extension); checked at the first Mac build.
3. Optional, owner: send the Moxfield API-access request (draft in session chat, 30 Nov 2026).

## Next action

**Owner:** In Moxfield (deck Wyleth), use *More → Export → Copy for Moxfield*, paste the text into a TextEdit file and upload it; then do the same with *Copy Plain Text*. **AI then:** fixes commander and sideboard detection in `parseDecklist()` against both samples, writes the import router (Archidekt plus Moxfield detection) with harness tests, and moves the project to DESIGNED.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
