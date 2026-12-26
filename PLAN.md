# Oh Shit! (aka Fuck Ray!) — Score Keeper App

A score keeper for the card game **"Oh Shit!"** (aka **"Fuck Ray!"**), for 3–10 players.
Built first as a single-file HTML page, then packaged as a PWA installable on iPhone.

- **Working directory:** `F:\AI\Projects_WorkingFolders\OS_FR_ScoringApp`
- **Live prototype:** `index.html` (vanilla JS + localStorage, mobile-first)
- **PWA install (tonight):** local Node server on port **8042**, served at `http://192.168.1.250:8042`
- **GitHub repo:** https://github.com/ultgeek/OhShit-Scoring

---

## Game Rules

- **Players:** 3–10.
- **Rounds:** cards dealt per player change round to round. Two selectable styles:
  - **Ladder:** 1 card, up to the max, then back down to 1 (e.g. max 9 → `1,2,…,9,8,…,1`, 17 rounds).
  - **Countdown:** start at the entered number, decrement by 1 each round to 1 (e.g. start 9 → `9,8,…,1`, 9 rounds).
- **Bid:** each player enters a bid per round. Max bid = number of cards dealt that round. Bids are editable.
- **Tricks:** after play, each player's tricks taken are entered.
- **Scoring per round:** `score = tricks taken`, plus a **+10 bonus** if tricks taken exactly equals the bid.
  - Bid 4, take 4 → **14** (4 + 10 bonus).
  - Bid 4, take 3 → **3**.
  - Bid 4, take 5 → **5**.
- **Max cards cap:** entered max cards must be `≤ floor(52 / players)`.
- **Total tricks check:** sum of all players' tricks taken must not exceed `cards` (cards dealt to a single player); legacy check: `≤ cards × players`.
- **Final:** ranked scoreboard, winner(s) highlighted, ties allowed (no tie-breaker).

---

## Files

| File | Purpose |
|---|---|
| `index.html` | App shell (links CSS + JS) |
| `styles.css` | All styles |
| `app.js` | All JavaScript |
| `manifest.webmanifest` | PWA manifest (name, icons, standalone display) |
| `sw.js` | Service worker (offline caching) |
| `icons/` | `icon-192.png`, `icon-512.png`, `apple-icon-180.png` |
| `server.js` | Tiny Node static server for LAN / iPhone install |
| `PLAN.md` | This plan |

---

## Task Checklist

### Phase 1 — Core scoring app (HTML prototype)
1. [x] Ask for number of players (3–10) at start.
2. [x] Enter a name for each player.
3. [x] Round generation: cards dealt increment by 1 from 1 up to the max, then decrement back down to 1 (`2 × max − 1` rounds).
4. [x] Per-player **bid** entry, editable each round.
5. [x] Per-player **tricks taken** entry after the round.
6. [x] Tabulate round scores: 1 point per trick, **+10 bonus** on exact bid.
7. [x] Running total per player across rounds.
8. [x] Final scoreboard with winner (ties allowed, no tie-breaker).
9. [x] localStorage persistence (refresh doesn't lose data).
10. [x] "New game" reset button (keeps player names).

### Phase 2 — iPhone PWA packaging
11. [x] PWA manifest (`manifest.webmanifest`).
12. [x] App icon generation (orange "OS!" — 192 / 512 / 180px Apple touch icon).
13. [x] Service worker (`sw.js`) for offline caching.
14. [x] iOS meta tags (standalone, theme color, apple-mobile-web-app-title).
15. [x] Local Node static server (`server.js`) on port 8042 for LAN install.
16. [x] Rename app to **"Oh Shit! (aka Fuck Ray!)"** (setup heading, title, manifest, iOS title).

### Phase 3 — Validation & round-style enhancements
17. [x] **Max bid/tricks error check** per player (bid & tricks taken must be `0–cards dealt`; over → error message + red border, blocks Record round).
18. [x] **Total tricks check** (sum of tricks taken `≤ cards`; over → banner error + Record blocked. Legacy check: `≤ cards × players`).
19. [x] **Round style selection** (radio buttons, mutually exclusive): Ladder / Countdown.
20. [x] **Number field with ± steppers** below style selection (Minus left, Plus right).
21. [x] **52÷players cap** on the number field (`≤ floor(52/players)`; over → error, blocks Start).
22. [x] **Bid field** defaults to "0" (no placeholder helper text).
23. [x] **Tricks field** defaults to blank (no placeholder helper text).
24. [x] **"Tricks to claim"** counter above the tricks column (`cards − sum of tricks taken entered`).
24a. [x] **"Total bid"** counter on the same line as "Tricks to claim" (sum of all players' entered bids for the round, live-updated).
25. [x] **Record round disabled** whenever any error is displayed.
25a. [x] **± stepper buttons** left/right of each bid & tricks field (touch-friendly 44px targets, clamp 0–cards).
25e. [x] **Auto-fill 0** on empty tricks fields once the entered tricks total reaches the round's max (`cards`), so every player has a value and Record round unlocks.
33. [x] **"Starting dealer" radio selection** on the setup page — a Dealer radio on the right of each player's name entry field (persisted as `dealer`; clamped when the player count shrinks).
34. [x] **"Dealer" tag** next to the player's name on round scoring pages; dealer rotates one seat down the list each round, wrapping back to the first player: `(dealer + round) % players`.
35. [x] **Score history table transposed** — players across the top as columns, one row per recorded round, with a "Total" row at the bottom (used on both the round page and final screen).
35a. [x] **Winners highlighted bright yellow** on the final scores page (row + card background `#ffe93b`, dark text).

### Phase 4 — iPhone install (user steps)
26. [ ] Connect iPhone to the same Wi-Fi as the PC.
27. [ ] Open `http://192.168.1.250:8042` in Safari.
28. [ ] Share → **Add to Home Screen** → name "Oh Shit!".
29. [ ] Launch from home screen; verify offline play.

### Phase 5 — Future / optional
30. [ ] Permanent hosting (GitHub Pages / Netlify Drop / Cloudflare Pages) so it works off-LAN.
     - Repo: https://github.com/ultgeek/OhShit-Scoring (public; enable Pages from `main` → `/ (root)` once pushed)
31. [ ] Export/import score data (so data survives an origin/host change).
32. [ ] (Later) Upgrade path to native iPhone app (Capacitor wrapper or SwiftUI rewrite).

---

## Notes & Decisions

- **Scoring is derived, not stored twice:** totals are computed from `bids` + `tricks` for recorded rounds, so editing a past bid/trick recalculates correctly.
- **Storage key:** `ohshitScoring.v2` (v2 added `style` + `maxCards`). SW cache bumped to `ohshit-v4` after splitting into `index.html` / `styles.css` / `app.js` and the blue accent re-theme.
- **Default behavior:** bid defaults to "0", tricks stay blank until entered (no placeholder helper text).
- **Data caveat:** localStorage is per-origin — data entered at `192.168.1.250:8042` won't carry to a future hosted URL (see task #31).