# Copy rules

Apple-level copy has two ancestors here: Apple's own discipline (one idea, benefit first,
every word earns its place) and the plain-copy discipline of taste-skill (name the category,
nothing invented, buttons are a verb and an object). Where they seem to conflict — Apple loves
a fragment headline like "Pro. Beyond.", taste-skill hates two-fragment headings — the
reconciliation is a budget: **one** such headline a page, spent where it lands hardest, and
the next line under it must still tell a stranger what this is.

Read `leak-firewall.md` and `voice-and-facts.md` before drafting. This file is the rules every
page keeps.

## The five rules

1. **One idea per line.** A headline carries one benefit or names one thing. If a line needs
   "and" to hold two selling points, it is two lines. Readers scan; headings alone, read in
   order, must tell the whole story.
2. **The first screen says what this is.** In the first two visible lines (headline plus the
   line under it), a stranger learns the category and who it is for — front-loaded, because
   scanners read the first two words and stop. Apple can open with a fragment ("Titanium.") for
   a product the whole world already knows; an unknown brand cannot. If the headline is a
   benefit or a fragment, the sub-line names the category in its first five words. With
   `--facts`, copy-lint enforces the countable half (`copy-category-missing` WARN when hero +
   sub-line share no content word with the fact sheet); the judgement half stays yours.
3. **Benefit before spec, spec as proof.** Never lead with a number, a chip, a framework.
   Convert: spec → what it lets the user do or feel → one short line. The spec may appear in
   the sub-line or a card as the evidence ("18-hour battery" proves "All day. And then some.").
   One spec per sentence. No jargon the buyer did not bring.
4. **Short beats long, and rhythm is meaning.** Hero headline ≤ 8 words. Sub-line ≤ 25 words,
   one or two sentences. Section heading ≤ 8 words. Body sentences run 8–18 words; one longer
   sentence a section may explain something. Fragments are seasoning, not the diet: more than
   a third of sentences at ≤4 words reads as drumbeat, not confidence.
5. **Buttons are a verb plus what the visitor gets**, same wording everywhere the action
   appears: "Try the care board", "Book a room", "Start a free trial". Never "Learn more",
   "Click here", "Discover", "Submit" alone. At most two actions in the hero, one primary
   wording per action on the whole page.

## Headlines and text

