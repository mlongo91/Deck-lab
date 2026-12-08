# Deck Lab — Remaining Device Checks (T-04, T-06, T-07, T-10)

**Version:** 1.0 · **Date:** 8 Dec 2026 · **Time:** about 15 minutes · **For:** the owner's iPhone

These close the last device tests in `01_DLAB_Project_Control.md` §9. Each expected message below was produced by running the same app code in the cloud on 8 Dec 2026, so the wording should match exactly.

## Step 0: install the latest build (the copy from 30 Nov has expired)

The free Apple ID install stops opening after 7 days. This build also adds a new check (a text file that isn't a decklist is now rejected clearly). On the Mac, in your **local Claude Code session** in the Deck-lab folder, say:

> Pull the latest `claude/new-project-p6a7ki`, run `npx cap sync ios`, then build and install on my iPhone (the Mac build loop in CLAUDE.md). Don't commit any DEVELOPMENT_TEAM lines.

Or do it by hand: `git pull`, then `npx cap sync ios`, then `npx cap open ios`, then press ▶ with the iPhone selected.

**Expect:** Deck Lab opens. The bottom line of the first screen reads `Deck Lab 0.2.0 · ios app · native HTTP on`.

## The checks

| # | Test | Do this | Expect (exact app text) |
|---|---|---|---|
| C1 | T-04 deleted deck | Paste `https://archidekt.com/decks/999999999/gone` and tap **Analyze deck** | "Archidekt couldn’t find that deck. Check the link, or whether it was deleted." |
| C2 | T-04 private deck | In Archidekt, set one of your decks to **Private**, then paste its link into Deck Lab. **Set it back to public afterwards.** | "That Archidekt deck is private. Make it public in Archidekt, or export it and paste the list." (If you get the "couldn’t find" message instead, tell me which one; Archidekt may answer private decks either way.) |
| C3 | T-06 unsupported link | Paste `https://www.mtggoldfish.com/deck/123456` and analyze | "Deck Lab can import Archidekt links, or a pasted list from any site." |
| C4 | T-06 empty input | In **Notes**, make a blank note → **Share → Deck Lab** | "Paste a decklist or a deck link." (If iOS won’t share a blank note, or Deck Lab opens without a message, that’s fine too; just note which happened.) |
| C5 | T-06 not a decklist | In Notes, type `Milk`, `Eggs`, `Bread` on separate lines → **Share → Deck Lab** | Starts with "This doesn’t look like a decklist: Scryfall didn’t recognize any of the card names (Milk, Eggs, Bread)." |
| C6 | T-06 offline, new link | Turn on **Airplane Mode**, paste `https://archidekt.com/decks/6182278/golgari_elf_tribal`, and analyze. Turn Airplane Mode off afterwards. | "Couldn’t reach Archidekt. Check your connection and try again." Never a blank screen or endless spinner. |
| C7 | T-10 restart | Save any deck, then **restart the iPhone** (power off/on) and open Deck Lab | The deck is still under **Saved decks** and opens when tapped |
| C8 | T-07 same results as the cloud | Analyze the Lathril link, then **Improve → Suggest**. Do the same for your Wyleth Moxfield file. | See the table below |

### C8 reference (cloud, live data, 8 Dec 2026)

| Deck | Legal | Bracket | Game Changers | Play style | First 3 "Add" suggestions |
|---|---|---|---|---|---|
| Lathril (Archidekt link) | yes | 3 | Seedborn Muse, Demonic Tutor, Bolas's Citadel | Kindred / Tribal (Elves) · then Go-wide / Tokens, Aggro | Llanowar Elves, Staff of Domination, Champions of the Perfect |
| Wyleth (Moxfield file) | yes | 3 | Enlightened Tutor | Voltron · then Artifacts | Sram, Senior Edificer, Spirit Mantle, Akiri, Fearless Voyager |

Small differences in the suggestion order can happen if EDHREC or Scryfall prices change between 8 Dec and your test (suggestions use live data). Legal, bracket, Game Changers and the top style should match exactly.

## Report back

Reply with each check as **pass** or **fail** (C1–C8), plus a screenshot for any failure. I'll record the results as evidence and close the tests.
