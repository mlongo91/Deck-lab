# Deck Lab — M6 Mac Guide: put the app on your iPhone

**Version:** 1.1 (M6b and paste results added) · **Date:** 30 Nov 2026 · **For:** the owner's Mac (Xcode 27.2) and iPhone · **Time:** about 30 minutes the first time

What's already prepared in the repo (on `main` since D-28; first prepared on branch `claude/new-project-p6a7ki`): the Xcode project (`ios/`, made with Capacitor 8.6.3 using Swift Package Manager, so no CocoaPods), app id `io.github.mlongo91.decklab`, display name "Deck Lab", iOS 17 or later (D-24; originally iOS 15), "Open in Deck Lab" for text files, and a `decklab://` link for the share extension later (M6b).

Work through the steps in order. After each **Expect**, stop if what you see is different. Send me a screenshot or the exact text and we'll fix it before going on.

---

## Part A: one-time setup in Terminal

**A1. Node.js 22 or newer**
```bash
node -v
```
**Expect:** `v22.x` or higher. If you get "command not found" or a lower number, install the **LTS** version from https://nodejs.org (the macOS installer), open a **new** Terminal window, and run `node -v` again.

**A2. Get the latest code.** If your `Deck-lab` folder is already a git clone:
```bash
cd ~/PATH/TO/Deck-lab            # the folder you added to Remote Control
git fetch origin
git checkout main
git pull
```
If it isn't a clone (or `git` says "not a git repository"):
```bash
mkdir -p ~/Developer && cd ~/Developer
git clone https://github.com/mlongo91/Deck-lab.git
cd Deck-lab
```
(The iOS work has been on `main` since D-28. Before that, these steps checked out `claude/new-project-p6a7ki`.)
**Expect:** this prints `App.xcodeproj`:
```bash
ls ios/App
```

**A3. Install the iOS shell's packages**
```bash
npm install
```
**Expect:** `added … packages` with no red `ERR!` lines. (Warnings in yellow are fine.)

**A4. Copy the app into the Xcode project**
```bash
npx cap sync ios
```
**Expect:** lines ending with `✔ Copying web assets from app to ios/App/App/public`, `Found 2 Capacitor plugins for ios: @capacitor/preferences, @capacitor/app` and `Sync finished`.

**A5. Open Xcode**
```bash
npx cap open ios
```
**Expect:** Xcode opens the **App** project. The first time, the bar at the top says "Resolving Package Graph" or "Fetching capacitor-swift-pm". Wait until it finishes, which can take a minute or two.

## Part B: sign with your free Apple ID (one time)

**B1.** Xcode menu → **Settings…** (⌘,) → **Accounts** → **+** → **Apple Account** → sign in.
**Expect:** your name with **(Personal Team)** under it.

**B2.** In Xcode's left sidebar, click the blue **App** project icon. Under **TARGETS**, select **App**, then open the **Signing & Capabilities** tab.
- Tick **Automatically manage signing**.
- **Team:** choose *Your Name (Personal Team)*.

**Expect:** Bundle Identifier `io.github.mlongo91.decklab`, and no red error under Signing.
- If it says the identifier **isn't available**, change it to `io.github.mlongo91.decklab.` followed by your initials (for example `.ab`), tell me what you used, and I'll update the project to match.

## Part C: run it on your iPhone

**C1.** Plug the iPhone into the Mac and unlock it. If it asks **Trust This Computer?**, tap **Trust**.

**C2.** On the iPhone: **Settings → Privacy & Security → Developer Mode → On**, then restart when asked. If Developer Mode isn't listed, do C3 once; the option appears after the first attempt.

**C3.** In Xcode's top toolbar, choose your **iPhone** as the run destination (not a simulator), then press **▶** (⌘R).
**Expect:** "Build Succeeded" (the first build takes a few minutes), and Deck Lab opens on the phone.

**C4.** If the iPhone says **Untrusted Developer**: **Settings → General → VPN & Device Management →** your Apple ID **→ Trust**, then press ▶ again.

> **After pulling new code:** run `npx cap sync ios` before building, so the app's web files and native plugins in `ios/` match `app/` and `package.json`. After signing, Xcode writes your team ID (`DEVELOPMENT_TEAM`) into `ios/App/App.xcodeproj/project.pbxproj`. Leave those lines uncommitted; the repo is public (ISS-10).

> **Free Apple ID limits:** the app stops opening after **7 days**. Plug in and press ▶ again to renew it (nothing is lost). You can have at most 3 apps installed this way at once.

## Part D: checks on the phone (tell me each result)

