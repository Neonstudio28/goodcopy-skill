---
name: goodcopy
description: >-
  Apple-level copywriting for AI agents: plain, benefit-first headlines, subheads, section
  copy, buttons and microcopy for websites, apps, landing pages and any user-visible text,
  written from facts — with an instruction-leak firewall so the agent's own instructions
  ("remove the video", "make it work on mobile") never ship as public copy. Includes a
  deterministic copy-lint gate. Use this whenever you build, edit, redesign or review a
  website, landing page, app screen, hero, heading, button label, marketing page, docs
  page or any other text a visitor will read — even when the task is mainly coding or
  design and the copy feels incidental, and even when the user never says "copywriting".
  Especially use it when an instruction removes or replaces something ("replace the video
  with a live demo", "drop the pricing table"), because that is exactly when instructions
  leak into headlines. Also use it to rewrite existing AI-sounding copy, spec-heavy copy,
  or copy full of words like seamless, elevate, unlock, supercharge.
---

# goodcopy

Write the copy a good company would ship: in five seconds a stranger knows what this is,
who it is for, and why it beats the alternative — in words the client would say out loud.
Apple is the bar for compression (one idea per line, benefit before spec, every word earning
its place); plain-copy discipline is the bar for accuracy (name the category, invent nothing).
And one rule sits above both: **the page never publishes your instructions.** They change the
build. They are not copy.

`<skill>` is this folder. It needs Node 20+ only for the lint gate; no installs, no keys.

## House rules — these win over everything else

1. **Leak firewall first.** Before drafting, bucket every sentence of the user's message
   (DO / COPY / FACT / CONSTRAINT / META) and save the raw instruction verbatim to
   `.copy/instructions.txt`. Only quoted or explicitly-dictated wording ships as-is; facts
   ship rewritten; instructions and constraints never ship at all. A contrast against
   something the user told you to remove ("not a video of it") is a leak, not clever copy.
   Full rules: `references/leak-firewall.md`.
2. **Facts only.** Nothing on the page is invented — no reviews, figures, customers, prices,
   features — beyond a searched coined brand name and (on a place) marked assumed hours/prices.
   An empty fact slot shrinks the section or deletes it; your report lists what is missing.
3. **Copy first, in a file.** Write all visible text in `.copy/copy.md` before any markup:
   headlines, sub-lines, cards, buttons, captions (you will write almost none), form labels,
   errors, empty states, the 404. Code then carries the draft verbatim. Any sentence invented
   directly in markup goes back into the draft and through the gate.
4. **The hero in ≤8 words, one idea.** Category + buyer for an unknown brand, or a benefit
   headline whose sub-line names the category in its first five words and proves the benefit
   with a mechanism or a fact (≤25 words). Section headings ≤8 words, each naming its thing.
   Headings read alone, in order, must tell the story.
5. **Buttons are a verb + the object**, one wording per action everywhere it appears.
   Never "Learn more", "Click here", "Submit" alone.
6. **The gate must pass.** `scripts/copy-lint.mjs` on the draft *and* on the final page,
   with `--instructions .copy/instructions.txt`. Fix every FAIL; fix each WARN or defend it
   in the report. A waived finding needs a reason a visitor-facing reviewer would accept.
7. **The page never talks about itself.** No "this section", "as shown below", "preloaded
   demo", "standalone version recreates…". It shows the thing or states the outcome.

## Proportional path — match the ceremony to the change

The full run below is for a page or a section. The firewall and the gate apply at every
size; the paperwork scales:

- **One line** (a button, a label, a caption): bucket that one user sentence, draft the
  line in `.copy/copy.md`, lint the page (or a snippet file with just that line) with
  `--instructions`. Report: the GATE line and the bucket in one line each.
- **One section or component:** steps 0–3 and the promotion test on that section's text.
- **A page or site:** the full run, all six steps, and the full report.

A skipped tier is how instructions leak: nobody buckets a "tiny" change, and the tiny
change is where `not a video of it` is born.

**Language scope (honest):** the lint's word counts, slop lists, and sentence rules are
English. The principles — bucket, facts, voice, one idea, benefit first — apply in any
language; CJK hero headlines are counted by character (budget 16). For other languages,
run the workflow and treat lint output as partial.

## The run

### 0. Arm the gate (before any page exists)

```bash
mkdir -p .copy
# save the user's instruction for this task VERBATIM to .copy/instructions.txt
# (exactly as received — the lint compares the page against it; do not edit it after)
node <skill>/scripts/copy-lint.mjs --help   # prints usage; exit 2 is expected with no files
```

### 1. Bucket the instruction, fill the fact sheet

Write `.copy/brief.md`: the leak-firewall bucket table (one line per user sentence: bucket,
and for each DO/CONSTRAINT the visitor outcome it buys — or "nothing visible"), then the fact
sheet from `references/voice-and-facts.md` §1 (what it is · for whom/not whom · today's
alternative · true difference with proof · customer words · numbers with sources · one limit ·
odd true details · the offer / one main action). Read `references/leak-firewall.md` in full
before this step, every time — it is short and it is the point of the skill.

### 2. Voice card, then draft all copy

Top of `.copy/copy.md`: the voice card (register, pairs, person, sentence length, house words,
never-list — `voice-and-facts.md` §2; default register `apple-clear`). Then draft every
visible line, section by section, following `references/copy.md` (five rules, lengths, device
budget, banned lists) and the moves in `references/moves-and-examples.md`. Convert specs to
benefits there; never copy a spec into a headline. Quoted COPY from the user goes in verbatim
and is marked `<!-- exact -->` in the draft so later editors do not "improve" it.

### 3. Lint the draft

```bash
node <skill>/scripts/copy-lint.mjs .copy/copy.md --instructions .copy/instructions.txt --facts .copy/brief.md
```

Fix every FAIL (a `copy-leak*` FAIL means a promoted instruction — rewrite from facts, never
synonym-swap). Fix WARNs or note why each stays. If the draft fails the same rule twice, the
fix is structural (wrong heading form, wrong bucket), not a word swap.

### 4. Build with the draft verbatim

Markup, components, and app screens carry the drafted lines exactly. New visible text that
appears while building (a caption, a helper line, an empty state you did not foresee) is
added to `.copy/copy.md` first and re-linted — never improvised in code. If the user's task
is a component/UI build, the "page" for step 5 is that component's rendered text.

### 5. Lint the built page, then read it like a stranger

```bash
node <skill>/scripts/copy-lint.mjs index.html --instructions .copy/instructions.txt --facts .copy/brief.md
# framework builds: lint the served/built HTML (dist/out) or the component source's strings;
# a .md/.txt copy file linted at step 3 counts when no HTML exists yet
```

Then the checks no script can do (`copy.md`, "Checks a script cannot do"): headings alone in
order · read aloud as the client · rival swap · stranger test (fresh subagent given only the
text: what is this, for whom, why this, what does it cost, what makes you hesitate, which
three lines fit any website) · promotion test against `.copy/instructions.txt`, line by line.
Fix and re-lint after any change. Three rounds at most; then report what remains open.

### 6. Report

The `GATE:` line first (`PASS`, or `FAIL` with the open findings), then:

- the voice card in one line, and every WARN kept, with why;
- every waiver with its reason (waivers live in `.copy/waivers.json`: `[{id, match, reason}]`,
  passed via `--waivers`; a waiver without a visitor-defensible reason is a FAIL you hid);
- the bucket summary: what the instruction asked to change, and confirmation that none of it
  appears as copy (name the outcome lines you wrote instead);
- every assumed fact, and the list of facts the client must still supply;
- what you could not check (e.g. no browser render, no fresh reader available).

## Never

- Publish an instruction, constraint, acceptance criterion, or build note as visible text —
  in a heading, eyebrow, caption, button, helper line, empty state, or alt text a visitor reads.
- Announce a removal or replacement ("not a video", "no more stock photos", "we've added…").
- Invent proof: reviews, percentages, customer counts, logos, awards, prices, or a "true
  detail" (a batch number, a time of morning) that was not in the brief.
- Write copy directly in markup/code without it passing through `.copy/copy.md` and the gate.
- Hide a lint FAIL by moving text into a mock, `aria-hidden` block, comment-turned-string, or
  image of text. The gate reads what a visitor reads; moving it is still shipping it.
- Edit `.copy/instructions.txt` after step 0 to make the gate pass. It is evidence, not a draft.

## References

- `references/leak-firewall.md` — read first, every time. Buckets, promotion test, conversion
  table, the worked repro.
- `references/copy.md` — the five rules, lengths, device budget, banned words/lines, checks.
- `references/voice-and-facts.md` — fact sheet, voice card, registers, reader-question shape.
- `references/moves-and-examples.md` — hero forms, section/card/close moves, microcopy,
  spec→benefit and slop→fact conversions, the leak repro rewritten end to end.
- `scripts/copy-lint.mjs` — the gate. `node <skill>/scripts/copy-lint.mjs --json` for machines.
- `evals/` — test cases (with-skill vs baseline) that this skill is graded against.
