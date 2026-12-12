# Deck Lab iOS — Project Control Document

**Version:** 0.9 (merged to main, D-28) · **Status:** APPROVED (import component: build 18 RELEASED to the web; Archidekt links fail in the browser, ISS-02; build 19 prepared) · **Date:** 30 Nov 2026 · **Owner:** repo owner (`mlongo91`)

This is the framework's combined control document, used because the project is *Lightweight / personal*. Split it into separate artifacts when the project becomes *Team operational* (at App Store submission, see D-04).

Knowledge-state labels used below: **[F]** fact verified in this repo · **[I]** inference · **[U]** unverified claim needing evidence · **[A]** assumption · **[OQ]** open question.

---

## 1. Charter

| Field | Entry |
|---|---|
| Problem | Deck Lab exists only as a web page. On iPhone, a deck can only be imported by copying the list and pasting it into a text box. You can't share a deck to Deck Lab from Moxfield, Archidekt, Safari or Files, and the app isn't in the App Store. |
| Objective | Publish Deck Lab as a **free** iOS App Store app that imports a Commander deck from every common source and runs the same analysis as the web build. |
| Users | The owner first; then the public, through the App Store. |
| In scope | A native iOS shell around the existing `index.html`; import by paste, `.txt` file, Moxfield link, Archidekt link and the iOS share sheet; App Store submission. |
| Out of scope | Android; iPad-specific layout (it runs, but isn't optimized); accounts or sync; any paid feature; a native rewrite (option C was rejected, see D-01); changes to analysis logic unless a requirement needs them. |
| Constraints | `index.html` stays the single source of truth and the website must keep working (D-02). Free and non-commercial (D-03). iOS builds can only be made on the owner's Mac, because this cloud container runs Linux. |
| Success measures | See the acceptance tests in §4. Headline measure: an App Store-approved build that imports a deck from each of the 5 sources on a real iPhone, with analysis output matching the web build for the same list. |

## 2. Current-state baseline (verified 30 Nov 2026 against this repo)

- **[F]** The web app is a single `index.html` file of about 95 KB with vanilla JS and no build step. It is on build 17.
- **[F]** Import is paste-only, handled by `parseDecklist()` (`index.html:161`). It understands plain text and copied Moxfield/Archidekt exports, `//Commander` and section headers, `*CMDR*` markers, and it ignores the sideboard and maybeboard. There's no file, link or share-sheet import.
- **[F]** Network calls: Scryfall (live, from the browser); `combos.json`, `combos3.json` and `edhrec/<slug>.json` loaded by **relative URL against `location.href`** (`index.html:336`, `:705`); EDHREC live and through CORS relays (`:692`); and an Anthropic API call (`:1034`) when the user has saved a key.
- **[F]** State is kept in `localStorage`: saved decks, and the optional Anthropic key in `cdl_key`.
- **[F]** The manifest and touch icon are inlined, so it can already be added to the Home Screen as a web app.
- **[I]** In a native wrapper the page's origin becomes `capacitor://localhost`. Relative data URLs would then resolve to copies bundled inside the app, which go stale. The data base URL therefore has to be configurable (see REQ-APP-04).
- **[U]** Whether GitHub Pages returns `Access-Control-Allow-Origin` for the data files. Native HTTP makes this question irrelevant (D-05).
- **[F, owner-reported 30 Nov 2026]** The owner's Mac has **Xcode 27.2 (build 27B52)**.
- **[F] (resolved by E-12):** Capacitor 8.6.3 works with Xcode 27.2: the project resolved, built and ran on the owner's iPhone on 30 Nov 2026.
- **[F] E-01 (spike, 30 Nov 2026, owner's Mac, curl, UA `DeckLab/0.1`):**
  - Moxfield `api2.moxfield.com/v3/...` and `/v2/decks/all/7HGwyHiwzE27ue2Jadlwdg` both returned **HTTP 403** from `server: cloudflare` with an "Attention Required! | Cloudflare" HTML page. Moxfield's bot protection blocks automated API clients.
  - Archidekt `archidekt.com/api/decks/6182278/` returned **HTTP 200** `application/json` (`server: nginx`), with deck `"Golgari Elf Tribal"`, `"deckFormat":3` and `"private":false`. Archidekt's public API works without credentials.
- **[F] E-02 (30 Nov 2026):** the owner uploaded the full Archidekt JSON for deck 6182278 (245 KB) and it was profiled here. The field map is in §5.1.
- **[F] E-03 (owner's screen recording, 29 Nov 2026, Safari on the Mac, deck "Wyleth"):** Moxfield's *Share → Copy URL* produces `https://moxfield.com/decks/<id>`. *More → Export* opens "Export Options" with **Copy for Moxfield / Copy for Arena / Copy for MTGO / Copy Plain Text**. The "Copy for Moxfield" text puts the commander on the first line as `1 Wyleth, Soul of Steel (CMR) 362 *F*` (`*F*` marks a foil, not the commander). This deck also has a **60-card Sideboard**.
- **[I] Parser gap found from E-03:** `parseDecklist()` identifies the commander only from `*CMDR*`, a `[Commander]` tag or a `//Commander` header. A Moxfield export uses none of these, so the commander isn't detected from the text alone. Whether the export separates the sideboard is **[U]**. If it doesn't, the 60 sideboard cards would be imported as main-deck cards (160 total). Evidence needed: the exact copied text (next action).
- **[F] E-04 (30 Nov 2026):** the owner uploaded Moxfield's downloaded deck file (`wyleth-…txt`, saved as `governance/fixtures/moxfield_wyleth_download.txt`). Layout: 99 main-deck cards in alphabetical order, a blank line, `SIDEBOARD:`, 60 cards, a blank line, then **the commander alone as the last line**. Split cards are written with one slash (`Wear/Tear`). Build 17's parser read it as **99 cards with no commander** (ISS-01).
- **[F] E-05 (owner, iPhone Safari, 30 Nov 2026, screenshot):** the live site shows **build 18** (the Pages deploy is confirmed). Pasting `https://archidekt.com/decks/6182278` gave "Couldn't reach Archidekt (HTTP 401)". **[I]** The direct request was blocked before any response reached the page (it was the first route tried, and Archidekt itself answers 200, per E-01). The 401 most likely came from relay 1 (corsproxy.io), which appears to require a paid key for production sites. Build 18 reported only the last HTTP status, so exactly which route returned what is unproven; build 19 reports every route's result.
- **[F] E-06 (30 Nov 2026):** the cloud session can now reach Scryfall (200), Archidekt (200), EDHREC JSON (206) and the Commander Spellbook bulk export (206). Live-data tests can run in the cloud.
- **[F] E-08 (30 Nov 2026):** Scryfall `/cards/collection` matches front-face names only (ISS-03).
- **[F] E-09 (30 Nov 2026):** the Scryfall oracle-tag vocabulary was verified live for 26 roles (`app/data/role-tags.json`). There's no tag for one-shot token makers (only `repeatable-token-generator`), so a text rule covers them. `/cards/search` returns 429 when called every 110 ms; 550 ms plus backoff works. `roles.json` covers 21,593 cards in 721 KB.
- **[F] E-10 (30 Nov 2026, Spellbook live):** `estimate-bracket` gives each combo `definitelyTwoCard`/`arguablyTwoCard` plus a combo `bracketTag`. Observed overall tags: casual → E, 1 Game Changer → P, 2-card arguably-infinite → S, 4 GC / mass land denial / 3 extra turns / Thassa's Oracle → R. **[I]** R ≈ Bracket 4; the other letters aren't mapped (R-05 stays open for E/P/S). The official WotC deck-building text (Feb 2025) and the Oct 2025 changes were captured into `app/data/brackets.json` (closes R-08).
- **[F] E-11 (30 Nov 2026):** EDHREC commander JSON gives themes (`taglinks`), `bracket_counts` and card stats (`synergy`, `num_decks`/`potential_decks`). Average decks (`/pages/average-decks/<slug>.json`) give typical 100-card lists. The style engine was validated on 17 of them (one per style; the Mizzix page returned 403, so Spellslinger has no validation deck), using **deck evidence only**: top-1 **13/17**, top-2 **17/17**. Owner decks: Wyleth → Voltron (high), Lathril → Kindred Elves, then Go-wide.
- **[F] E-12 (30 Nov 2026, M6 on the owner's Mac and iPhone):** the commands were run by a Claude Code session on the Mac; the owner did signing and the phone checks. Node `v26.13.1` / npm 11.20.0 (installed that day from nodejs.org; it wasn't present before). `npm install`: added 100 packages, 0 vulnerabilities. `npx cap sync ios`: both plugins found (`@capacitor/preferences@8.0.1`, `@capacitor/app@8.1.2`). Xcode 27.2 (27B52) resolved `capacitor-swift-pm` 8.6.3 (rev `e2c1be4`). Signing: Automatic, free Personal Team, bundle ID `io.github.mlongo91.decklab` unchanged, no errors. `xcodebuild` Debug for iPhone 16 Pro (iOS device): `** BUILD SUCCEEDED **`, with one benign warning (`Metadata extraction skipped, no AppIntents.framework dependency found`). The app was installed and launched with `devicectl`, with no "Untrusted Developer" block. Device checks (owner, plus a screenshot for D1): **D1** footer reads exactly "Deck Lab 0.2.0 · ios app · native HTTP on" (screenshot); **D2** Archidekt link analyzed in about 5 s (owner gave the time; the expected fields weren't restated separately); **D3–D8** passed (owner).
- **[F] E-13 (30 Nov 2026, M6b on the owner's iPhone 16 Pro):** the share extension `io.github.mlongo91.decklab.share` (`ios/App/ShareExtension/`) built with Xcode 27.2 (`** BUILD SUCCEEDED **`), was signed automatically with the free Personal Team (its App ID was registered by `-allowProvisioningUpdates`, no errors), embedded in `App.app/PlugIns`, then installed and launched. `npm test` 64/64 (4 new link-decoding tests in `tests/share.test.js`). Owner's sharing checks: **S1** Safari → Archidekt link, **S2** Notes → decklist text, **S4** cold start (Deck Lab force-quit first) and **S5** with the app in the background: **passed**. **S3** Moxfield link: the link reached Deck Lab (the screenshot shows "◀ Safari" and the Moxfield URL in the input), and the app showed the Moxfield export guide, which is the designed behavior (D-10). The owner reported it as "did not work" because no deck was imported.
- **[F] E-14 (30 Nov 2026, owner's iPhone, screenshots):** "Paste from clipboard" on the Moxfield guide. **First build** (WebView `navigator.clipboard.readText`): on device it didn't return the text, so the app fell back to focusing the box (the keyboard offered iOS's own "Paste from Safari"). After pasting by hand, the deck screens were **zoomed and cut off on the left** (ISS-11). **Second build** (native `@capacitor/clipboard` 8.0.1, 16 px text box): P1, Moxfield "Copy for Moxfield" then the button, loaded the Wyleth list straight into analysis and the commander picker (the picker is expected; that text doesn't mark the commander, E-03). P2, a single copied word: no "Allow Paste" prompt appeared (owner). P3, tapping the text box: no zoom, nothing cut off. `npm test` 66/66. The owner found the P1 instructions confusing; the working flow is Export → Copy for Moxfield → Deck Lab → Paste from clipboard. A Moxfield link alone never imports (D-10).
- **[F] E-15 (30 Nov 2026, owner):** correction from the owner: Moxfield's *Copy for Moxfield* copies the deck's **text**; no link is involved. With the button shown only inside the Moxfield-link guide, that flow never reached it. **Fix:** "Paste from clipboard" is on the main import screen (next to Analyze deck); the guide now tells link-pasters to copy the text instead. Verified in the browser at 320 pt (no sideways scroll) and on the owner's iPhone: Copy for Moxfield → Paste from clipboard **worked**. `npm test` 66/66. **Lesson:** walk the real user flow from the source app before placing a control; the AI's "share a link first" test steps didn't match how Moxfield works.
- **[F] E-16 (8 Dec 2026):** Spellslinger validation deck added (Talrand, Sky Summoner; the Mizzix page still returns 403). With the rules unchanged, Talrand → Spellslinger first. Validation is now **top-1 14/18, top-2 18/18**, and every style has a validation deck.
- **[I]** The app's native HTTP would get the same Moxfield 403 as curl did. Getting around Cloudflare (browser impersonation, scraping through a hidden web view) would bypass the site's access control. That's rejected as a matter of principle, not just for technical risk.

## 3. Working agreement (project-specific)

Follows framework §2–§3 in full. For this project specifically:
- **AI decides:** wrapper tooling, file layout, the JS bridge design, parser changes, test harnesses and naming.
- **Owner decides:** app name, icon, App Store listing text, anything that changes what the website does, any paid element, the response if Moxfield refuses API access, and every App Store submission.
- **Truthfulness boundary:** this container can't build, sign or run iOS code. Any iOS artifact the AI produces is **prepared, not built**, until the owner reports an Xcode build or device result. Status labels must reflect that.
- **Delivery format:** complete files and ordered Mac-side steps ("run X, expect Y, stop and report").
- **Build stamp:** every shipped change to `index.html` bumps the build stamp, as CLAUDE.md requires. iOS builds use the matching build number as `CFBundleVersion`.

## 4. Requirements register

| ID | Requirement | Source | Status | Acceptance test |
|---|---|---|---|---|
| REQ-IMP-01 | Paste a decklist (current behavior) | owner | accepted | T-01 |
| REQ-IMP-02 | Open a `.txt`/`.dek` decklist from Files, or via "Open in Deck Lab" | owner | accepted | T-02 |
| REQ-IMP-03 | **(revised by D-10)** A pasted or shared Moxfield URL is recognized and the user is guided to More → Export → Copy for Moxfield/Plain Text; the copied text imports through REQ-IMP-01/05. Upgrade to direct import if Moxfield grants API access | owner | accepted | T-03 |
| REQ-IMP-04 | Paste or share an **Archidekt** deck URL and import it | owner | accepted; feasible (E-01); contract C-ARCH-01 drafted (E-02) | T-04 |
| REQ-IMP-05 | Receive a deck (text or URL) shared to Deck Lab from another app's share sheet | owner | accepted | T-05 |
| REQ-IMP-06 | A failed import shows a specific reason (private deck, not found, offline, unsupported site) and never leaves a half-loaded deck | AI (framework §7.4) | proposed | T-06 |
| REQ-APP-01 | The iOS app gives the same analysis results as web build N for the same list | owner | accepted | T-07 |
| REQ-APP-02 | The website keeps working unchanged for web visitors | AI (D-02) | proposed | T-08 |
| REQ-APP-03 | `index.html` is the only app-logic source; no forked copy | CLAUDE.md | accepted | review |
| REQ-APP-04 | Data base URL is configurable: same-origin on the web, GitHub Pages URL in the app, with the bundled copy as an offline fallback | AI (§2 inference) | proposed | T-09 |
| REQ-APP-05 | Saved decks survive app restarts and iOS storage cleanup | AI | proposed | T-10 |
| REQ-APP-06 | The Anthropic key is stored in the iOS Keychain, not `localStorage`, inside the app | AI (security) | proposed | review |
| REQ-LEG-01 | Show the Wizards of the Coast Fan Content Policy disclaimer in the app and in the store listing | external policy | accepted | review |
| REQ-LEG-02 | Credit Scryfall; no Scryfall data behind a paywall; send a descriptive `User-Agent` and `Accept` header on native requests | external policy [U: confirm current Scryfall API terms] | proposed | review |
| REQ-LEG-03 | App Store privacy label is accurate (no tracking; decks stored on the device only) | Apple | proposed | review |

## 5. Architecture (PROPOSED, needs owner approval: D-PENDING-01)

```
index.html  (single source of truth; web + app)
   │  detects  window.Capacitor  → app mode
   ▼
Capacitor iOS shell (ios/ — Xcode project, generated on the Mac)
   ├─ WKWebView loads bundled index.html + bundled data snapshot
   ├─ CapacitorHttp: fetch() goes native → no CORS (Scryfall, Spellbook,
   │                 EDHREC, Moxfield, Archidekt, Pages data)
   ├─ Document types: open .txt/.dek  → JS bridge → parseDecklist()
   └─ Share Extension (small Swift target) → App Group → main app
                                           → JS bridge → import router
```

| Component | Layer | Responsibility |
|---|---|---|
| `index.html` | logic + presentation | All analysis, parsing and UI, for both web and app |
| Import router (new, inside `index.html`) | integration | Takes text, a URL or a file, works out the source, fetches it, and normalizes it to the input `parseDecklist()` expects |
| Capacitor shell | integration | Hosts the page; provides native HTTP, file opening and the share bridge |
| Share Extension (Swift) | integration | Receives a shared URL or text, hands it to the app through an App Group, then opens the app |
| GitHub Actions data | data | Unchanged. The app fetches it live and falls back to a bundled snapshot |

Key contract: the import router outputs plain decklist text in the format `parseDecklist()` already accepts. Every source converts to that one format, so the parser and analysis code stay unchanged.

### 5.1 Contract C-ARCH-01: Archidekt deck JSON → decklist text (v0.1)

Source: `GET https://archidekt.com/api/decks/{id}/`. The `{id}` is the number in `archidekt.com/decks/{id}/{slug}`. Evidence: E-01, E-02. Fixture: `governance/fixtures/archidekt_6182278.min.json`.

| Field | Meaning | Use |
|---|---|---|
| `private` | true means the deck isn't public | If true, show a "private deck" error (REQ-IMP-06) |
| `categories[]` `{name, includedInDeck, isPremier}` | The deck's own category definitions, set by its owner | Lookup table for the rules below |
| `cards[].quantity` | Number of copies | The line's count |
| `cards[].categories[]` | The card's category names. **[I]** The first one is its primary category | Decides commander status and inclusion |
| `cards[].deletedAt` | Non-null means removed | Skip the card |
| `cards[].card.oracleCard.name` | Oracle name; double-faced cards appear as `A // B` | The line's name |

Rules: **commander** = the card's categories include a category with `isPremier: true` (written out with `*CMDR*`). **Excluded** = the card's primary category has `includedInDeck: false` (this is how maybeboard and sideboard work), or `deletedAt` is set. Output line: `{quantity} {name}`.

**Ignored by design:** Archidekt's own `gameChanger`, `salt`, combos, prices and legalities. Scryfall and Commander Spellbook stay authoritative for anything the rules enforce (CLAUDE.md design constraint).

Expected result for the fixture: 80 entries, total quantity **100**, commander **Lathril, Blade of the Elves**, 1 double-faced land (`Darkbore Pathway // Slitherbore Pathway`), 0 excluded.

**[U]** Not yet seen in a real deck: a category with `includedInDeck: false` (in this deck, "Sideboard" is set to `true` and is empty), a partner pair (two premier cards), and a companion (`companion: true`). The tests must cover all three before VERIFIED.

## 6. Decision & change log

| ID | Date | Decision | Rationale | Alternatives rejected |
|---|---|---|---|---|
| D-01 | 30 Nov 2026 | Build option **B**: wrap the existing web app in a native shell | Reuses build 17; gets App Store distribution and the share sheet | A (a Home Screen web app can't receive shares), C (two codebases) |
| D-02 | 30 Nov 2026 | `index.html` stays the shared source for web and app | Keeps the single-file design; avoids drift between web and app | Forking the code for the app |
| D-03 | 30 Nov 2026 | The app is free and non-commercial | Required by the Fan Content Policy and Scryfall's terms | Paid or in-app purchases |
| D-04 | 30 Nov 2026 | Treat as Lightweight now, Team operational at submission | Public users and Apple review raise the stakes | — |
| D-05 | 30 Nov 2026 | Use Capacitor and CapacitorHttp for the wrapper (AI technical choice; reversible) | Native HTTP removes the CORS blocks that shaped the current data design; mature tooling; minimal Swift | Hand-written WKWebView app (more native code); Cordova (declining) |
| D-06 | 30 Nov 2026 | Exception to framework §4.1: version numbers go inside the document, not in the filename | git keeps the version history; renaming files breaks links | Versioned filenames |
| D-07 | 30 Nov 2026 | App name **Deck Lab**, bundle ID **`io.github.mlongo91.decklab`** (owner-approved) | Resolves OQ-03 | — |
| D-08 | 30 Nov 2026 | Start with a **free Apple ID (Personal Team)** instead of the paid Developer Program (owner decision) | No cost while proving the app works | Paid enrollment now |
| D-09 | 30 Nov 2026 | **§5 architecture approved** by the owner (closes D-PENDING-01) | — | — |
| D-11 | 30 Nov 2026 | On the **website**, Archidekt is tried directly first, then through the same two public CORS relays EDHREC already uses. In the app, native HTTP makes the relays unnecessary (AI technical choice; reversible) | Archidekt's CORS policy toward github.io is [U]; matches the existing EDHREC pattern | Website without Archidekt link import |
| D-12 | 30 Nov 2026 | **Release:** owner authorized merging build 18 to `main` (PR #1, merge commit `d7910ac`) | Ships the ISS-01 fix to web users | Holding build 18 on the branch |
| D-14 | 30 Nov 2026 | **Option B: re-foundation** on JS modules + Capacitor (owner) | Foundation Review | A (wrap as is), C (native Swift) |
| D-15 | 30 Nov 2026 | **Single-file rule dropped**: multiple files, still no build step (owner). Supersedes the CLAUDE.md "single file" constraint for the app | Testability of engine modules | Keep one file |
| D-16 | 30 Nov 2026 | **App first**: the website is a test harness, not a supported product (owner) | Objective O1 is the iOS app | Website as a co-equal product |
| D-17 | 30 Nov 2026 | **AI narrative deferred**; the engine is designed to accept it later (owner) | Cost; needs a key-holding server | Build it now |
| D-18 | 30 Nov 2026 | **Build 19 held**, not merged (owner) | Superseded by the re-foundation | Merge now |
| D-19 | 30 Nov 2026 | **Where work happens:** the engine, UI, data adapters and tests are built in the cloud session (testable with node and headless Chromium at iPhone size). Only the native shell (Capacitor iOS project, signing, share extension, device runs) is done in Xcode on the owner's Mac (AI technical choice) | Most of the code is JS and testable here; Swift/Xcode can't run on Linux | Everything in Xcode |
| D-20 | 30 Nov 2026 | Owner **approved** the requirements register v2 and the re-foundation design; M1 started | — | — |
| D-21 | 30 Nov 2026 | REC-05 acceptance test corrected by the AI: the original example ("flag Avenger of Zendikar in a deck with no Plants") came from legacy notes and is wrong on the card's own terms, since Avenger makes its own Plants. The legacy failure (suggesting it to a +1/+1 counters deck by keyword) is prevented structurally now: candidates come from the commander's EDHREC list and combos, not keyword matches. **Owner to confirm** | Accuracy | Keep the old test |
| D-22 | 30 Nov 2026 | Owner **approved the M5 screens** (after ISS-08) and **confirmed D-21** | — | — |
| D-23 | 30 Nov 2026 | iOS shell: **Capacitor 8.6.3 with Swift Package Manager** (no CocoaPods), iOS 15+. The Xcode project is generated in the cloud and committed (`ios/`). Native features are called through the injected bridge (`Capacitor.nativePromise`/`addListener`), because `Capacitor.Plugins` isn't populated without @capacitor/core's JS. Global fetch patching stays off (AI technical choice) | Fewer Mac steps; avoids a silent fall-back to browser requests that CORS would block | Bundling @capacitor/core (needs a build step, against D-15) |
| D-24 | 30 Nov 2026 | **Minimum iOS raised to Xcode 27.2's recommended target, iOS 17.0** (owner). The App target uses `$(RECOMMENDED_IPHONEOS_DEPLOYMENT_TARGET)`, which resolved to 17.0 on the build Mac, and the rest of Xcode's recommended settings are accepted. Supersedes the iOS 15+ part of D-23. The Capacitor package itself still declares iOS 15 | Matches the toolchain default; less to maintain on older OS versions | Keep iOS 15.0 |
| D-25 | 30 Nov 2026 | **Share extension hands off by link, not an App Group**: it builds `decklab://import?text=…` (3+ line text) or `?url=…` (web link; Safari's one-line page title is ignored), with `+` escaped as `%2B`, and opens the app through the responder chain (`-openURL:options:completionHandler:`). If that fails, the deck is copied to the clipboard and the user is told to paste it. Capacitor's `appUrlOpen` is retained until the page listens, so cold starts work (AI technical choice; reversible) | Decklists are a few KB, so no shared container is needed; avoids the App Groups capability on a free team (R-03) | App Group plus a pending-import file (needs the capability; switch to it if R-10 bites) |
| D-26 | 30 Nov 2026 | Add **`@capacitor/clipboard` 8.0.1** (pinned exact) for "Paste from clipboard", called through the bridge like the other plugins (`share.js` `readClipboard`, with `navigator.clipboard` outside the app). It's the second native plugin dependency after Preferences/App (AI technical choice; reversible) | The WebView's clipboard API didn't return text on device (E-14) | A hand-written Swift plugin (more native code); paste by hand only |
| D-27 | 30 Nov 2026 | **Keep the commander picker** for lists with no commander marker; don't auto-pick the first line (owner) | Pasted text doesn't say which site it came from, so a "first line is the commander" rule could silently pick the wrong card from Archidekt or plain lists. The "Moxfield puts the commander first" claim rests on one sample (E-03). The picker already lists cards in list order, so it's one tap | Auto-pick the first line; label the top choice |
| D-28 | 30 Nov 2026 | **Merge `claude/new-project-p6a7ki` into `main`** (owner asked for the merge; AI recommended keeping build 18, which the owner asked for). The branch's `index.html` (build 19) was reverted to `main`'s build 18 before merging, so the live website doesn't change and D-18 stands. Effects on `main`: `app/`, `ios/`, `tests/`, `tools/` and the governance docs land; the new `roles.yml` workflow starts its weekly schedule (Tuesdays 08:17 UTC, commits `app/data/roles.json`); Pages also serves `app/` | Gets the iOS work off a single branch; the app is the product (D-16) | Release build 19 to the website; leave the work on the branch |
| D-29 | 12 Dec 2026 | **Project shelved by the owner.** Work stops after the verification-round preparation; device checks C1–C8 and the merge of `b83d171` are deferred. Resume steps are in the Project Index | Owner priority | Continue now |
| D-13 | 30 Nov 2026 | Owner restated objectives O1–O5 and reopened the foundation decision. Project returns to DISCOVERED; D-09 (architecture) and D-10 (Moxfield) are suspended until the review decisions are made | Framework §5: a gate must be re-met after material scope change | — |
| D-10 | 30 Nov 2026 | Moxfield handled by **option (a)**: the app recognizes a Moxfield link and guides the user to Moxfield's text export. API access is requested separately; the AI drafts the request and the owner sends it. Inferred from the owner's reply, which asked how to request access and included a recording of the export flow | Moxfield blocks API clients (E-01) | (b) defer; (c) bypass Cloudflare, rejected |

## 7. Issue / lesson log

| ID | Observation | Status |
|---|---|---|
| ISS-12 | **Observed (8 Dec 2026, cloud, bad-input run for T-06):** a text file that isn't a decklist (a grocery list) was analyzed as a deck and showed an empty commander picker with 5 "unrecognized cards". **Fix:** `assertLooksLikeDeck()` (engine/importers.js), called in the pipeline after the Scryfall lookup, rejects input where Scryfall recognizes none or under half of the names, with a clear message. **Verified:** unit test (no names, most unknown, a few typos allowed) plus a live pipeline run; empty, whitespace, unsupported-link and deleted-Archidekt inputs all give their messages. Device confirmation is C5 in `06_DLAB_Device_Checklist.md` | fixed (device pending) |
| ISS-09 | **Found before device testing (M6 prep, reading Capacitor 8.6.3's native bridge):** `Capacitor.Plugins` is filled in by @capacitor/core's JS (`registerPlugin`), which this no-build app doesn't load. The M5 code called `Capacitor.Plugins.CapacitorHttp`, so on the iPhone it would probably have fallen back to `fetch`, and Spellbook, EDHREC and Archidekt would have failed (CORS). **Fix:** `platform/native.js` calls the bridge's `nativePromise` and `addListener`; http, storage and share use it; the footer shows the runtime ("ios app · native HTTP on"). **Verified:** unit tests with a stand-in bridge (native path used, `fetch` never called); device check D1 in the M6 guide. **Lesson:** read the platform's real runtime code for assumptions about the platform boundary | **fixed and confirmed on device** (D1, E-12) |
| ISS-10 | **Observed (M6, 30 Nov 2026):** after signing, `ios/App/App.xcodeproj/project.pbxproj` had local changes: `DEVELOPMENT_TEAM` set to the owner's Personal Team, Xcode 27's "recommended settings" upgrade (`LastUpgradeCheck = 2720`, extra warnings, user-script sandboxing), and the App target's `IPHONEOS_DEPLOYMENT_TARGET` changed from `15.0` to `$(RECOMMENDED_IPHONEOS_DEPLOYMENT_TARGET)`, which departs from D-23 (iOS 15+). **Not committed**: the repo is public, and the deployment-target change needs an owner decision. The device build passed with these changes | **closed by D-24**: committed without `DEVELOPMENT_TEAM` (it stays only in the Mac's working copy, so the public repo has no team ID). Every Mac build re-adds it locally; don't commit those two lines |
| ISS-11 | **Observed (E-14, owner's screenshots):** after tapping into the decklist box, the following screens stayed zoomed in and cut off on the left. **Root cause:** iOS zooms into text fields under 16 px on focus, and the box was 14 px. **Fix:** the box is 16 px (`ui/styles.css`, commented). **Verified:** P3 on device, no zoom. **Prevention:** keep every input, textarea and select at 16 px or more (all others inherit the 16 px body font) | fixed |
| ISS-08 | **Observed (owner review of the M5 screenshots, 30 Nov 2026):** the tab bar and goal buttons were cut off at the right edge (they scrolled sideways). **Owner requirement:** everything sizes to the screen, because iPhone widths differ. **Fix:** option rows wrap into grids (tabs 3×2, goals 2 columns; wider screens get more columns); headings scale with the width; long words wrap. **Verified:** an automated fit check (nothing clipped past the screen edge, no element scrolling sideways) over all 6 tabs at 375, 390, 402, 430, 440 and 320 pt found 0 problems. The same check flags the old layout ("scrolls chips", "clipped Strengthen a style"). **Prevention:** the fit check is part of `tests/ui/screens.mjs` | fixed |
| ISS-07 | **Observed (M5 screenshot review):** (a) Lathril's cut list included Eladamri, Lord of Leaves (an Elf lord) and called Skemfar Avenger ("Elf or Berserker") a Berserker payoff; (b) the tribal description said "39 cards that reward them" when it counts cards that mention Elves; (c) a near-empty Tymna/Thrasios list was labelled "Combo" from EDHREC themes alone, and a one-spell list as "Big Mana" from a one-card average; (d) the commander picker couldn't choose a partner pair and showed results before a commander was chosen. **Fix:** on-tribe cards are never cuts in a kindred deck; a multi-type payoff is fine if any named type is present; wording corrected; a style needs ≥0.15 deck evidence and curve signals need ≥20 nonland cards; the picker offers valid partner pairs and hides results until chosen. **Verified:** a new test (EDHREC alone names no style), validation unchanged at 13/17 and 17/17, screenshots re-reviewed | fixed |
| ISS-06 | **Observed (M4, real-deck run):** the kindred check treated any capitalized word as a creature type ("Equipped", "Enchanted", "Green", "Target", and "Elve" from "Elves"), so it would have told the owner to cut Imperious Perfect from an Elf deck. Separately, "move down" found no replacements, because candidates were judged against the deck's *current* bracket. **Fix:** a matcher built from Scryfall's creature-type catalog (377 types, irregular plurals) that only fires on reward phrases; bracket impact split into `requires` (the card alone) and `raisesTo` (in this deck); one combo piece cut per combo; no duplicate replacements. **Verified:** REC-05/REC-06 tests; swaps re-graded to Bracket ≤ 2. **Lesson:** run every new engine on the real reference decks and read the output before writing assertions | fixed |
| ISS-05 | **Observed (M3 validation):** style scores were inflated by double-counting. Lands carried the ramp tag (Wyleth "ramp" = 43); "equipped creature" text counted as an attack payoff (Wyleth scored Aggro with 7 creatures); Auras counted for both Voltron and Enchantress (Uril → Enchantress); incidental combos made Combo the runner-up everywhere. **Fix:** lands are never ramp; attack payoffs exclude attachment text; Enchantress uses non-Aura enchantments; Aggro/Go-wide/Aristocrats require creatures; Combo counts only win/infinite combos and needs 3+. **Verified:** validation went from 11/17 to 13/17 top-1 and 16/17 to 17/17 top-2. **Prevention:** a regression test holds top-2 = 17/17 and top-1 ≥ 12. **Caution:** tuning stopped there to avoid overfitting 17 decks | fixed |
| ISS-04 | **Observed (M2 test):** the owner's Wyleth deck scored Bracket 4 because Kediss (MV 2) + Grafted Exoskeleton (MV 4) totalled 6, the early-combo cutoff. **Root cause:** the heuristic treated Spellbook's "arguably two-card" combos (which need extra conditions; here combat damage, likely repeated) like definite ones. **Fix:** only *definite* two-card combos can be early by cost; any combo Spellbook rates R is early. Rule recorded in `brackets.json`. **Verified:** tests for cheap arguable (→3) vs cheap definite (→4); Wyleth → 3, Lathril → 3. **Lesson:** a deck site's bracket label (Moxfield "Bracket 3") may be the owner's own choice, so it isn't independent evidence | fixed |
| ISS-03 | **Observed (E-08, 30 Nov 2026, live):** Scryfall `/cards/collection` returns *not found* for full split/double-faced names (`Wear // Tear`, `Darkbore Pathway // Slitherbore Pathway`) but finds the front-face name (`Wear`, `Brazen Borrower`). **Root cause:** API behavior. **Fix:** `sources/scryfall.js` sends `frontName()`; results are indexed by full and face names. **Verified:** live test resolves all 100 cards of both owner decks with 0 misses. **Prevention:** a live contract test covers split names. The legacy build only coped because of its per-card fuzzy fallback (slower) | fixed in `app/` |
| ISS-02 | **Observed:** Archidekt link import fails on the live website in iPhone Safari (E-05). **Root cause [I]:** no CORS route works: the direct request is blocked, and the free relays reject or block it. **Correction (build 19, prepared):** the error lists each route's outcome and tells the user to use Archidekt's Export and paste. Direct link import stays a feature of the **iOS app**, where native HTTP isn't subject to CORS (D-05; Archidekt returns 200 to native clients, E-01). **Verified:** stubbed-fetch tests in `governance/tests/fetch_tests.js` (the blocked/401/blocked message, relay success, 404, private). **Prevention:** errors report raw per-route outcomes (CLAUDE.md diagnostics lesson) | build 19 held (D-18): not deployed, kept in history at `b081735` (D-28). In the iOS app, Archidekt links import natively (E-12) |
| ISS-01 | **Observed:** Moxfield's downloaded file imports as 99 cards with no commander (E-04). **Root cause:** `parseDecklist()` treats everything after `SIDEBOARD:` as sideboard, including the trailing commander block that MTGO-style exports put last. **Fix (build 18):** `mtgoCommanderBlock()` treats a final block of 1–2 single-copy lines, after a non-empty sideboard and a blank line, as the commander(s); one-slash split names become `A // B`. **Verified:** 25 harness tests in `governance/tests/import_tests.js`, including regressions for `*CMDR*`, `//Commander` headers, set codes and double-faced names. **Prevention:** each new export format gets a real fixture plus a test before parser changes. This was a pre-existing defect on the live website too | fixed in build 18; **released to `main`** via PR #1 (merge `d7910ac`, 30 Nov 2026); live check pending |

## 8. Risks & open questions

| ID | Item | Owner | Consequence if unresolved |
|---|---|---|---|
| OQ-01 | **Resolved by D-08 (free tier).** Consequences: installs expire after 7 days and must be reinstalled from Xcode; no TestFlight; **no App Store release until paid enrollment** (the objective's App Store step is deferred, not dropped) | owner | — |
| R-03 | **Closed by D-25 (30 Nov 2026):** the share extension doesn't use App Groups, so whether a free Personal Team allows them was never needed or tested. Re-open only if R-10 forces the App Group design | AI | — |
| OQ-02 | **Resolved by D-10 (option a).** History: Moxfield blocks API access (E-01). Options: **(a, recommended)** when a Moxfield link is pasted or shared, the app recognizes it and shows a 2-step guide to Moxfield's text export (More → Export → Copy plain text), which then imports through REQ-IMP-01/05; in parallel the owner asks Moxfield for API access, and REQ-IMP-03 is upgraded if they grant it. **(b)** Defer Moxfield entirely. **(c)** Bypass Cloudflare: rejected (bypasses the site's access control; would break unpredictably) | owner | Changes an accepted requirement, so the owner must decide |
| OQ-03 | **Resolved by D-07** | owner | — |
| OQ-04 | Moving saved decks from the Safari Home Screen version into the app: storage is separate, so they won't carry over automatically | owner | Users lose saved decks unless an export/import feature is added |
| R-01 | Apple guideline 4.2 ("minimum functionality") can reject apps that look like a web wrapper | AI | Mitigated by the share extension, file handling and offline data |
| R-04 | **[I] from E-05:** the EDHREC fallback uses the same corsproxy.io relay. If that relay rejects production sites, EDHREC's route 2 silently fails too, and the committed `edhrec/<slug>.json` cache is what actually serves users. This bears on the CLAUDE.md backlog item "confirm EDHREC live/relay fetch" | AI | Commanders outside the ~300 cached ones may get no synergy data on the website |
| R-10 | (Logged as R-09 on 30 Nov 2026, renumbered: the Design doc already uses R-09.) [I] Opening the containing app from a share extension via the responder chain isn't a documented API. Apple could reject it at App Store review (guideline 2.5.1), or a future iOS could break it (the older `-openURL:` already stopped working in iOS 18). The clipboard fallback keeps the import possible if it breaks | AI | At submission: switch to the App Group design (save the deck, the user taps to open Deck Lab) if review objects |
| R-02 | Bundled data goes stale | AI | Mitigated by REQ-APP-04 (live fetch, bundled fallback) |

## 9. Test & readiness tracker

| Test | Scenario | Env | Status |
|---|---|---|---|
| T-01 | Paste a 100-card list, both a plain list and a Moxfield export | cloud harness; device | **passed** (build 18, 25/25, 30 Nov 2026; re-run against build 18 before the D-28 merge: 25/25). **Device: passed** (Copy for Moxfield → Paste from clipboard, E-14/E-15) |
| T-02 | Open a `.txt` deck from Files | device | **passed** on iPhone (D4 Open a file, D5 Share → Deck Lab; E-12) |
| T-03 | Moxfield URL shows the export guide | headless Chromium | **passed** (build 18) |
| T-04 | Archidekt URL: public, private, deleted | cloud harness; **live web: FAILED** (E-05, ISS-02); **iOS app: public deck passed** (D2, about 5 s, E-12); private/deleted not run on device | **conversion passed** (fixture plus synthetic partners/maybeboard/deleted/private). Live fetch: **not verified** (cloud network blocked; the failure message was shown correctly in headless Chromium) |
| T-05 | Share from Safari, the Moxfield app and Notes | device | **passed for Safari (Archidekt link) and Notes (text)**, plus cold start and background (E-13). Moxfield: the link arrives and the export guide shows, as designed (D-10). Sharing from the Moxfield *app* itself wasn't distinguished from Moxfield in Safari |
| T-06 | Offline, bad URL, unsupported site, empty file | device | **offline passed** (D7, E-12); bad URL, unsupported site and empty file not run |
| T-07 | Same list analyzed on web and in the app gives identical output | device + web | not run |
| T-08 | Website regression check after the app-mode changes | web | not run |
| T-09 | Data loads live in the app; falls back to the bundled copy in airplane mode | device | **passed** (D2 live load; D7 airplane mode loaded from cache or showed a clear message; E-12) |
| T-10 | Saved decks persist after a force-quit and a device restart | device | **force-quit passed** (D6, E-12); device restart not run |

Harness-level tests (`node --check` and stubbed function tests, as described in CLAUDE.md) run in the cloud container before anything goes to the Mac.
