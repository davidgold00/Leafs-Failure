# Toronto Maple Leafs Playoff Review

Toronto scored **once on 21 power plays (4.8%)** in its 2024 series against Boston, down from **24.0%** in the regular season. That gives an analyst a place to start reviewing the series. It does not show whether the problem was creating chances, finishing them, or both. [NHL series recap](https://www.nhl.com/news/why-2023-24-toronto-maple-leafs-are-eliminated-from-postseason)

The dashboard groups historical series results and exploratory hockey analysis so a reader can pick a series and decide what to investigate next.

| Series | Outcome | Toronto goals for / against | Source |
| --- | --- | ---: | --- |
| 2024 first round vs. Boston | Lost 3–4 | 12 / 18 | [NHL game scores](https://www.nhl.com/news/2024-stanley-cup-playoffs-first-round-schedule) |
| 2025 second round vs. Florida | Lost 3–4 | 17 / 26 | [NHL game scores](https://www.nhl.com/news/2025-stanley-cup-playoffs-second-round-schedule-television-results) |

## What is and isn't verified

- The table reconciles the two series to official NHL scores. Other dashboard metrics and tactical explanations are exploratory and are not all tied to reproducible source data.
- The optional Gemini analyst calls Google Search when a server-side key is present. The overview is historical. If the analyst cannot retrieve sources, it says so rather than filling in a current roster. Search links still need human review. Verify any current roster or transaction at [NHL.com](https://www.nhl.com/mapleleafs/).
- The project does not yet measure analyst accuracy or review time with and without AI.

## Local development

With Node.js 24, run `npm ci` then `npm run dev` and open `http://localhost:3000`. The historical dashboard does not require a key. If enabling Gemini, set `GEMINI_API_KEY` on the server only; never commit the key.

Run `npm run lint` and `npm run build` to check the project. To serve the production build locally, run `NODE_ENV=production npm start`.
