# The leak firewall

The failure this file prevents: an instruction meant for the agent is published as if it were
copy for a visitor. It is a documented, recurrent failure class, not a one-off typo — see
openai/codex#17224, "Recurrent instruction-to-UI leakage": development criteria and agent
instructions appear verbatim in final user-facing copy, usually inside headings and paragraphs.

The example this skill is built against — a real reported failure, retold here with a
fictional plant-care app so the pattern, not anyone's product, is the point: the user said
*"remove a video and replace it by a live demo"*, and the shipped page headlined the section

> **Use the care board, not a video of it.**
> This standalone demo recreates the real three-pane care workspace with live state…

Every word of that is true as a *build note* and wrong as *public copy*. A visitor never saw
the video, does not know what was removed, and does not care how the page was assembled.

## Why it happens

Models collapse five different kinds of sentence into one stream of text. When a UI sentence is
needed, the nearest available material is often the instruction itself, polished slightly. The
fix is not "be careful": it is to classify the input **before** drafting, and to make promotion
to visible copy require strong evidence.

## The five buckets

Classify every sentence of the user's message before writing a word. Write the classification
in your working notes (`.copy/brief.md`), never on the page.

| Bucket | What it is | Visible? |
|---|---|---|
| **DO** | An imperative to the agent: remove, replace, add, make, ensure, keep, show, move, use, put, delete, disable, shorten, rewrite | **Never.** It changes the build, not the words. |
| **COPY** | Words the user explicitly gives *as* the words to display: quoted text, or "the button must say X", "use this exact headline:" | **Yes, verbatim.** This is the only bucket that may be copied letter-for-letter without rewriting. |
| **FACT** | What the product is, who it is for, prices, numbers, limits, a customer's own words | **Yes, transformed.** Facts become copy after rewriting; a fact sentence is raw material, not a finished line. |
| **CONSTRAINT** | Length, tone, placement, audience of the page itself: "keep it short", "above the fold", "works on mobile", "no stock photos" | **Never as copy.** It governs *how* you write; it is not something you write. |
| **META** | Talk about the process or the page as an artefact: "this section should demo X", "the demo recreates…", "as shown below" | **Never.** The page does not talk about itself or how it was built. |

**The default is NOT eligible.** A sentence becomes visible copy only with strong evidence:
quotation marks, an explicit "say/write/label it", or because it is a FACT you have rewritten
into a visitor-facing line. An imperative verb aimed at you ("show", "use", "make sure") is
evidence *against* eligibility, not for it.

## The promotion test

Before any visible line ships, ask for each line:

1. **Who is this sentence for?** If the honest answer is "the person building it" or "the person
   who wrote the prompt", it does not ship.
2. **Would a visitor who never saw the prompt understand why this sentence is on a public page?**
   "Use the care board, not a video of it" fails: the visitor has no video to compare.
3. **Did the user say these exact words *as copy*, in quotes or with "must say"?** If not, the
   line is yours to rewrite from facts — never a paraphrase of an instruction.

## The conversion move

An instruction is a request for an *outcome*. Your job is to name the outcome for the visitor,
from facts — not to announce that the instruction was carried out.

| Instruction (DO / CONSTRAINT) | Leak (what ships wrongly) | Copy (the outcome, from facts) |
|---|---|---|
| "Remove a video, replace it by a live demo" | "Use the care board, not a video of it." / eyebrow: "Interactive preloaded demo" | Headline: "Plants that stay alive on your schedule." Sub: "Fern is a plant care app for forgetful humans: tell it each plant's light and thirst, and get a nudge only when a drink is actually due." The demo *is* the board below; nobody announces the replacement. |
| "Make sure it works on mobile" | "Works beautifully on mobile!" | Fix the layout. The copy says nothing about mobile unless mobile-first use is a FACT ("Plan shifts from the van" — a user fact, not your constraint). |
| "Keep headings short" | "Short, clear headings" / a heading that is a compression note | A short heading that names a thing: "Rooms and prices." |
| "Don't use stock photos" | "No stock photos. Real photos only." | Show real photos. Say nothing. |
| "Show the real UI, not a mockup" | Caption: "Real UI, not a mockup" | The real UI, live. A caption under a visual is process talk (see copy.md). |
| "Above the fold, make a strong first impression" | "An impressive way to…" | The strongest true fact first. |
| "Reuse the existing backend / modernise the stack" (codex#17224's example) | Headline: "Modern ticket handling on top of the current data model" | What a ticket handler gets: "Every ticket, triaged before your first coffee." — from a FACT about triage, if true. |
| "If it needs sudo, make that clear" (codex#17224) | Output line: "No sudo needed." on every run | Handle permissions in code silently; surface text only when the command actually fails. |

Pattern to memorise: **leaks are usually contrast frames about the build** — "X, not Y",
"No X. No Y.", "instead of X" — where Y is whatever the instruction told you to remove. A
contrast whose second half names something the visitor never had is a leak until proven
otherwise. (Contrast in general is budgeted in copy.md; leaked contrast is banned outright.)

## Traps that look like copy but are not

- **Section labels that describe the build**: "Interactive preloaded demo", "Standalone demo",
  "Live preview below", "New section". A label names the visitor's task or the thing itself:
  "Try it with your own notes", or nothing.
- **Headings that read like acceptance criteria**: "Everything in one place", "Built to
  convert", "Designed to impress". Criteria are for your checklist, not the h1.
- **Conditional and fallback notes** turned into UI text: "If X is unavailable, show Y" becomes
  a paragraph about availability. Handle it in code; write copy only for the state the visitor
  is actually in.
- **The user's own frustrated shorthand**: "that dumb video block at the top" must not survive
  in any form — not softened, not as "No more video blocks".
- **Your own plan sentences**: "This section will show…", "Below, you'll find…", "Here are
  three reasons…". The page never narrates itself. (copy-lint: `copy-process-talk`.)

## What to do instead, step by step

1. Save the user's instruction verbatim to `.copy/instructions.txt` before drafting. The lint
   gate compares the page against it.
2. Fill the bucket table in `.copy/brief.md`. Anything you cannot bucket is NOT eligible.
3. For each DO/CONSTRAINT, write one line: *"The visitor outcome this buys is ___"* — answered
   from FACTS, or left unanswered (many instructions buy no visible sentence at all; that is
   correct and most of them should).
4. Draft copy only from COPY (verbatim) and FACT (rewritten).
5. Run `copy-lint.mjs --instructions .copy/instructions.txt`. A `copy-leak` or
   `copy-leak-negated` FAIL means a promoted instruction: rewrite from facts, do not synonym-swap.
6. Re-read every visible line with the promotion test above, out loud if you can.

## When the user genuinely wants instruction-shaped words

If the user quotes the line, or says "the button must say…", that is COPY: ship it word for
word, even if it sounds like an instruction to you. The firewall governs *unquoted* material.
copy-lint enforces the same rule: text inside quotes in the instructions file is exempt from
leak detection, everything else is not. A waived leak (see SKILL.md, waivers) needs a reason
you can defend to a visitor who never saw the prompt.
