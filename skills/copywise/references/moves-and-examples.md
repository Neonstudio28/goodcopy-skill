# Moves and examples

The move for each part of the page, and worked conversions. Learn the move, never the line:
every example below is for a made-up client unless it is the leak repro, which is labelled.

## Hero

| Form | Example (invented clients) | When |
|---|---|---|
| Category + buyer | "Payroll app for restaurant teams" | Unknown brand, known category |
| Category + true twist | "Tax app that asks eleven questions" | The twist is in the fact sheet |
| Benefit headline, category in sub-line | "Plants that stay alive on your schedule." / "Fern is a plant care app, built around each plant's light and thirst." | The benefit is proven by the sub-line's mechanism |
| One fragment pair | "Pro. Beyond." | Known product; sub-line still names the thing; once a page at most |
| Narrow superlative | "The only ferry to the island in winter" | The brief proves it, next line says how |

The sub-line does one job: how it works plus the main benefit (or, for a place, the fact with
hours). 15–25 words. Never a row of adjectives, never a second headline.

## Section headings, cards, close

- Default: a heading that **names the thing**, with the claim in the line under it.
  "How watering works" / "The board shows each plant's thirst at a glance, so a drink due
  is obvious." (label from the visitor's task, claim from a fact)
- Verb + object where the reader acts: "Set your class fit", "Send invoices from the van".
- Card titles: verb + object, one line, real words. Never a coy label ("The market run").
- The close restates the hero's promise with one fact, and the main action in the hero's exact
  wording.
- FAQ headings may be questions (the buyer's real objection); everywhere else they may not.
- Buttons, prices, forms: the plain zone (copy.md). Perks literal and priced. Risk reversals
  only when true.

## Microcopy (write it, lint it)

- Form error: "Mondays we are closed: choose a day from Tuesday to Sunday." — names the field
  and the fix.
- Sent: "Your request is in. We reply before noon tomorrow." (times from the brief only)
- Empty state: "No plants yet. Your first reminder is set up in two minutes." — only the "two
  minutes" if the brief proves it.
- 404: "This page moved. The menu is one click up."

## The leak repro, worked end to end

**Input** (a real reported failure, retold with a fictional product): Fern, a plant-care app.
The user says: *"remove a video and replace by live demo"* — plus facts in the project: you
tell Fern each plant's light and thirst; it nudges only when a drink is due; you can snooze
everything while away.

**Bucket table** (`.copy/brief.md`, internal only):

| Sentence | Bucket | Outcome for the visitor |
|---|---|---|
| "remove a video" | DO | Nothing visible. The video is gone; nobody is told. |
| "replace by live demo" | DO | The board is live and playable. No sentence announces the replacement. |
| light + thirst in, due-only nudges, snooze | FACT | The sub-line and the step cards. |

**Shipped wrongly:**

> Eyebrow: INTERACTIVE PRELOADED DEMO
> H1: "Use the care board, not a video of it."
> Sub: "This standalone demo recreates the real three-pane care workspace with live state…"

Three leaks: a contrast against the removed object, process talk ("standalone demo recreates"),
and a build label ("preloaded demo") wearing an eyebrow's clothes.

**Drafted right** (`.copy/copy.md` first, then markup):

> H1: "Plants that stay alive on your schedule." (7 words, one idea)
> Sub: "Fern is a plant care app for forgetful humans: tell it each plant's light and thirst,
> and get a nudge only when a drink is actually due." (mechanism + fact)
> Button: "Try the care board" (verb + object, used once)
> Steps (real order): Add your plants → Set light and thirst → Get reminders → Snooze for a trip
> One card line: "Everything pauses while you're away." — a FACT about snooze, not a note
> about the page.

Why it passes the promotion test: every line is something a plant owner who never saw the
prompt needs. Nothing mentions video, removal, preloading, or recreation. The demo's liveness
is *shown* by the board being playable; the words sell the outcome (plants alive on a
schedule that survives a trip) instead of narrating the build. Recorded end to end in
`examples/demo-project/`.

## Spec → benefit conversions (invented briefs)

| Spec in the brief | Headline-shaped leak | Apple-clear line |
|---|---|---|
| 48MP camera, sensor-shift stabilisation | "48MP main camera sensor" | "Every detail. Captured beautifully." + sub-line carries the spec as proof |
| 18-hour battery | "18 hours of battery life" | "All day. And then some." |
| Reads invoices in ~4 seconds, OCR + rules | "AI-powered invoice processing platform" | "Invoices read in four seconds." / sub: "Forward the email. The total and due date are filled in before you open it." |
| Local-first storage, end-to-end encrypted | "Secure seamless cloud solution" | "Your notes never leave your devices." — only if the brief proves local-first |

## Slop → fact rewrites

| Slop line | Fact it was standing in for | Rewrite |
|---|---|---|
| "Seamless onboarding" | Setup is email + one CSV import | "Set up with your email and last year's CSV. No migration call." |
| "Powerful analytics" | Two reports: payroll by week, by person | "Payroll by week and by person. Exported as CSV." |
| "Trusted by thousands of teams" | (No source in brief) | Cut. Or a plain fact strip: "Used by 14 restaurants in Ghent since 2023." — if sourced |
| "Revolutionise your workflow" | (No fact) | Cut the heading; name the section by its thing |
