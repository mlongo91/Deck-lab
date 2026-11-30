# Deck Lab — Requirements Register v2

**Version:** 1.0 (approved D-20) · **M1 status recorded 30 Nov 2026** · **Date:** 30 Nov 2026 · **Supersedes:** §4 of `01_DLAB_Project_Control.md`
**Basis:** objectives O1–O5 (Foundation Review), decisions D-14 to D-19, evidence E-01 to E-07.
**Status values:** proposed → accepted (owner) → built → verified. **Priority:** M = must for v1, S = should, L = later.

## Evidence added for this register

- **[F] E-07 (30 Nov 2026, live probes from the cloud):**
  - **Scryfall:** `otag:` oracle-tag search works (`otag:ramp id:g f:commander` returns 1,038 cards). Card objects carry `game_changer` and `keywords`, but **not** oracle tags, so tags have to be gathered by search.
  - **EDHREC** commander JSON includes `taglinks`/`tag_counts` (themes with deck counts; for Lathril: Elves 3,277 · Tokens 1,853 · Aggro 579 …), `bracket_counts`, and card lists with `synergy`, `lift`, `num_decks` and `potential_decks`.
  - **Commander Spellbook** live API: `POST /find-my-combos` returns `included`, `almostIncluded` (and variants that add colors or change commanders), each combo with `produces`, `bracketTag`, `manaValueNeeded` and `popularity`. `POST /estimate-bracket` returns a `bracketTag` plus per-card `gameChanger`, `massLandDenial` and `extraTurn` flags. Both answered a native client (curl). The meaning of the `bracketTag` letters is **[U]**.
  - **WotC Commander Brackets update, 21 Oct 2025** (magic.wizards.com): tutor limits removed (efficient tutors are covered by Game Changers). Brackets are described by expectations plus a minimum game length: B1 ≥ 9 turns, B2 ≥ 8, B3 ≥ 6, B4 ≥ 4, B5 any. "Instead of wondering what 'no early-game combos' means … not ones that tend to happen in the first six turns" (B3). The 9 Feb 2026 update kept the bracket levels unchanged (Biorhythm added to the Game Changers list).

## Status after M1 (30 Nov 2026, cloud)

Built and tested: **IMP-01, IMP-07, IMP-08 (parsing only), IMP-06 (engine errors), RUL-01–RUL-07, RUL-09, DAT-01, DAT-02, DAT-03 (cache layer)**. Evidence: `npm test` 29/29 offline, `npm run test:live` 4/4 live (both owner decks resolve with 0 misses and pass legality), mutation checks on the eligibility, Background, Rulebreaker, singleton and trailing-commander logic each turn a test red, and the modules load in headless Chromium.
Not yet: RUL-08 (companion requirement is a warning only), RUL-10 (UI copy), device items (IMP-02/03/05), WebKit check (not installed in the cloud container).

## Status after M2 (30 Nov 2026, cloud)

