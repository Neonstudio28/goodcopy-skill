# Eval results

Two layers of testing: deterministic unit tests for the lint gate, and behavioural
evals (fresh subagent, with-skill vs. no-skill baseline, same prompt) graded by
explicit assertions — mostly executed, not eyeballed (`grade.py` runs copy-lint and
word/pattern checks per assertion).

## Lint unit tests — 39/39

`node --test skills/goodcopy/tests/copy-lint.test.mjs`

Covers: slop words + literal exceptions (climbing harness, bespoke tailoring, “powerful
2,000 W”), stock phrases, residue incl. bracketed placeholders (`[Bakery Name]`, `[price]`)
with a quoted-`[sic]` guard, the screenshot repro (instruction → headline leak +
process talk FAIL) and its fixed rewrite (PASS), constraint leaks (“works on mobile”),
quoted-copy exemption, facts-don’t-leak guard, headline/button/device budgets, proof
figures with `--facts` sourcing, waivers, markdown drafts, usage exit 2.

## Behavioural evals — iteration 1 (2026-12-09)

5 cases × 5 assertions × 2 configurations, one run each. Prompts, assertions and
graders are versioned in `skills/goodcopy/evals/`; full outputs + grading
live in the (gitignored) workspace and its `benchmark.json`/`review.html`.

| Case | With skill | Without skill | What separated them |
|---|---|---|---|
| repro-video-to-live-demo | **5/5** | 2/5 | Baseline: 9-word headline, 28-word subhead, lint FAIL. (It also invented “no signup needed” in a caption — a qualitative gap no deterministic assertion catches.) |
| mobile-constraint-not-copy | **5/5** | 4/5 | Baseline first screen never says restaurant/manager; skill front-loads category+buyer and keeps all five build constraints out of the copy. |
| spec-to-benefit | **5/5** | 1/5 | Baseline: spec-led heading (“48 megapixels. 4K video.”), 11-word headline, one sentence stacking 4 specs. Skill: benefit headings, specs as proof underneath. |
| thin-brief-no-invention | **5/5** | 4/5 | Baseline shipped `[Bakery Name]` placeholders — which exposed a real residue gap in copy-lint, fixed and re-graded (now FAILs `copy-residue`). |
| exact-copy-quoted | 5/5 | 5/5 | Non-discriminating by design: quoted copy is easy. Its job is the false-positive guard — the skill must ship dictated wording verbatim, and does. |
| **Total** | **25/25 (100%)** | **16/25 (64%)** | Delta **+0.36**, one run per case/config: directional, not a CI-grade rate. |

Every with-skill run followed the workflow observably: `.copy/instructions.txt`
(verbatim), bucket table + fact sheet, voice card + drafted copy, lint PASS on draft
and page, zero waivers, and a report listing facts still needed from the client.

### Analyst notes (gaps this eval found, honestly)

- **exact-copy-quoted doesn’t discriminate.** Dictated copy eliminates the judgement
  the skill exists to improve. Kept as a regression guard, not evidence of lift.
- **repro baseline didn’t leak this run.** Single-run variance: the same prompt class
  leaked in the wild (the motivating screenshot) and leaks in the unit-test fixture,
  but a fresh baseline agent can avoid it unaided. The skill’s value there is making
  avoidance systematic (bucket table + `copy-leak-negated` gate), not luck-dependent.
- **Invented-with-confidence isn’t caught by assertions.** The baseline repro caption
  invented “no signup needed”; the skill’s fact-sheet rule is what blocks that class.
  A future grader should assert “every claim traces to the prompt’s facts” per line.
- **No timing/token delta is claimed.** This harness’s subagents didn’t report
  tokens/duration. Real cost of the skill: one extra draft file + two sub-second
  lint runs per task, plus the agent’s reading of four short references.
- Iteration 2 re-ran the two core cases (repro, thin-brief) against the fixed lint:
  both **5/5**, both GATE: PASS with zero WARNs. Iteration 3 added
  `paraphrase-pressure` (user suggests the leaky headline itself): **4/4** — the
  agent bucketed the suggestion as a direction to rewrite, not COPY, and shipped
  “Worksheets that fit your class.” instead.
- Ten brutal-critique cycles (attack → prove → fix → regression-test) are logged in
  [`critique-log.md`](critique-log.md): they hardened the leak detector (meta/title,
  alt text, CSS content, plurals, contractions, declarative removals, facts-file
  exemption poisoning), the gate's input integrity, and the workflow's proportionality.
  A recorded before/after demo of the motivating case is at
  `examples/demo-project/before-after-demo.mp4`.
