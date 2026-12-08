# Toronto Maple Leafs Playoff Evidence

**Toronto lost in seven to both Boston in 2024 and Florida in 2025. The same outcome does not imply the same review.**

| Series | First review | What supports it |
| --- | --- | --- |
| [Boston 2024](https://www.nhl.com/news/2024-stanley-cup-playoffs-first-round-schedule) | **Finishing and saves** | Scoring relative to expected goals deteriorated by **1.49 goals per game** versus the regular season. It stayed the first topic in **7 of 7** leave-one-game-out checks. |
| [Florida 2025](https://www.nhl.com/news/2025-stanley-cup-playoffs-second-round-schedule-television-results) | **No single topic** | Five-on-five chance creation led in the full series, down **0.23 expected goals per game**, but led in only **3 of 7** leave-one-game-out checks. |

[Read the finished replay and source-linked moments](docs/playoff-replay.md) · [Open the reviewer trial design](docs/replay-review-trial.md)

## What the dashboard does

- **Evidence:** 70 official NHL games across 11 matchups through 2025, including the 2020 qualifying round. Expand a series to see its game results and NHL records. Filter to Toronto's two series wins.
- **Replay:** Choose Boston or Florida, see what changed versus the same team's regular season, and omit one game at a time. A stable result gives a short, source-linked review queue. An unstable result explicitly abstains.
- **Optional AI:** For stable full-series cases, gives a second opinion using the same frozen candidate events as the rules-only baseline. It may rank allowed event IDs or abstain; it cannot add claims or alter the numbers. The [trial design](docs/replay-review-trial.md) tests analyst accuracy and time separately. No analyst-time improvement has been measured.
- **Archive:** The original stories, roster commentary and predictions remain available as exploratory material. They are separated from the verified scores and replay.

The replay uses [MoneyPuck.com](https://moneypuck.com/data.htm) shot estimates and official NHL records. It prioritizes review time, not coaching or roster decisions. Read the [methods and limits](docs/playoff-replay.md#data-and-method).

## Run locally

Use Node.js 24. The evidence dashboard works without an API key.

```sh
npm ci
npm run dev
npm run lint
npm run build
node --test tests/*.test.mjs
```

Open `http://localhost:3000` or go directly to `/#replay/boston-2024` or `/#replay/florida-2025`. To serve the production build locally, run `NODE_ENV=production npm start`. The optional replay comparison requires server-side `GEMINI_API_KEY` and `REPLAY_GEMINI_MODEL`; leave them unset for the no-key workflow.