Built and tested: **BRK-01 to BRK-06, DAT-04** (roles.json plus weekly workflow), the Spellbook adapter, and **BRK-07 data** (Spellbook's estimate is carried through; the UI explanation comes in M5). Evidence: `npm test` 42/42, `npm run test:live` 7/7. Reference results: Wyleth → Bracket 3 (1 Game Changer, 1 late arguable two-card combo); Lathril → Bracket 3 (3 Game Changers).

## Status after M3 (30 Nov 2026, cloud)

Built and tested: **STY-01** (17 styles + Kindred in `styles.json`; validation 13/17 top-1, 17/17 top-2 on deck evidence alone; Spellslinger has no validation deck yet), **STY-02, STY-03, STY-04, STY-05**, and the EDHREC adapter. Evidence: `npm test` 47/47, `npm run test:live` 9/9.

## Status after M4 (30 Nov 2026, cloud)

Built and tested: **REC-01 to REC-07** (`engine/recommend.js`, `data/recommend.json`), IMP-03 at the engine/adapter level (`sources/archidekt.js`, live), and `app/pipeline.js` (sources → engine, failing gracefully). Evidence: `npm test` 56/56, `npm run test:live` 12/12, including end-to-end runs on the owner's Archidekt link and Moxfield text. REC-06 is proven by applying the suggested swaps and re-grading: both owner decks reach Bracket 2. NF-02 timing in the cloud: 4.8 s cold analysis plus 5.0 s cold recommendations; 0.4 s cached. Device timing is pending (M7).

## Status after M6b (30 Nov 2026, owner's iPhone)

Built: **IMP-05** through the share extension `ios/App/ShareExtension/` (D-25). Evidence (E-13): sharing from Safari (Archidekt link) and Notes (decklist) imports, on a cold start and with the app in the background. A shared Moxfield link reaches the app and shows the export guide (D-10). `npm test` 64/64.

## Status after M5 (30 Nov 2026, cloud)

Built: the UI under `app/` (`index.html`, `ui/main.js`, `ui/dom.js`, `ui/styles.css`) and the platform layer (`platform/storage.js`: Preferences/localStorage for saved decks, IndexedDB for the cache, deck export/import; `platform/share.js`: the inbound-deck hook for M6). Screens: import (paste, open file, saved decks), commander picker (including partner pairs), and tabs for overview, legality (with CR citations), bracket (reasons, combos, Spellbook second opinion, caveats), style (confidence, evidence, EDHREC themes), improve (goal, target, style, budget → swaps/adds/cuts) and deck (grouped, with roles), plus a card sheet. The footer carries the Fan Content Policy notice and source credits (DAT-06).
Evidence: `tests/ui/screens.mjs` drives the real app in headless Chromium at 390×844: 14 screens, 0 page errors, no horizontal overflow, dark and light. `npm test` 57/57. Partly met: **NF-01**; **NF-06** (labels, roles and focus states are in place; VoiceOver and Dynamic Type need the device); **RUL-10** (UI copy says "assessment", not fact). Device-only items remain for M6–M7.

## O1 — Import (iOS)

| ID | P | Requirement | Acceptance test |
|---|---|---|---|
| IMP-01 | M | Paste plain text in any common export format (Moxfield, Archidekt, MTGO, Arena, plain) | Fixture suite: correct total, commander(s) and sideboard exclusion for each format |
| IMP-02 | M | Open a `.txt`/`.dek` file from Files or "Open in Deck Lab" | Device: open the fixture file and get the expected 100 cards |
| IMP-03 | M | Paste or share an Archidekt link; fetch natively (contract C-ARCH-01) | Device: owner's deck 6182278 gives 100 cards with Lathril as commander |
| IMP-04 | M | Moxfield link: recognize it and guide the user to the export (D-10) | The guide appears for any `moxfield.com/decks/…` |
| IMP-05 | M | Receive text or a link from the iOS share sheet (Safari, Moxfield app, Notes) | Device: share from each source and the deck loads (or the guide shows) |
| IMP-06 | M | A failed import names the cause and never leaves a half-loaded deck | Tests: offline, 404, private, unsupported, empty, junk |
| IMP-07 | M | Commanders identified from all marking conventions: `*CMDR*`, a Commander section, the MTGO trailing block, the Archidekt premier category, or a picker if ambiguous | Fixture suite |
| IMP-08 | S | Companion detected (sideboard/companion section) and kept apart from the 100 | Fixture with a companion |
| IMP-09 | L | Other sites (MTGGoldfish, TappedOut, Deckstats) if their APIs allow it | Feasibility spike per site |

## O2 — Rules and legality (each check cites its CR rule)

| ID | P | Requirement | Acceptance test |
|---|---|---|---|
| RUL-01 | M | 100 cards including commander(s) (903.5a, 702.124b) | 99/100/101 cases |
| RUL-02 | M | Singleton except basics and "any number"/"up to N" cards (903.5b) | Duplicates, Relentless Rats, Seven Dwarves |
| RUL-03 | M | Color identity per 903.4 (mana symbols in cost and text, color indicator, back faces, ignoring reminder text), taken from Scryfall `color_identity` | Off-color and hybrid cases |
| RUL-04 | M | Commander eligibility per 903.3 using the **front face**: legendary creature, Vehicle, or Spacecraft with P/T, or "can be your commander" (903.3a) | Fixes R-DFC; Vehicle, Spacecraft, planeswalker-with-text cases |
| RUL-05 | M | All partner variants per 702.124h–m: partner, each `partner—[text]`, partner with, **choose a Background + legendary Background** (fixes R-BG), **Doctor's companion + a Time Lord Doctor with no other creature types** (fixes R-DOC); never more than 2 (702.124g) | One case per variant, plus invalid mixes (702.124f) |
| RUL-06 | M | Banned or not-legal status from Scryfall `legalities.commander` | Banned-card case |
| RUL-07 | S | Rulebreaker / commander-granted deck-building permissions (903.5e) | Seluma (Angels of any identity, any basic lands) case (fixes R-RB) |
| RUL-08 | S | Companion requirements (702.139) checked against the 99 | One companion pass and one fail |
| RUL-09 | M | Every legality message cites its rule number and is worded for players | Review |
| RUL-10 | M | **Honesty limit:** the app explains card roles and known combos; it does not claim to simulate card interactions | UI copy review |

## O3 — Bracket and play style

| ID | P | Requirement | Acceptance test |
|---|---|---|---|
| BRK-01 | M | Bracket rules kept as **versioned data** (`brackets.json`: source URL, date, Game Changer cap, turn floors, restrictions), not code | Changing the data file changes the result without code changes |
| BRK-02 | M | Game Changers from Scryfall `game_changer` (live), cross-checked against Spellbook's per-card flag | Demonic Tutor is flagged |
| BRK-03 | M | Mass land denial and extra turns from Spellbook's per-card flags, with Scryfall text as a fallback | Armageddon, Time Warp |
| BRK-04 | M | Two-card combos from Spellbook `find-my-combos.included`; flagged as **"could end the game before turn N"** from `manaValueNeeded` and the bracket's turn floor; stated as an estimate | Thoracle + Consultation flagged early |
| BRK-05 | M | **No tutor-count rule** (WotC, 21 Oct 2025) | A deck with 6 non-Game Changer tutors isn't bumped |
| BRK-06 | M | Output: the bracket **floor** the list proves, each reason with the cards involved, and the statement that Bracket 1 vs 2 and "bracketing up" depend on intent the app can't see | Review |
| BRK-07 | S | Show Spellbook's `estimate-bracket` result beside ours and explain any disagreement | Fixture where they differ |
| STY-01 | M | Play style is scored from a **style catalog kept as data** (≥ 15 styles: Voltron, Go-wide/Tokens, Tribal, Aristocrats, +1/+1 Counters, Spellslinger, Storm, Reanimator, Landfall, Artifacts, Enchantress, Stax, Control, Group Hug, Mill, Lifegain, Big Mana/Ramp, Combo) | Each style has at least one fixture deck that ranks it first |
| STY-02 | M | Inputs: card roles (Scryfall oracle tags + type-line facts), creature-type concentration, and EDHREC theme counts for the commander as a prior | — |
| STY-03 | M | Output: top 1–3 styles with a confidence and the **evidence cards**; labelled as an assessment, not a fact | UI review |
| STY-04 | M | Tribal detected from creature-type concentration and from the commander's own type references | Owner's Golgari Elf Tribal deck ranks Tribal (Elves) first or second |
| STY-05 | M | Owner's decks as reference fixtures: Wyleth → Voltron, Lathril → Elves Tribal | Both pass |

## O4 — Recommendations (driven by the user's goal)

| ID | P | Requirement | Acceptance test |
|---|---|---|---|
| REC-01 | M | The user picks a goal first: **Stay in bracket & improve** · **Move to bracket N** (up or down) · **Strengthen style X** · **Fill gaps** · **Find cuts** | Each goal produces a different list |
| REC-02 | M | Candidate sources: EDHREC commander card lists (synergy, inclusion), Spellbook `almostIncluded` (combo completions), and Scryfall role searches within the color identity | — |
| REC-03 | M | Every candidate is re-validated: commander-legal, color identity, not already in the deck, budget, **and bracket impact** (is it a Game Changer, does it complete a combo, would it push the deck past the target) | Nothing shown breaks a filter |
| REC-04 | M | Every recommendation shows its reason and source | Review |
| REC-05 | M | Cuts: low EDHREC inclusion and synergy, no role, off-style (e.g. a type payoff with no matching creatures), with the reason given | **(revised, D-21)** A kindred payoff for a type the deck lacks is flagged (Elvish Archdruid with no Elves); a card that makes its own tokens of that type isn't (Avenger of Zendikar makes Plants); a type lord in its own kindred deck isn't (Imperious Perfect in Lathril) |
| REC-06 | M | "Move down" goal: name the cards responsible for the higher bracket and suggest replacements that keep the same role | B4 deck → B3 plan |
| REC-07 | S | Swap pairs (cut X → add Y) that keep the deck at 100 cards | — |
| REC-08 | L | AI-written narrative (D-17, deferred). The engine exposes a structured summary it could consume | — |

## O5 — Sources and data

| ID | P | Requirement | Acceptance test |
|---|---|---|---|
| DAT-01 | M | Live sources through one HTTP layer: native HTTP in the app, `fetch` in the test harness | — |
| DAT-02 | M | A descriptive `User-Agent` and `Accept` header; Scryfall rate limit respected (≤ 10 req/s, ~100 ms spacing); batched `/cards/collection` | Request log |
| DAT-03 | M | Cache with expiry dates (cards 7 days, EDHREC 7 days, combos 1 day), so a repeat analysis is fast and works offline | Second run in airplane mode |
| DAT-04 | M | Card roles: a scheduled GitHub Action bakes `roles.json` (card name → role tags) from Scryfall `otag:` searches; the app bundles it and refreshes it | Workflow run + size budget ≤ 1 MB |
| DAT-05 | S | Offline fallback: a bundled 2-card combo snapshot (existing `combos.json`) when Spellbook is unreachable | Airplane-mode bracket result marked "offline data" |
| DAT-06 | M | Credit and terms: Scryfall, EDHREC, Commander Spellbook and Archidekt credited; WotC Fan Content Policy notice; free app | Review |

## Non-functional

| ID | P | Requirement |
|---|---|---|
| NF-01 | M | Mobile-first iPhone layout that **sizes to any iPhone width** (owner, 30 Nov 2026): nothing cut off or scrolling sideways from 375 pt (SE) to 440 pt (Pro Max), checked down to 320 pt; works one-handed |
| NF-02 | M | Full analysis of a 100-card deck in under 10 s on a warm cache, under 20 s on a cold one (cellular) |
| NF-03 | M | Engine modules are pure functions with unit tests runnable with `node --test`; there are no runtime dependencies |
| NF-04 | M | No build step (D-15): native ES modules |
| NF-05 | M | Saved decks are kept on the device only (Capacitor Preferences), with export and import |
| NF-06 | M | Accessibility: Dynamic Type friendly, color is never the only signal, VoiceOver labels on controls |
