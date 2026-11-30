# Deck Lab — Foundation Review against the restated objectives

**Version:** 1.0 · **Date:** 30 Nov 2026 · **Trigger:** the owner restated the objectives (O1–O5) and asked whether to continue from the current foundation or start again.
**Reviewed:** `index.html` build 19 (1,667 lines, about 95 KB), the data workflows, and the Comprehensive Rules dated 6 Nov 2026 (rules 903 and 702.124).
**Labels:** [F] verified here · [I] inference · [U] unverified.

## Objectives (owner, 30 Nov 2026)

- **O1:** An iOS app that recognizes and accepts a Commander deck as a file or a link.
- **O2:** Rules-level understanding of the Commander format: rules, legality, interactions.
- **O3:** Grade the deck on the WotC Bracket system and identify its play style (Voltron, go-wide, and so on).
- **O4:** Recommendations driven by the user's goal: reach a target bracket, find strong additions, or spot cards that don't fit.
- **O5:** Draw on outside sources (Scryfall, EDHREC, Commander Spellbook, and others).

## Verdict

**Keep the data foundation and the domain knowledge. Rebuild the application structure and the analysis engine.** It is neither "continue as is" nor "start from zero".

## What is sound (keep)

| Area | Evidence |
|---|---|
| Source choices | Scryfall supplies legality, color identity and the official `game_changer` flag live; nothing is hard-coded that WotC controls [F] |
| Validation principle | Every suggestion is re-checked against Scryfall for legality, color identity and budget before it's shown [F] |
| Core legality | 100 cards (903.5a), singleton with the basic-land exception (903.5b), color identity (903.5c), commander types including Vehicle and Spacecraft (903.3), and most partner variants (702.124f–j) [F] |
| Import | Parser plus Archidekt contract, 25 harness tests, real-deck fixtures [F] |
| Combo pipeline | Commander Spellbook bulk data refreshed by GitHub Actions [F] |

## Defects and limits, by objective

**O1 Import**
- Website link import is blocked by the browser's cross-origin rules (ISS-02). Native HTTP in the app removes this [F E-01/E-05].
- Moxfield blocks every outside client [F E-01].

**O2 Rules.** Defects found by checking the code against the 6 Nov 2026 rules:
- **R-BG:** a Background commander is rejected as an illegal commander. `eligibleCommander()` requires a creature, Vehicle or Spacecraft, but 702.124k allows a legendary Background enchantment alongside a "choose a Background" commander [I, from reading the code].
- **R-RB:** "Rulebreaker" deck-construction abilities (903.5e, e.g. Seluma, Light of Aysen) aren't handled, so legal decks get false color-identity errors [F: no code path exists].
- **R-DFC:** a double-faced card is treated as legendary if *either* face is, so a card whose back face alone is a legendary creature can pass as a commander [I].
- **R-DOC:** Doctor's companion doesn't check "Time Lord Doctor with no other creature types" (702.124m) [F].
- **R-COMP:** companions are thrown away with the sideboard. 903.5f (no sideboards) plus companion rules 702.139 mean companions need their own handling [F].
- **Limit:** "interactions" are understood only through regular expressions over card text. No app has a full rules engine for card interactions. The realistic level is **card roles + known combos + synergy data**, presented honestly.

**O3 Bracket and play style**
- **B-TUT (defect):** `assessBracket()` raises a deck to Bracket 3 for more than 2 tutors and to Bracket 4 for more than 4. Third-party sources consistently report that **tutor limits were removed from all brackets in the October 2025 update**, with the strongest tutors now on the Game Changers list. The list was last updated 9 Feb 2026 (Farewell and Biorhythm added, 53 cards) [U: confirm on WotC's own page].
- **B-SPD:** whether a combo is "early" or "late" is judged by total mana value of 5 or less. That's crude, and Bracket 3's combo rule is reported inconsistently by third parties [U].
- **B-1v2:** Bracket 1 versus 2 is largely about the deck-builder's intent and can't be detected from a list. The UI must say so.
- **P-ARCH (structural):** play style comes from 7 regex patterns, chosen winner-take-all. Two separate detectors (`deckArchetype()` and `deckStrategies()`) use different thresholds and can disagree. There's no detection for **tribal** (the owner's own deck is *Golgari Elf Tribal*), go-wide, stax, group hug, control, storm or mill as a strategy.

**O4 Recommendations.** Partly present: a target bracket, a budget, the weakest cards by EDHREC deck counts, and an off-theme filter. Branches specific to Voltron are hard-coded. There's no explicit "what is your goal?" step.

**O5 Sources**
- The EDHREC browser relay is probably failing silently (R-04).
- Three-card combos need a 6.5 MB file.
- Native app requests can call live sources directly. The Scryfall community tags (`otag:` search) also give a sturdier way to classify card roles than regular expressions [U: check coverage and rate limits].

**Structure**
- Everything is one file with one mutable global state object (`S`) and HTML built by string concatenation.
- Tests have to cut functions out of the file with regular expressions to run them.
- That design suited zero-tooling GitHub Pages hosting. It now blocks testability, which is what O2–O4 need most.

## Options

| | Option | For | Against |
|---|---|---|---|
| A | Wrap the current file as is | Fastest route to the phone | Carries every defect above; the archetype engine can't grow |
| **B (recommended)** | **Re-foundation on the same stack:** plain JS modules (no build step) for the engine (parse → rules → roles → bracket → style → recommendations), data adapters, a new mobile-first UI, and the approved Capacitor shell | Each engine module unit-tested in the cloud; reuses the proven parser, the Archidekt contract, Scryfall batching and the legality core; the approved architecture (D-05) still holds | A few weeks of rebuild before new features |
| C | Native Swift rewrite | Best native feel | Every change needs the owner's Mac; can't be built or tested in the cloud; the owner isn't coding; much slower iteration |

## Decisions required from the owner

1. Option A, B or C.
2. Drop the single-file rule, keeping no build step? (B needs this.)
3. Keep the website as a supported product, or make it app-first with the web build as a test harness only?
4. An AI-written play-style narrative (Claude API) later? It needs a small server so no API key ships inside the app, plus running costs. Recommendation: defer, and design the engine so it can be added.
5. Build 19 (Archidekt diagnostics) is still waiting to merge. It's independent of this decision. *(Update, 30 Nov 2026: held by D-18 and not deployed when the branch merged, D-28; kept in history at `b081735`.)*
