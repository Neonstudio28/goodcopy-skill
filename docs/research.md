# Research notes

What was studied before writing the skill, and what each source contributed. The months
matter: copy tells move with every model generation, so dated claims are pinned to dates.

## 1. Leonxlnx/taste-skill — the architecture (borrowed, not the visuals)

Leon Lin's Taste Skill (`design-taste-frontend`, v2.5.1, Nov 2026) is the reference
implementation for an anti-slop agent skill. Its *copy* layer, not its layout system, is
the model here:

- `references/copy.md` — five rules that survive everything: the h1 names the category
  (2–8 words), one hard fact on the first screen, every heading carries a noun naming a
  thing, buttons are a verb + object, one wording per action. Nothing invented beyond a
  searched coined name and marked assumed place hours/prices. No placeholders, no sample
  notes, one wording per fact.
- `references/copy-voice.md` — the **fact sheet** (what it is · for whom · today's
  alternative · true difference · customer words · numbers with sources · one limit · odd
  true details · the offer), the **voice card**, reader-question page shape, and the
  diagnosis that model copy fails from *missing input*, so "the fix is facts and decisions,
  never synonyms."
- `references/copy-moves.md` — per-part moves from pre-LLM professional sites (2014–2021):
  hero forms that name the category; "name-with-a-claim-under-it" section headings; verb-led
  mechanisms; the plain zone for prices/FAQ/forms; microcopy written in-register.
- `references/copy-tells.md` + `scripts/copy-lint.mjs` — second-generation tells with
  **device budgets** (two-fragment headings 1, contrast-in-all-forms 2, negation runs 1,
  virtue words 0), slop-word and stock-phrase bans with literal-use exceptions, residue
  detection, proof-figure and stat-strip rules, and a finish gate whose FAILs block.
  Over-correction table: every ban needs a positive move beside it or the model reaches
  for the nearest substitute.

**What this skill takes:** fact sheet, voice card, copy-first drafting, device budgets,
the counted-tells linter with exit codes, waivers-with-reasons, and the report format.
**What it changes:** the bar is Apple's, so the hero may spend its one two-fragment budget
on a fragment pair ("Pro. Beyond.") provided the sub-line still names the category for an
unknown brand; headline limit is the Apple ≤8 words as a hard FAIL rather than a guideline.

## 2. Apple — the compression discipline

From Apple's product pages and the pattern literature on them (e.g. the apple-design-skill
copywriting module and multiple practitioner teardowns):

- One idea per line; if it can be said in three words, six is a failure of nerve.
- Headline (≤8 words) → subheadline (≤20–25 words) pyramid: benefit first, mechanism and
  proof underneath. Readers who only read subheads still get the pitch.
- Spec → experience conversion: extract the spec, ask what it lets the user do/feel,
  rewrite as that, compress. "18-hour battery" → "All day. And then some." Specs never
  lead; they prove.
- Fragment rhythm and single-word impact ("Whoa.", "Chip. For dip.") — powerful exactly
  because they are rare; as a house style they become the two-fragment tic taste-skill caps.
- Read-aloud test: if it doesn't survive being said out loud to a customer, it isn't copy.

## 3. NN/g — how people actually read

Nielsen Norman Group's scanning research sets the structural constraints: most visitors
scan; the first ~2 words of a heading carry disproportionate weight; front-load keywords
in headlines and links; headlines must work out of context; plain language outperforms
promotional language on comprehension. Hence: category evidence in the first screen,
headings-only story test, ≤8-word headings.

## 4. The leak — instruction-to-UI leakage (the core problem)

openai/codex#17224 (Apr 2026), "Recurrent instruction-to-UI leakage in frontier GPT
models": models collapse *instructions to the agent*, *development criteria*, and *literal
end-user copy* into one category, so process instructions land verbatim in `h*`/`p` nodes.
Reported in the wild: a permissions note ("if it needs sudo, make that clear") becoming
permanent output text; a stack instruction ("reuse the existing backend") becoming the
headline "Modern ticket handling on top of the current data model".

The motivating case for this skill is the same class: the user said *"remove a video and
replace it by a live demo"*; the shipped page headlined *"Use the worksheet board, not a
video of it."* with eyebrow "Interactive preloaded demo" and subhead "This standalone demo
recreates…" — a DO instruction, a CONSTRAINT, and META process talk, all published.

**The firewall** (the skill's main invention): classify input into DO / COPY / FACT /
CONSTRAINT / META before drafting; default to not-eligible; quoted/dictated wording is the
only verbatim-eligible class; lint detects leaks three ways — verbatim n-gram overlap with
directive clauses in the saved original instruction, content-word overlap ≥60% of a visible
line, and the negated-removed-object pattern (a contrast naming something the instruction
removed). Text inside quotes in the instructions file is exempt, which the evals verify
does not block legitimate dictated copy.

## 5. Prior copywriting skills (what to beat)

Public copywriting skills for agents (Rob Palmer's conversion suite, Corey Haines'
marketing skills, several single-file framework packs: AIDA/PAS/FAB…) mostly ship
*frameworks* — formulas for generating persuasive text — with no input classification, no
deterministic gate, and no leak detection. They help an agent write more copy; they do not
stop it publishing its instructions, inventing proof, or repeating model tells across
sections. This skill's bet is the taste-skill one: rules in the skill + a script that
counts + a report that names waivers beats a longer prompt every time.

## Sources

- Leonxlnx/taste-skill, v2.5.1 — github.com/Leonxlnx/taste-skill (SKILL.md, references/copy*.md, scripts/copy-lint.mjs)
- openai/codex#17224 — Recurrent instruction-to-UI leakage (Apr 2026)
- chaos-xxl/apple-design-skill — prompts/copywriting.md (Apple patterns, length constraints, spec conversion)
- NN/g — "Headings Are Pick-Up Lines", "First 2 Words", "Microcontent" (nngroup.com)
- Apple Newsroom / product pages (MacBook Air etc.) — headline/subheadline pyramid in practice
