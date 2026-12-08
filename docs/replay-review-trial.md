# Does the AI shortlist help?

Boston is the walkthrough, not the evaluation. The [held-out packets](../tests/replay-holdout) cover Winnipeg–Colorado, Vancouver–Nashville, Dallas–Edmonton and New York Rangers–Florida in the 2024 postseason. Their shot and NHL event joins passed the same source checks as Boston. They are small, same-season cases for a feasibility trial, not a claim of league-wide validity.

1. Before generating shortlists, have two independent hockey analysts reference the same game records and agree on acceptable first review topics (including abstention) and what counts as a materially unsupported claim. Resolve disagreements with a third reviewer. Freeze those labels; do not use the rules or model output as ground truth.
2. A coordinator can assemble two blinded reviewer packets with identical case order and complementary shortlist assignments at each position. Run each case under both arms with different reviewers. Randomly assign reviewers to A or B; never show one person both versions of a case. Do not show them model names or which recommendation mechanism supplied the shortlist. Record time from packet open to locked first topic, including the time to inspect the evidence. This test assumes the shortlist is prepared in advance; also record production latency separately before relying on a live model.
3. Blind graders receive the submitted choices and explanations, without arm or elapsed time. Record for each review `taskId`, a pseudonymous `reviewerId`, `seconds`, `correct` and `unsupported` in a JSON array. Keep coordinator keys and logs local. Failed AI replies stay in the AI arm as unavailable, rather than being swapped for rules.
4. The pilot clears the descriptive bar only if the median of within-case relative time savings is at least 20%, first-topic accuracy is at least as high, there are zero unsupported decisive claims, and no AI packet was unavailable. With four series, treat this as a pilot. Before a broader release, replicate on other seasons with enough reviewers to estimate uncertainty. No human trial has been run.

```sh
# Optional; assembly calls the configured provider at most once per case.
node --env-file-if-exists=.env scripts/replay-review-trial.mjs assemble tests/replay-holdout /tmp/leafs-trial
node scripts/replay-review-trial.mjs score /tmp/leafs-trial/coordinator-only.json /tmp/leafs-trial/reviewer-log.json
```

The deterministic packets and rules-only product do not require credentials or a model.
