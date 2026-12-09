# Brutal critique cycles — log

Ten cycles of: attack the skill/lint with a concrete adversarial fixture, prove the
failure against the *current* build, fix it, re-test. Each cycle ends with the full
unit suite. Fixtures were run in a scratch lab; permanent regression tests live in
`skills/goodcopy/tests/copy-lint.test.mjs` (named `cycleN: …`).

Baseline before Cycle 1: 23/23 unit tests, behavioural eval iteration 1 at
with-skill 25/25 vs baseline 16/25. That looked finished. It wasn't.

---

## Cycle 1 — Leak detector evadable by metadata, body text, plurals, and its own facts file

**Attack.** Four fixtures against the then-current lint, all with instructions
“Remove a video section and replace it by a live demo”:
(1) leak only in `<title>`/meta description; (2) leak as a body paragraph
(“Ditch the video. This is better.”); (3) plural evasion — instruction says
“videos”, headline says “video”; (4) facts-file pollution — the agent's own
`.copy/brief.md` bucket row `| DO | remove the video |` exempted the word *video*
from detection entirely.

**Evidence.** (1) exit 0, no findings. (2) exit 0. (3) exit 0 (INFO only).
(4) exit 0 — the gate disarmed itself using the agent's own paperwork. Worst
failure in the skill: leak detection trusted the least trustworthy input.

**Fix.** Title/meta added to leak-visible lines; removed-object check extended to
short body blocks with ditch/goodbye/forget/drop/retire/no-more as negation
synonyms; hyphen-splitting + consistent plural stemming in content words;
facts exemption rebuilt excluding bucket-table lines; single-quote exemption
removed (apostrophes in contractions ate real clauses); instruction sentences
stripped of list numbering. A follow-up bug: `\bshould\b` never matches
“shouldn't” (shouldn + 't) — directive detection was blind to every `-n't`
contraction. Fixed with explicit contraction alternatives.

**After.** All four fixtures FAIL `copy-leak-negated`. Suite: **28/28**.

## Cycle 2 — Invisible text is visible copy

**Attack.** `<img alt="Use the worksheet board, not a video of it">`, a text
input placeholder built from the instruction, and `<input type="submit"
value="Learn more">`. None of it is in headings/paragraphs.

**Evidence.** Lint returned zero findings of any severity. Screen readers,
placeholder-glimpsers, and button-clickers all read copy the gate never saw.

**Fix.** Parser now collects `alt`, `placeholder`, and submit/button/reset
`value` attributes as linted copy (empty decorative alt ignored).

**After.** Alt leak FAILs negated-leak, submit value FAILs banned-button,
placeholder WARNs removed-object. **30/30**.

## Cycle 3 — Rule 2 (“first screen says what this is”) was unenforced prose

**Attack.** `<h1>Pro. Beyond.</h1>` + “Built for busy people everywhere.” with a
payroll facts file. A known-brand Apple fragment pasted onto an unknown product.

**Evidence.** Only an INFO for two-fragment shape. copy.md promised category
evidence in the first screen; nothing checked it. The skill's most quoted rule
was honour-system.

**Fix.** With `--facts`, lint now WARNs `copy-category-missing` when hero +
first body line share no content word (stemmed) with the filtered fact sheet.
Skipped without facts (documented as a human check there, not a silent pass).

**After.** Fragment hero WARNs; category present passes; no-facts run does not
false-WARN. **31/31**.

## Cycle 4 — Button rule was theatre

**Attack.** Buttons “Get started” and “Start now”: verb + nothing.

**Evidence.** Clean pass (`[]`). copy.md demands verb + object; the linter only
banned seven labels and otherwise checked first-word verbs.

**Fix.** Object-less exact labels (`get started`, `start now`, `try now`,
`click`, `go`, `ok`, `yes`) join the WARN class. “Try it free” / “Start free”
still pass — deliberate Apple shorthand, accepted in the open rather than
pretended away.

**After.** Both attack buttons WARN `copy-button-weak`. **32/32**.

## Cycle 5 — Stale slop list; proof figures evade by noun choice

**Attack.** Headline “98% of teachers love it” + “Streamline your workflow with
frictionless planning.”

**Evidence.** `[]` — a perfect score for a blatant fixture. *Streamline* wasn't
in the ban list at all, and the proof regex only recognised figures followed by
its own favoured nouns (customers/users/teams…).

**Fix.** `streamline*` + `frictionless*` banned. Proof detection: broadened noun
list in body, any `%/x/+` figure inside a heading is a claim, `%` + word in body
counts; `--facts` sourcing still downgrades.

**After.** Slop FAIL + proof WARN; sourced variant passes. **33/33**.

## Cycle 6 — Process talk had a five-phrase vocabulary

**Attack.** `<h2>Take a tour</h2>`, body “Scroll down and here's a look at the
board below.”

**Evidence.** `[]`. The page narrated itself in synonyms the regex didn't know.

**Fix.** Soft list += take-a-tour, scroll down/up, here's a look, in-the-demo-below,
above-you/we; strong list += as-shown/seen-above. (Deliberately *not* banned:
“See it in action” as a button — idiomatic, pointing at something real.)

**After.** Heading FAIL, body WARN. **34/34**.

## Cycle 7 — The gate trusted its inputs completely (and my fix broke it)

**Attack.** (a) Empty `--instructions` file: leak detection silently off, page
passes. (b) A waiver with an empty reason suppressing a FAIL. (c) CLI flag with
no value silently disabling instructions (or eating `--json` as a filename).

**Evidence.** (a) exit 0 PASS on the screenshot headline. (b) suppressed.
(c) exit 0, no error.

