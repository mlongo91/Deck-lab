# Commander Deck Lab

A deck analyzer for Magic: The Gathering Commander.

- **Website (legacy build 18):** https://mlongo91.github.io/Deck-lab/ is a single static
  page with no install and no account. It's frozen: new work goes into the iOS app.
- **iOS app (in development):** a rebuild under `app/`, wrapped for iPhone with Capacitor
  (`ios/`). It adds Archidekt link import, Share → Deck Lab, and Paste from clipboard for
  Moxfield exports. Start at `governance/00_DLAB_Project_Index.md`; the Mac/iPhone setup
  is `governance/05_DLAB_M6_Mac_Guide.md`.

## What it does

- Paste a decklist (plain text or a Moxfield/Archidekt export)
- Checks Commander legality — singleton, color identity, banned list
- Rates the deck against the official Bracket 1–5 system
- Finds two- and three-card combos and shows what one card away looks like
- Reads what the deck is actually trying to do and suggests upgrades that
  fit it, with a specific card to cut for each addition
- Stage swaps, re-analyze, and save the result — or discard and start over

All card data is live from Scryfall. Combo and synergy data are refreshed
by scheduled GitHub Actions in this repo (see `CLAUDE.md` for how and why).

## Updating the legacy website

`index.html` is the whole website — edit it, commit, push. GitHub Pages
redeploys automatically within a minute or two. There's a build number
near the top of the page; bump it on every change so it's easy to tell
whether the live site actually picked up an edit.

## Developing this further

See `CLAUDE.md` for the architecture, the current known limitations, and
the backlog — it's written for whoever (or whatever) picks this project
up next.
