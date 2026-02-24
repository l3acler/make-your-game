# Scoreboard Implementation TODO

> **Overall Progress: 26 / 37 tasks done — 70%**
>
> Legend: `[ ]` = not started · `[x]` = done
>
> Status checked against actual files on **2026-02-25**.
> Go server, scoreboard.js, and game integration all implemented. Manual audit verification remaining.

---

## 1 — Go API Service `11 / 11` · 100%

> **Files created:** `server/main.go`, `server/scores.json`, `server/go.mod`

- [x] Create `server/` directory for the Go backend
- [x] Initialize `server/main.go` with an HTTP server (`net/http` — standard packages only)
- [x] Create `server/scores.json` as empty array `[]` to persist scoreboard data
- [x] Implement `GET /scores` endpoint — reads all entries from `scores.json` and returns them sorted by score descending
- [x] Implement `POST /scores` endpoint — decodes JSON body, appends new entry, rewrites `scores.json`
- [x] Add CORS headers (`Access-Control-Allow-Origin: *`) so the browser game can call the API
- [x] Handle preflight `OPTIONS` requests (needed for CORS with POST + JSON content-type)
- [x] Validate incoming POST data — reject if `name`, `score`, or `time` is missing/empty
- [x] Recalculate and assign `rank` to every entry after each write
- [x] Test `GET /scores` manually (curl or browser) — confirm JSON array is returned
- [x] Test `POST /scores` manually (curl) — confirm entry is saved and appears in GET

---

## 2 — Game Integration: Score Submission `6 / 6` · 100%

> **Files edited:** `game/js/story.js`, `game/js/main.js`, `game/js/tower-controller.js`

- [x] Record `gameStartTime = Date.now()` when a fight/game starts
- [x] On game end (win **and** lose), compute `elapsedSeconds = (Date.now() - gameStartTime) / 1000` and format as `MM:SS`
- [x] Confirm `totalScore` is correctly accumulated and available at game-end in all three game modes (story, main, tower)
- [x] After game ends, show a **name-entry modal/overlay** asking the player for their name before the scoreboard
- [x] On name confirmation, `fetch` POST `{ name, score, time }` to `http://localhost:8080/scores` using `async/await`
- [x] Handle POST errors gracefully — show a fallback message if the server is unreachable

---

## 3 — Scoreboard UI `10 / 10` · 100%

> **Files created/edited:** `game/js/scoreboard.js` (new), `game/js/story.js`, `game/js/main.js`, `game/js/tower-controller.js`

- [x] Create `game/js/scoreboard.js` — a reusable module that renders the scoreboard overlay
- [x] After POST completes, `fetch` GET `/scores` and pass the result + current player's name to the scoreboard module
- [x] Render a table with columns: **Rank | Name | Score | Time**
- [x] Display scores sorted in descending order (highest score = rank 1 at top)
- [x] Highlight the current player's row visually (e.g. different background or border color)
- [x] Compute and show the player's **percentile** and **position** banner:
  - Example: `Congrats O.J, you are in the top 6%, on the 2nd position.`
  - Formula: `percentile = Math.ceil((rank / totalPlayers) * 100)`
- [x] Implement **pagination** — display 5 scores per page; calculate total pages
- [x] Add `<-` (Previous) and `->` (Next) page navigation buttons
- [x] Show current page indicator: `Page X / Y`
- [x] Disable the Previous button on page 1; disable the Next button on the last page

---

## 4 — Performance `3 / 5` · 60%

- [x] All API calls (`fetch`) use `async/await` — no blocking the game loop
- [x] Scoreboard is only fetched once per game-end (no repeated requests)
- [x] Scoreboard DOM is built once and updated via pagination state — no full re-renders on page change
- [ ] Verify no frame drops during scoreboard transition (DevTools Performance tab)
- [ ] Confirm game loop runs at 50–60+ fps throughout (DevTools Performance tab)

---

## 5 — Code Quality `5 / 5` · 100%

- [x] Only Go standard library packages used — no `go.mod` third-party deps
- [x] Go code uses clear function names and a sensible structure: `main` → handler functions → helpers
- [x] JavaScript scoreboard module has no side effects on import (pure render function)
- [x] Comments added wherever sorting/rank/percentile logic is not obvious
- [x] JSON shape is consistent between what POST accepts and what GET returns: `{ name, rank, score, time }`

---

## 6 — Audit Checklist `0 / 11` · 0%

> Check every box only after manually verifying in-browser.

- [ ] Game asks for the player's name after the game ends (before scoreboard appears)
- [ ] Scoreboard appears after every game — both **win** and **lose**
- [ ] GET `/scores` returns valid JSON with correct fields
- [ ] POST `/scores` saves the entry; subsequent GET includes it
- [ ] Scoreboard table shows **position**, **name**, **score**, and **time** columns
- [ ] Scores displayed in descending order (highest score first)
- [ ] Pagination is visible and shows correct total pages
- [ ] Clicking Next shows the correct next page of scores
- [ ] Current player's name and data appear correctly in the table
- [ ] No frame drops confirmed in DevTools → Performance
- [ ] Game runs at or around 60fps confirmed in DevTools → Performance

---

## Quick Reference — Task Count

| Section              | Tasks  | Done   | %       |
| -------------------- | ------ | ------ | ------- |
| 1 · Go API Service   | 11     | 11     | 100%    |
| 2 · Game Integration | 6      | 6      | 100%    |
| 3 · Scoreboard UI    | 10     | 10     | 100%    |
| 4 · Performance      | 5      | 3      | 60%     |
| 5 · Code Quality     | 5      | 5      | 100%    |
| 6 · Audit Checklist  | 11     | 0      | 0%      |
| **Total**            | **37** | **26** | **70%** |

---

> **How to update this file:** When you finish a task change `[ ]` to `[x]`, increment the "Done" column, and recalculate the % in the header line and the table above.
