# Facts first, then voice

Model copy reads as model copy for one reason: it is written from style, not from facts.
Fill a template with plausible inventions and every page sounds like every other page.
The fix is never synonyms. It is a fact sheet, a voice decision, and the discipline to
leave empty slots empty.

## 1. The fact sheet

Before the first sentence, write `.copy/brief.md` from the brief, the client's files, and
their existing words. Word for word where you can. Each field feeds a part of the page:

| Field | What it holds | Where it goes |
|---|---|---|
| What it is | One plain sentence, no adjective | headline, sub-line |
| For whom, and not for whom | Best-fit buyer; who should look elsewhere | headline/sub-line, one FAQ line |
| What they do today instead | A spreadsheet, the big rival, nothing | the pain line, the comparison |
| The true difference | What is true here and not elsewhere, with proof | the claims worth a heading |
| The enemy | A habit or category ("re-typing invoices"), never the reader | pain line, one section |
| Customer words | Real phrases from reviews, emails, the brief's quotes | pain line, headings |
| Numbers | Each with where it came from | sentences, the facts the page may state |
| A limit | What it does not do, who it is wrong for | one admission a page |
| Odd true details | History, an object, a ritual, a house word | the texture you would otherwise invent |
| The offer | Price, trial, terms, the one action | buttons, the close |

Rules that make this sheet work:

- **Nothing is invented** beyond copy.md's two exceptions. An empty field stays empty: its
  section shrinks or goes, and your report lists what the client must supply.
- **A thin brief is no reason to stop** when building. Write the best page the facts allow.
  Ask questions only when a person is in the conversation and asked for copy itself — at most
  six, in one message, most useful first: who switched from what and why; the one number you
  would bet on; the objection you hear most; what you are bad at; a strange true detail of
  how you work; three real customer messages.
- **Limits and enemies come from the brief or plain facts of the trade.** An invented flaw is
  still an invention.
- Save the user's instruction separately, verbatim, in `.copy/instructions.txt` (leak-firewall.md).
  The fact sheet is your *rewritten* understanding; the instructions file is the raw input the
  lint gate checks against. Do not edit it after saving.

## 2. The voice card

Write it at the top of `.copy/copy.md`, never on the page:

```
Voice: apple-clear (copy.md register 1) — short, benefit-first, fragments spent once
Pairs: confident, not loud; concrete, not technical; warm never, cold never — plain
Person: "you" for what the buyer gets, "we" sparingly for what we do; the product is the
  subject in feature lines
Sentences: mostly 8-16 words; one long one a section where it explains
House words: the brief's own nouns (plants, light, thirst, snooze), same word every time
Never: virtue words about ourselves, process talk, a pun on the name
```

- **The client's own voice wins.** A writing sample, an old site, or the brief's wording
  overrides the card (never the five rules, never the leak firewall).
- **Voice holds, tone moves.** The hero carries the most voice. Prices, FAQ, forms, and errors
  go plain — the reader is anxious there.
- **The nine-trades test.** Picture the voice on nine unrelated businesses. If it suits them
  all, it is the default model voice (warm, wry, modest, slightly literary). Push it toward
  this client until it wouldn't survive the transfer.

### Registers (pick one; apple-clear is the default)

1. **apple-clear** — benefit first, spec as proof, fragments budgeted. For products a stranger
   must grasp in five seconds: SaaS, apps, consumer tech, any hero.
2. **technical-dry** — exact nouns and figures, humour only in microcopy. Developer tools, B2B
   infrastructure, anything an engineer will skim for the mechanism.
3. **warm-plain** — short sentences, house words, one human detail from the brief. Local
   services, places, care, food. No wry closers on every paragraph.
4. **direct-sales** — problem, mechanism, proof, offer, in the buyer's words. Only when the
   brief itself sells hard (a launch, a course, a close-out). Persuasion is the genre; the
   test is whether every claim stands on a fact from the sheet.

## 3. Shape from the reader's questions

Readers ask, roughly in order: what is this · is it for me · why believe you · how does it
work · what does it cost · what if it goes wrong · what do I do now.

- They don't know the problem → open the sub-line on a moment they recognise.
- They know the problem → name it in their words, then the product.
- They are comparing → lead with the mechanism, what this does differently.
- They know the client → product, offer, price, action, fast.

A section exists only if the fact sheet has true material for it. Five honest sections beat
eight padded ones. Counts follow content: four real features are four cards, one quote is one
quote, zero testimonials is a normal page.

## 4. Drafting moves that come from facts

- **Facts where adjectives want to go.** "Fast" is followed in the same sentence by the figure
  or the mechanism. Adjectives that stay are physical or measurable.
- **Proper nouns over categories**: the actual tool names, the street, the class size.
- **The mechanism in verb-led steps** persuades more than how good it is.
- **The pain in the customer's words**, before the product, when the brief gives them.
- **One admission a page**, plainly, from the brief. It is worth more than a virtue word.
- **Repeat the product's name** rather than cycling through "the platform, the tool, the
  solution".
- **Spec → benefit conversion** (Apple's core move): identify the spec, ask what it lets the
  user do or feel, rewrite as that outcome, compress to the length limit. "18-hour battery" →
  "All day. And then some." The spec survives as proof in the sub-line or a card, never as
  the headline's payload.
