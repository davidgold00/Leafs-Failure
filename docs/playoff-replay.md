# Playoff replay: Boston 2024

**Decision:** A video analyst has time for three moments before a series debrief. Where should their review start: finishing and saves, five-on-five chance creation, or power-play chance creation?

**Start with finishing and saves.** Toronto was outscored 18–12 in seven games. Its power play scored once in 21 chances (4.8%, versus 24.0% in the regular season). The shot-based comparison points to a bigger drop in conversion relative to expected goals than in five-on-five chance creation. That prioritizes review time; it does not explain the loss or assign fault.

| Contribution to the drop in scoring | Goals per game | Interpretation |
| --- | ---: | --- |
| Finishing and saves | +1.49 | The goals-minus-expected gap worsened in the two situations below. |
| Five-on-five expected goals | +0.35 | Toronto generated fewer expected goals per game. |
| Power-play expected goals | −0.42 | Toronto generated more expected goals per game, but Game 1 alone accounted for 4.17 of 8.09. |

The same category led when any one of the seven games was omitted. The Boston series is the demonstration case, not an independent test of the workflow.

### Start with these moments

The clocks are elapsed time in the period. The links go to the official game event log, not a hosted video clip.

| Review | Game and clock | Moment | Source |
| --- | --- | --- | --- |
| 1 | Game 1, P2 01:05 | John Tavares, saved on the power play | [NHL event 751](https://api-web.nhle.com/v1/gamecenter/2023030121/play-by-play) |
| 2 | Game 5, P3 00:35 | Morgan Rielly, saved on the power play | [NHL event 1005](https://api-web.nhle.com/v1/gamecenter/2023030125/play-by-play) |
| 3 | Game 2, P1 10:31–10:32 | Max Domi’s first shot was saved at five-on-five. He scored on his own rebound one second later. | [NHL event 202](https://api-web.nhle.com/v1/gamecenter/2023030122/play-by-play) · [Game recap](https://www.nhl.com/news/Toronto-maple-leafs-boston-bruins-game-2-recap-April-22) |

### Data and method

- [NHL series scores](https://www.nhl.com/news/2024-stanley-cup-playoffs-first-round-schedule), [NHL Toronto recap](https://www.nhl.com/news/why-2023-24-toronto-maple-leafs-are-eliminated-from-postseason), and the NHL game play-by-play provide the result, power-play record and exact moment references. The generator checks Toronto's goal totals against the official score in each game. Event matching requires unique agreement on game, period, elapsed seconds, shooter ID and event type.
- Shot data and expected goals are from [MoneyPuck.com](https://moneypuck.com/data.htm), 2023–24 shot download, credited for this non-commercial analysis. The project includes derived summaries and selected evidence references, not the full download.
- Compare Toronto’s seven playoff games with its 82 regular-season games. Across shots with both goalies in net, at five skaters apiece count five-on-five; when Toronto has more skaters count power play. Other states, empty nets and shootouts do not enter the decomposition. Expected goals are the sum of MoneyPuck probabilities for unblocked attempts. The three signed contributions sum to the observed goals-per-game decline in the included strengths, up to rounding. Per-game figures aren't adjusted for opponent, game state, period length or time at each strength. Rebounds can share one sequence, and converting above or below xG cannot separate shooter, defense, and goalie effects.
- Rules choose the largest deterioration if it is at least 0.15 goals/game, leads the next contribution by 0.10, and remains the choice in at least five-sevenths of the leave-one-game-out comparisons. Otherwise they abstain. The threshold is an explicit rule, not a statistically calibrated probability. The rules select at most one high-xG missed or saved attempt per game.
- The optional AI can pick a supported topic and rank three existing evidence IDs from different games, or abstain. Both modes see the same candidate set. The source packet provides the numbers; no model text is shown and the model cannot add facts. Disabled unless a server operator supplies an existing Gemini key and an explicit `REPLAY_GEMINI_MODEL`. Invalid responses are rejected, not shown as a fallback success. The no-key workflow remains complete.

### Reproduce and open

```sh
python3 scripts/build-playoff-replay.py
npm ci
npm run dev
# Open http://localhost:3000/#replay
node --test tests/*.test.mjs
```

If a network blocks Python downloads, place `shots_2023.zip` from the MoneyPuck download page and `2023030121-play-by-play.json` through `2023030127-play-by-play.json` from the seven official event links in a folder; pass it as `--input`. the data packet records the archive checksum so changes to the source can be identified.

[Human review trial protocol](replay-review-trial.md). No reviewer speed, accuracy or AI improvement is claimed yet.
