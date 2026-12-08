# Deck Lab iOS — Project Index (Start Here)

| Field | Value |
|---|---|
| Project / key | Deck Lab iOS app / `DLAB` |
| Owner | Repo owner (`mlongo91`) — accountable human owner |
| Governing framework | AI-Assisted Project Development Framework v1.0 (29 Nov 2026) |
| Project class | Lightweight / personal → **Team operational at App Store submission** |
| Current state | **APPROVED** (D-20, D-22). **M1–M5 BUILT + TESTED in the cloud; M5 screens approved.** **M6 PASSED on the owner's iPhone 16 Pro (30 Nov 2026, E-12)**: Parts A–C done, device checks D1–D8 passed (see `05_DLAB_M6_Mac_Guide.md` § Results). **M6b share extension PASSED on device (E-13, D-25)**: Share → Deck Lab works from Safari and Notes. 66 offline + 12 live tests. **Merged to `main` 30 Nov 2026 (D-28)** |
| Web app baseline | **build 18** on `main` ("Archidekt link import + MTGO/Moxfield commander fix"), frozen (D-16/D-18). Pages deploy **confirmed live** (E-05). **Build 19** (Archidekt diagnostics + export fallback) is not deployed; it's kept in git history at commit `b081735` (D-18, D-28). The rebuilt app's web files under `app/` are also published by Pages (test harness, D-16) |
| Latest iOS release | none on the App Store. Debug build 0.2.0 with the share extension and Paste from clipboard, side-loaded with a free Personal Team on 30 Nov 2026 (expires after 7 days; renew by rebuilding) |
| App identity | Deck Lab · `io.github.mlongo91.decklab` · free Personal Team (D-07, D-08) |
| Build machine | Owner's Mac, Xcode 27.2 (27B52), owner-reported 30 Nov 2026 |

## Authoritative artifacts

| Artifact | Location | Status |
|---|---|---|
| Project Index (this file) | `governance/00_DLAB_Project_Index.md` | active |
| Requirements Register v2 | `governance/03_DLAB_Requirements_Register.md` | v1.0 approved |
| Re-foundation Design | `governance/04_DLAB_Design.md` | v1.0 approved |
| M6 Mac Guide (Xcode setup, signing, device checks, M6b and paste results) | `governance/05_DLAB_M6_Mac_Guide.md` | v1.1 |
| Remaining device checks (C1–C8: T-04, T-06, T-07, T-10) | `governance/06_DLAB_Device_Checklist.md` | v1.0, awaiting owner results |
| Foundation Review (objectives O1–O5, code review, options) | `governance/02_DLAB_Foundation_Review.md` | active, v1.0 |
| Project Control (charter, baseline, requirements, architecture, decisions, issues, tests, working agreement) | `governance/01_DLAB_Project_Control.md` | active, v0.9 |
| App source of truth | **iOS app:** `app/` (ES modules) + `ios/` (Capacitor 8.6.3 shell, share extension), on `main` since D-28. **Legacy website:** `index.html` build 18 (frozen) |
| Repo technical notes | `CLAUDE.md` | active |
| Generated data | `combos.json`, `combos3.json`, `edhrec/*.json` (from `.github/workflows/`) | never hand-edit |

Note: this repo is published by GitHub Pages, so these governance files are publicly readable. Never put secrets, keys or personal data in them.

## Open gates

1. ~~M6 on the owner's Mac~~ **passed 30 Nov 2026** (E-12). ISS-10 closed by D-24: minimum iOS is now Xcode's recommended **iOS 17.0**.
2. ~~M6b share extension~~ **passed 30 Nov 2026** (E-13). Hands off through the `decklab://` link (D-25), so R-03 (App Groups) is closed. New risk R-10: Apple may question how the extension opens the app.
3. **Owner chose option 1 (8 Dec 2026): finish verification before any App Store work.** Device checks C1–C8 in `06_DLAB_Device_Checklist.md` (T-04, T-06, T-07, T-10) await owner results. Spellslinger validation is done (E-16). ISS-12 (non-decklist input) is fixed. Still open: R-05 (Spellbook E/P/S letters).

## Next action

**Owner:** Reinstall the latest build (Step 0), run C1–C8 in `governance/06_DLAB_Device_Checklist.md`, and report pass/fail. **AI then:** records the evidence and closes T-04, T-06, T-07 and T-10; then the App Store decision. Re-run Part C every 7 days to renew the free-team signature.

## Fresh-session handoff prompt

> You are joining an existing project. Treat `governance/00_DLAB_Project_Index.md` as the front door. Read the Working Agreement, governing rules, current requirements, architecture, decision log, issue/lesson log, readiness tracker (all in `governance/01_DLAB_Project_Control.md`), `CLAUDE.md`, and the current `index.html` before recommending changes. State the current decision, known constraints, verified status, unresolved questions, and next action. Do not reconstruct unseen components, do not claim unperformed work, and challenge unsupported proposals directly.
