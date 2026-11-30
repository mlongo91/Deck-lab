# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **APPROVED** (D-20, D-22). **M1–M5 BUILT + TESTED in the cloud; M5 screens approved.** **M6 PASSED on the owner's iPhone 16 Pro (30 Nov 2026, E-12)**: Parts A–C done, device checks D1–D8 passed (see `05_DLAB_M6_Mac_Guide.md` § Results). 60 offline + 12 live tests |
| Web app baseline | **build 18** on `main` ("Archidekt link import + MTGO/Moxfield commander fix"). Pages deploy **confirmed live** (E-05). **Build 19** (Archidekt diagnostics + export fallback) prepared on branch |
| Latest iOS release | none (Debug build 0.2.0 side-loaded with a free Personal Team, 30 Nov 2026; expires after 7 days) |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Requirements Register v2 | `governance/03_DLAB_Requirements_Register.md` | v1.0 approved |
| Re-foundation Design | `governance/04_DLAB_Design.md` | v1.0 approved |
| M6 Mac Guide (Xcode setup, signing, device checks D1–D8) | `governance/05_DLAB_M6_Mac_Guide.md` | v1.0 |
| Foundation Review (objectives O1–O5, code review, options) | `governance/02_DLAB_Foundation_Review.md` | active, v1.0 |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.4 |
| App source of truth | `index.html` (repo root) | build 18 on `main` (PR #1, merged 30 Nov 2026) |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates

1. ~~M6 on the owner's Mac~~ **passed 30 Nov 2026** (E-12). Leftover: the Xcode project file has uncommitted local changes from signing and Xcode's "recommended settings" (team ID, deployment target changed from `15.0` to `$(RECOMMENDED_IPHONEOS_DEPLOYMENT_TARGET)`). Those changes are kept on the Mac and not committed until the owner decides (ISS-10).
2. M6b: share extension (R-03: App Groups on a free Personal Team; fallback is the `decklab://` link, already registered).
3. Open: R-05 (Spellbook E/P/S letters); no Spellslinger validation deck yet.

## Next action

**Owner:** decide ISS-10 (keep the iOS 15 deployment target, or accept Xcode's recommended one). **AI then:** prepares M6b (share extension) and checks R-03 (App Groups on a free Personal Team). Re-run Part C every 7 days to renew the free-team signature.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