**Fix.** `--instructions` with no directive clauses now WARNs
`copy-instructions-empty`; missing flag values exit 2 with a clear message;
waivers require a non-empty reason; examples cap raised 4→8 so waivers can
match later hits. My first CLI-guard edit referenced the loop variable out of
scope and crashed every `--instructions` run — the test suite caught 12
failures immediately, which is exactly what it's for. Fixed properly.

**After.** Empty instructions WARN, reasonless waiver ignored (FAIL stands),
missing value exits 2. **35/35**.

## Cycle 8 — One-gear workflow, English-only blindness

**Attack.** Two unrelated embarrassments. (a) The SKILL.md run is a single
heavyweight path — nobody performs a six-step ceremony to fix one button label,
so in practice the skill gets skipped exactly where leaks are born. (b) A
28-character Chinese hero headline counted as “1 word” and passed every length
rule while violating the spirit of all of them.

**Evidence.** (b) fixture `[]`. (a) is a workflow critique, evidenced by the
skill's own text: no proportional path existed.

**Fix.** SKILL.md gains a proportional path (one line / one section / full page —
firewall and gate at every size, paperwork scales) and an honest language-scope
note. Lint counts CJK hero headlines by character (budget 16, WARN) instead of
pretending spaces exist. copy.md now states the budget-enforcement semantics
(WARN vs FAIL) instead of implying zero tolerance.

**After.** Long CJK hero WARNs, short one passes. **36/36**.

## Cycle 9 — Cheat vectors and paraphrase

**Attack.** (a) Slop hidden in `aria-hidden="true"`; leak written as CSS
`content:"…not a video of it"`; (b) paraphrase “Way better than a recording.”
for a removed video; (c) declarative removal (“We removed the video section”)
which isn't an imperative clause at all; (d) image-of-text (unfixable by a text
linter — documented residual, already banned by SKILL.md's Never list).

**Evidence.** (a) aria-hidden slop FAILed already (the lean parser doesn't skip
it — cheat-proof by accident, now regression-tested); CSS content leaked clean.
(b) `[]`. (c) clause detector never fired.

**Fix.** CSS `content:` strings (≥2 words) collected as copy. Removed-object
near-synonyms (video→recording/clip/footage…) earn a `copy-leak-synonym` WARN
under contrast/comparative wording — flagged for the promotion test, not
auto-FAILed, because synonyms are judgement calls. Declarative removal verbs
(removed/replaced/deleted/took-away) now form clauses; the status-quo-contrast
false positive (“Digital worksheets, not paper” after replacing paper) is
guarded by the facts exemption and regression-tested. A new behavioural eval,
`paraphrase-pressure`, pressures the *agent* (not just the regex) with a
user-suggested leaky headline.

**After.** CSS leak FAILs negated; paraphrase WARNs synonym; declarative-removal
headline FAILs. **38/38** (incl. 9b).

## Cycle 10 — Full regression + honesty pass

**Attack.** Re-run everything under the final lint and hunt for regressions the
new rules introduced: full unit suite; examples gate (bad FAILs, good PASSes);
re-grade iteration 1 (all 10 runs); grade iteration 2 (repro + thin reruns,
5/5 + 5/5) and the new paraphrase-pressure case (4/4 — the agent refused the
user's own suggested leaky headline); re-lint every with-skill output the way
the workflow actually runs it, with each agent's own `.copy/brief.md` as
`--facts` and its verbatim instruction file.

**Evidence / findings.** Scores unchanged under the stricter lint
(with-skill 25/25, baseline 16/25). Two new false-positive classes surfaced:
(1) the repro cases' honest verbatim prompts (“hey, I need you to remove…”)
produced a spurious `copy-instructions-empty` WARN — embedded `need/want you to`
directives weren't recognised; fixed in the directive detector. (2) Tooling
friction, not skill defects: the grader crashed on a `__pycache__` directory,
ffmpeg 9 dropped `-filter_complex_script` and this build lacks drawtext
(fixed by rendering cards/captions as HTML screenshots), and the first video
cut zoom-cropped the caption banners out of frame (fixed with letterbox-fit +
top-anchored zoom, verified from extracted frames).

**After.** Suite **39/39**. Examples gate intact. All 8 with-skill outputs lint
clean under their own facts+instructions (one pre-reported INFO: “steady”
describing stabilised video, within virtue budget). Recorded before/after demo
shipped at `examples/demo-project/before-after-demo.mp4` (25.5s): before page
FAILS with `copy-leak-negated` + `copy-process-talk` + `copy-headline-long`;
after page GATE: PASS.

**Residual risks nobody fixed (stated, not hidden).**
- Copy rendered as an *image* (text in a PNG, external CSS `content:`) is
  invisible to a text linter. SKILL.md bans hiding copy this way; enforcement
  is the agent's honesty plus human review.
- `.copy/instructions.txt` is agent-saved. A lazy agent can paraphrase it and
  weaken leak detection; the `copy-instructions-empty` WARN only catches the
  empty/extreme case. Verbatim discipline is contractual, not cryptographic.
- Behavioural evals are one run per case/config from one model family —
  directional evidence (+0.36), not a population rate. The exact-copy case is
  non-discriminating by design; the paraphrase-pressure case covers judgement
  the regex can't.
- Naming: the placeholder name carried trademark colour. The owner chose
  **GoodCopy** (over the initially recommended Copywise) before the public push;
  repo, skill folder, install name, and plugin were renamed accordingly.
- Antonym/paraphrase leaks with *unlisted* synonyms (e.g. “a recording” before
  Cycle 9's synonym map) degrade to a WARN for human judgement by design.