- **Hero headline forms** (choose by what the brief proves): category + buyer ("Payroll app
  for restaurant teams"); category + one true twist ("Tax app that asks eleven questions");
  a benefit with the category in the sub-line ("Plants that stay alive on your schedule." / "Fern
  is a plant care app, built around each plant's light and thirst"); one fragment pair, once a
  page ("Pro. Beyond." — only when the sub-line names the thing). Never a riddle, a greeting,
  a bare command ("Get started"), a question (FAQ excepted), or a line that only makes sense
  after reading the page.
- **Section headings** name the thing ("Rooms and prices", "How printing works") or make one
  plain claim with its noun ("Pays staff on the same day"). Card titles: a verb and its object
  ("Checks reading level", "Warns about double shifts") — unless the order of the cards is the
  content, when they are steps the visitor actually performs.
- **Under a heading:** one or two sentences, 10–40 words. A card body is one or two sentences
  in the buyer's words with one concrete detail. No paragraph over five lines on desktop.
- **Words per screen stay low** (outside product UI itself): roughly 60–80. Cut in this order:
  the second sentence under a heading, card bodies to one sentence, a fourth card, a list the
  picture already shows. The product on screen carries the rest.
- **Numbers sit in sentences with their unit** ("saves four hours a week"), uneven where real
  ("212 routes"). A figure without a source in the brief is not weakened, it is removed.
- **Prices, FAQ, forms, errors: the plain zone.** Tone drops to facts where the reader is
  anxious. An error names the field and what to type. A confirmation repeats the button's own
  words ("Your table request is in.").
- **Microcopy is copy.** Empty states, 404s, field hints, sent messages, cookie and newsletter
  lines: write them in the voice, in a draft, through the same lint. A hand-tuned hero over a
  stock "Oops! Something went wrong" gives the game away.

## What may be assumed

Nothing, with two exceptions: a coined brand name (searched first; the search kept in
`.copy/names.json`), and on a place page, plausible hours and prices marked assumed in your
report. Everything else — reviews, ratings, customer counts, logos, awards, statistics,
quotes, features — comes from the brief or does not appear. An empty slot shrinks or goes;
the report lists what the client must supply. No placeholders, no `[NEED]`, no lorem, no
"coming soon" the brief did not say, no sample/example tags on the page.

**Each fact once, one wording.** A price or a promise is repeated word-for-word only where it
belongs (nav, hero, close); everywhere else it is stated once and left alone.

## Device budget (per page)

Devices are not banned; each works once. Repeated, they become the tell. copy-lint counts them:
over budget is a WARN (fix it or defend it in the report), twice the budget plus one is a FAIL.

| Device | Budget | Note |
|---|---|---|
| Two-fragment heading "X. Y." | 1 | Apple's favourite shape; spend it on the hero |
| Contrast "X, not Y" / isn't / rather than / instead of / without the | 2 in all | count the substitutes together; leaked contrast (see leak-firewall.md) is a FAIL regardless of budget |
| Negation run "No X. No Y." | 1 | only refusals a buyer can check |
| Number-pair heading "Four X, one Y" | 1 | usually a sign the section should just name itself |
| Virtue words about ourselves (honest, simply, actually, calm, quiet…) | 0 target, 2 tolerated | show it with a fact; a literal "quiet room" is not counted |
| `-ing` rider (", ensuring…", ", letting you…") | 1 | end the sentence at its claim |
| Eyebrow/kicker labels | 2 | a heading that names the thing needs none |
| Stat strip (bare figures, no sentences) | 0 | numbers go in the sentences they prove; a price list is not a strip |
| Step numbers on cards | only real order | a visitor's actual sequence, nothing else |
| Footer sign-off / pun on the name | 0 | the footer holds facts |

copy-lint enforces the budgets mechanically: over budget is a WARN (fix it, or keep it
and defend it in the report — an Apple-style page may deliberately carry a second
two-fragment heading), at twice the budget plus one it FAILs.

## Banned

- **Slop words**: delve, tapestry, testament to, realm (non-gaming), embark, beacon,
  multifaceted, paradigm, myriad, plethora, meticulous, intricate, interplay, garner, boasts
  ("has"), elevate, unlock, unleash, empower, harness, supercharge, seamless, effortless,
  cutting-edge, revolutionary, transformative, holistic, next-level, next-generation,
  world-class, best-in-class, game-changer, state-of-the-art, bespoke (non-tailoring),
  synergy, leverage (non-finance), reimagine, powerful (unspecified), robust (unspecified),
  nestled, unparalleled. Each stands in for a fact; find the fact. Literal uses pass: a
  climbing harness, bespoke tailoring, a powerful 2,000 W motor, meaningful finance leverage.
- **Stock lines**: "In today's fast-paced world", "unlock the power of", "the future of X is
  here", "say goodbye to", "whether you're…", "join thousands of", "trusted by teams
  worldwide", "imagine a world where", "look no further", "one-stop shop", "X made simple",
  "at your fingertips", "in just a few clicks", "it's not just a…, it's a…", "not only…but
  also", "here's the thing", "let that sink in", "we've got you covered".
- **Process talk**: anything about the page, the section, the demo, the screenshot, or the
  build ("this section shows", "as shown below", "preloaded", "standalone demo recreates…").
  Enforced by copy-lint (`copy-process-talk`) even without an instructions file.
- **Residue**: chatbot lines ("Certainly!", "I hope this helps", "As an AI…"), template tokens
  (`[Company Name]`, `{{…}}`), markdown showing on a rendered page, lorem ipsum, TODO.
- **Puffery shapes**: "serves as", "stands as", "plays a pivotal role", "in the heart of",
  "where X meets Y", "the world of". Plain "is" and "has" read as a person.
- **Proof figures without a source**: "3× faster", "10,000+ teams", "98% satisfied". Sourced
  figures go in a sentence with a unit, beside the claim they prove.
- Exclamation marks in body copy; emoji as bullets; all-caps labels beyond one eyebrow style.

## Checks a script cannot do (you must)

1. **Read every heading in order, alone.** If they don't tell the story, rewrite.
2. **Read it aloud as the client.** Cut any sentence they would not say about themselves.
3. **The rival swap.** Put a rival's name (or the same trade in another town) into the
   headline, sub-line, and headings. A line still true of the rival says nothing about this
   client: rewrite it from the fact sheet.
4. **The stranger test.** Give only the page's text to a fresh reader (a subagent if you have
   one): what is this, who is it for, why this over the alternative, what does it cost, what
   would make you hesitate, which three lines could be on any website? Fix what it finds.
5. **The promotion test** from leak-firewall.md, line by line, against `.copy/instructions.txt`.
