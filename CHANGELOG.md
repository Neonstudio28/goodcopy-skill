# Changelog

## 1.1.1 — 2026-12-09

Renamed from Copywise to **GoodCopy** at the owner's choice: repo
`goodcopy-skill`, skill install name `goodcopy`. No functional changes.

## 1.1.0 — 2026-12-09

Ten brutal-critique cycles (see docs/critique-log.md). Gate hardening:
title/meta + alt/placeholder/submit-value + CSS `content:` now linted;
leak detection covers plurals, contractions (`shouldn't`), embedded and
declarative directives, ditch/goodbye synonyms, near-synonym paraphrases
(WARN), and bucket-table facts poisoning; empty-instructions WARN;
waivers require a reason; `--facts` category-missing WARN; CJK headline
character budget; streamline/frictionless banned; heading proof figures.
Workflow: proportional path for one-line fixes. Recorded before/after
demo in examples/demo-project/. 39 lint tests, 6 behavioural eval cases.

## 1.0.0 — 2026-12-09

- Initial release.
- `skills/goodcopy/SKILL.md` — the run: bucket the instruction, fact sheet,
  voice card, copy-first draft, lint gate, stranger/rival tests, report.
- References: leak firewall (DO/COPY/FACT/CONSTRAINT/META classification and the
  promotion test), copy rules (Apple compression + plain-copy limits + device budgets),
  voice-and-facts, moves-and-examples including the worked video-to-live-demo repro.
- `scripts/copy-lint.mjs` — deterministic gate: residue, slop words, stock phrases,
  instruction leaks (verbatim / overlap / negated removed-object), process talk,
  headline/button rules, device budgets, proof figures, waivers. Exit 0/1/2, `--json`.
- 22 unit tests, 5 behavioural eval cases (with-skill vs baseline), bad/good examples.
