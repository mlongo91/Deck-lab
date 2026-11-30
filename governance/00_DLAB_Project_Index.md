# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **DISCOVERED** (entered 30 Nov 2026) |
| Web app baseline | `index.html` **build 17** · "categorized upgrades + rules-verified commander eligibility" |
| Latest iOS release | none |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.1 |
| App source of truth | `index.html` (repo root) | build 17 |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates (blocking PROPOSED → APPROVED)

1. **OQ-01** Apple Developer Program enrollment ($99/yr) — not confirmed.
2. **OQ-02** Moxfield link import — Moxfield has no public API; permission/feasibility unverified.
3. **OQ-03** App name + bundle ID — not chosen.
4. **D-PENDING-01** Owner approval of the architecture in Project Control §5.

## Next action

**Owner:** Paste one real Moxfield deck URL and one Archidekt deck URL you'd want to import, and say whether you're enrolled in the Apple Developer Program (OQ-01). (Xcode version: done.) **AI then:** runs a reachability spike for both sites and moves the project to PROPOSED.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
