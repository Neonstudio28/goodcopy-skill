# Copywise

**Headlines your agent writes from facts. Never from its instructions.**

An Agent Skill that gives coding agents Apple-level copy discipline: one idea per line,
benefit before spec, every word earning its place — plus a leak firewall and a lint gate
that stop the failure every agent user has seen: the prompt, published as the headline.

## The failure it prevents

A user says: *"remove a video and replace it by a live demo."* The agent ships:

> **Use the care board, not a video of it.**
> This standalone demo recreates the real workspace…

That is instruction-to-UI leakage — development instructions rendered as public copy,
usually in headings. It is a documented, recurrent failure class across frontier models
(openai/codex#17224). This skill classifies every incoming sentence before drafting
(instruction / quoted copy / fact / constraint / process talk), rewrites only from facts,
and then proves it with a deterministic lint gate run against the original instruction.

Before (leaks, slop, banned button) and after (same instruction, visitor-facing copy) —
both in [`examples/`](examples/), both checked by the tests:

```bash
node skills/copywise/scripts/copy-lint.mjs examples/bad-leak.html --instructions examples/instructions.txt  # GATE: FAIL, 6 FAILs
node skills/copywise/scripts/copy-lint.mjs examples/good.html      --instructions examples/instructions.txt  # GATE: PASS
```

Recorded demo of a full project section rebuilt both ways:
[`examples/demo-project/before-after-demo.mp4`](examples/demo-project/before-after-demo.mp4)
(25s; sources and `make-video.py` beside it).

## Install

```bash
npx skills add https://github.com/Neonstudio28/copywise-skill --skill "copywise"
```

Or by hand — copy `skills/copywise/` into the folder your agent reads:

| Agent | Folder |
|---|---|
| Claude Code / Claude | `~/.claude/skills/copywise/` (or `.claude/skills/` in a project) |
| Codex, Cursor, and other `.agents` readers | `~/.agents/skills/copywise/` (or `.agents/skills/` in a project) |

Claude Code plugin (namespaced, no collisions):

```
/plugin marketplace add Neonstudio28/copywise-skill
/plugin install copywise@copywise-skill
```

Requires Node 20+ for the lint gate. No installs, no API keys. Start a new session after
installing so the skill is loaded, then just build — it triggers on any task that produces
text a visitor will read, including plain coding tasks where the copy is incidental.

## How it works

1. **Bucket the input.** Every sentence is DO / COPY (quoted, ships verbatim) / FACT
   (ships rewritten) / CONSTRAINT / META. Default: not eligible to appear. (`leak-firewall.md`)
2. **Fact sheet + voice card.** What it is, for whom, the alternative it replaces, the true
   difference with proof, one limit. Nothing invented; empty slots shrink the page.
   (`voice-and-facts.md`)
3. **Copy first, in a file.** All visible text drafted in `.copy/copy.md` before markup.
   Hero ≤ 8 words, one idea, category clear on the first screen; specs converted to
   benefits, kept as proof underneath. (`copy.md`, `moves-and-examples.md`)
4. **Lint gate.** `scripts/copy-lint.mjs` checks the draft and the page against slop words,
   stock phrases, leaked instructions (verbatim, overlap, and negated removed objects),
   process talk, headline length, device budgets (contrast frames, two-fragment headings,
   virtue words, `-ing` riders…), banned buttons, and unsourced proof figures.
5. **Stranger + rival tests.** Headings alone tell the story; swap in a rival and any line
   still true gets rewritten. Waivers need a visitor-defensible reason, stated in the report.

## Tests

Deterministic, no model calls — 39 lint tests including the screenshot repro, its fixed
version, the quoted-copy exemption, false-positive guards, and one regression test per
brutal-critique cycle in [`docs/critique-log.md`](docs/critique-log.md):

```bash
cd skills/copywise && node --test tests/copy-lint.test.mjs
```

Behavioural evals (with-skill vs. no-skill baseline, graded per assertion) live in
`skills/copywise/evals/`; run them with Claude Code's `claude plugin eval` from
the skill directory, or read the latest results summary in
[`docs/eval-results.md`](docs/eval-results.md).

## What it deliberately does not do

- **It does not replace design taste.** Pair it with a frontend skill (e.g. Leonxlnx's
  taste-skill, `design-taste-frontend`) for layout and visuals; this skill owns the words.
  Its copy rules borrow taste-skill's fact-sheet/voice-card/lint-gate architecture and
  reconcile Apple's fragment headlines with its device budgets.
- **The lint counts what can be counted.** Slop, leaks, budgets, lengths — yes.
  Whether a line is *true to this client* still needs the fact sheet, the read-aloud,
  and the rival swap. The skill says so, and makes the agent do them.

## Research

Sources distilled into the rules (Taste Skill's copy layer, Apple's headline discipline,
NN/g scanning research, and the instruction-leakage reports) are documented in
[`docs/research.md`](docs/research.md) with links.

## License

MIT. See [LICENSE](LICENSE).