| # | Do this | Expect |
|---|---|---|
| D1 | Scroll to the bottom of the first screen | Small text: **"Deck Lab 0.2.0 · ios app · native HTTP on"**. Tell me the exact words. This shows the app uses native requests, which Spellbook, EDHREC and Archidekt need. |
| D2 | Paste `https://archidekt.com/decks/6182278/golgari_elf_tribal`, tap **Analyze deck**, and time it roughly | Lathril · **Legal** · **Bracket 3** · **Kindred / Tribal (Elves)**, with no yellow "unreachable" notes. About how many seconds? |
| D3 | **Improve** → **Suggest** | Swaps, adds and cuts appear |
| D4 | Save your Moxfield Wyleth `.txt` into the Files app. In Deck Lab, tap **Open a file** and pick it | Wyleth · Legal · Bracket 3 · **Voltron** |
| D5 | In the **Files** app, long-press that `.txt` → **Share** → look for **Deck Lab** in the app row (or under "More") | Deck Lab opens and analyzes it. If Deck Lab isn't listed, just tell me. |
| D6 | Tap **Save deck**, swipe Deck Lab away (force quit), then reopen it | The deck is listed under **Saved decks** |
| D7 | Turn on Airplane Mode and open the saved deck | Either it loads from the cache, or a clear message appears; never a blank screen |
| D8 | Rotate the phone, and try your largest text size (Settings → Display → Text Size) | Nothing cut off |

If anything fails: take a screenshot, and in Xcode open **View → Debug Area → Activate Console** and copy the red lines.

---

**Next, after Part D passes (M6b):** the share-sheet extension, so "Share → Deck Lab" works from Safari and the Moxfield app. That's a small Swift addition that I'll prepare. Whether it works on a free Apple ID (R-03) is the first thing we'll find out.

---

## Results: first run, 30 Nov 2026 (owner's Mac + iPhone 16 Pro)

| Step | Result |
|---|---|
| A1 | Node wasn't installed at first (`/bin/bash: node: command not found`). The owner installed the LTS `.pkg`; then `v26.13.1` (npm 11.20.0) |
| A2 | `git fetch` brought in `claude/new-project-p6a7ki`; it was checked out and `Already up to date`; `ios/App/App.xcodeproj` present |
| A3 | `added 100 packages`, `found 0 vulnerabilities`, no `ERR!` |
| A4 | `Copying web assets from app to ios/App/App/public`, `Found 2 Capacitor plugins for ios: @capacitor/preferences@8.0.1, @capacitor/app@8.1.2`, `Sync finished` |
| A5 | Xcode 27.2 (27B52) opened the workspace; `capacitor-swift-pm` resolved at 8.6.3 |
| B1–B2 | Signed with the free Personal Team; bundle ID unchanged; no errors |
| C | `xcodebuild` Debug for the iPhone: `** BUILD SUCCEEDED **` (one benign warning: `Metadata extraction skipped, no AppIntents.framework dependency found`); installed and launched with `xcrun devicectl`; C4 not needed |
| D1 | **Pass**: footer reads "Deck Lab 0.2.0 · ios app · native HTTP on" (screenshot) |
| D2 | About **5 seconds** (owner's timing) |
| D3–D8 | **Pass** (owner) |

Follow-up from this run: ISS-10, closed by D-24 (minimum iOS is now 17.0; the team ID is kept out of the committed project file). See `01_DLAB_Project_Control.md` §6–7.

To rebuild from Terminal instead of pressing ▶ (replace the device id with yours from `xcrun devicectl list devices`):
```bash
cd ios/App && xcodebuild -project App.xcodeproj -scheme App -configuration Debug -destination 'id=<DEVICE-UDID>' -allowProvisioningUpdates build
```

---

## M6b: share extension (30 Nov 2026)

Built on the Mac by the Claude Code session: target `ShareExtension` (`ios/App/ShareExtension/`, bundle ID `io.github.mlongo91.decklab.share`), embedded in the app. No extra signing steps were needed: Xcode registered the extension's ID under the free Personal Team automatically. The free-team 7-day renewal covers the extension too.

| # | Check | Result |
|---|---|---|
| S1 | Safari → Archidekt deck → Share → Deck Lab | **Pass** |
| S2 | Notes → decklist → Share → Deck Lab | **Pass** |
| S3 | Moxfield deck → Share → Deck Lab | Link arrives; the Moxfield export guide shows (designed behavior, D-10; Moxfield blocks direct reads). Owner reported it as not working because nothing was imported |
| S4 | S1 with Deck Lab force-quit first | **Pass** |
| S5 | Share while Deck Lab is in the background | **Pass** |

If Deck Lab isn't in a share sheet: tap **More** at the end of the app row and switch Deck Lab on.

### Paste from clipboard (Moxfield), 30 Nov 2026

How to import a Moxfield deck: in Moxfield, open the deck → **More → Export → Copy for Moxfield** (this copies the deck's text). Open Deck Lab and tap **Paste from clipboard** on the main screen, then pick the commander. A Moxfield *link* can't be read (Moxfield blocks it); Deck Lab shows a guide pointing to the steps above. Re-checked after moving the button to the main screen (E-15): **worked**.

| # | Check | Result |
|---|---|---|
| P1 | Copy for Moxfield → Paste from clipboard | **Pass** (second build: native clipboard). The first build's web clipboard read didn't work on device |
| P2 | One copied word → Paste from clipboard | No "Allow Paste" prompt appeared; no blank screen |
| P3 | Tap into the text box | **Pass**: no zoom (ISS-11 fixed) |
