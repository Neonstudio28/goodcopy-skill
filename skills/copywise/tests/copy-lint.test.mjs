#!/usr/bin/env node
// Deterministic tests for scripts/copy-lint.mjs. Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const lint = path.join(here, '..', 'scripts', 'copy-lint.mjs');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'copy-lint-'));
let n = 0;
function run(content, { ext = '.html', instructions, facts, waivers } = {}) {
  const id = ++n;
  const f = path.join(tmp, `case${id}${ext}`);
  fs.writeFileSync(f, content);
  const argv = [lint, f, '--json'];
  if (instructions !== undefined) { const p = path.join(tmp, `inst${id}.txt`); fs.writeFileSync(p, instructions); argv.push('--instructions', p); }
  if (facts !== undefined) { const p = path.join(tmp, `facts${id}.txt`); fs.writeFileSync(p, facts); argv.push('--facts', p); }
  if (waivers !== undefined) { const p = path.join(tmp, `waiv${id}.json`); fs.writeFileSync(p, JSON.stringify(waivers)); argv.push('--waivers', p); }
  const r = spawnSync(process.execPath, argv, { encoding: 'utf8' });
  let parsed = null;
  try { parsed = JSON.parse(r.stdout); } catch { parsed = null; }
  const file = parsed?.files?.[0];
  return { status: r.status, stderr: r.stderr, file, findings: file?.findings ?? [], waived: file?.waived ?? [] };
}
const page = (h1, extra = '') => `<!doctype html><html lang="en"><head><title>t</title></head><body><h1>${h1}</h1>${extra}</body></html>`;
const ids = (r) => r.findings.map((f) => f.id);
const has = (r, id, sev) => r.findings.some((f) => f.id === id && (!sev || f.sev === sev));

test('slop word FAILs', () => {
  const r = run(page('Seamless worksheets for teachers', '<p>Effortless, powerful planning for every class.</p>'));
  assert.equal(r.status, 1); assert.ok(has(r, 'copy-slop-word', 'FAIL'));
});
test('literal slop exceptions pass (harness, bespoke tailoring, powerful 2000W)', () => {
  const r = run(page('Climbing gym in Leeds', '<p>Book a harness fitting. Bespoke tailoring next door, and a powerful 2,000 W fan.</p>'));
  assert.ok(!has(r, 'copy-slop-word', 'FAIL'), JSON.stringify(r.findings));
});
test('stock phrase FAILs', () => {
  const r = run(page('Payroll for restaurants', '<p>Join thousands of teams worldwide. Unlock the power of payroll.</p>'));
  assert.ok(has(r, 'copy-stock-phrase', 'FAIL'));
});
test('residue FAILs (lorem, template token, TODO)', () => {
  const r = run(page('Bakery on Mill Street', '<p>Lorem ipsum dolor sit amet. [Company Name] TODO</p>'));
  assert.ok(has(r, 'copy-residue', 'FAIL'));
});
test('the screenshot repro: instruction leaks as headline + process talk FAIL', () => {
  const instructions = 'Remove a video section and replace it by a live demo. The board below should be interactive.';
  const html = page('Use the worksheet board, not a video of it.',
    '<p class="eyebrow">Interactive preloaded demo</p><p>This standalone demo recreates the real three-pane workspace with live state.</p><button>Learn more</button>');
  const r = run(html, { instructions });
  assert.equal(r.status, 1);
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), `want copy-leak-negated, got ${ids(r)}`);
  assert.ok(has(r, 'copy-process-talk', 'FAIL'), `want copy-process-talk, got ${ids(r)}`);
  assert.ok(has(r, 'copy-button-banned', 'FAIL'));
});
test('the fixed version passes with the same instructions', () => {
  const instructions = 'Remove a video section and replace it by a live demo. The board below should be interactive.';
  const html = page('Worksheets that fit your class.',
    '<p>Paste your lesson notes. Questions are built to your time, reading level, and standards — then checked before you print.</p><button>Try the board</button><h2>Add your source</h2><p>Pasted lesson notes ground every generated question.</p><button>Print a worksheet</button>');
  const r = run(html, { instructions });
  assert.equal(r.status, 0, JSON.stringify(r.findings, null, 1));
  assert.ok(!r.findings.some((f) => f.sev === 'FAIL'));
});
test('constraint leak: "works on mobile" instruction becomes a heading', () => {
  const r = run(page('Works beautifully on mobile', '<p>Shift planning for restaurant teams.</p>'),
    { instructions: 'Make sure it works on mobile and keep headings short.' });
  assert.ok(has(r, 'copy-leak', 'FAIL'), `want copy-leak, got ${ids(r)}: ${JSON.stringify(r.findings)}`);
});
test('exact quoted copy is eligible (no leak FAIL)', () => {
  const instructions = 'Use this exact headline: "Works on every phone." The button must say "Try it free".';
  const r = run(page('Works on every phone.', '<button>Try it free</button>'), { instructions });
  assert.ok(!has(r, 'copy-leak', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(!has(r, 'copy-leak-negated', 'FAIL'));
});
test('facts in the instruction do not leak-FAIL (only directives do)', () => {
  const instructions = 'Our payroll app saves restaurant teams four hours a week. Remove the pricing section and add a calculator.';
  const r = run(page('Payroll app for restaurant teams', '<p>Four hours a week back, on payroll.</p>'), { instructions });
  assert.ok(!has(r, 'copy-leak', 'FAIL'), JSON.stringify(r.findings));
});
test('hero headline over 8 words FAILs', () => {
  const r = run(page('The very best worksheet maker for busy teachers everywhere'));
  assert.ok(has(r, 'copy-headline-long', 'FAIL'));
});
test('bare command heading FAILs; question heading FAILs without FAQ, WARNs with', () => {
  assert.ok(has(run(page('Get started')), 'copy-bare-command', 'FAIL'));
  const q = run(page('Why worksheets?', '<p>Because…</p>'));
  assert.ok(has(q, 'copy-question-heading', 'FAIL'));
  const qf = run(page('Pricing', '<h2>Frequently asked questions</h2><h3>How much does it cost?</h3>'));
  assert.ok(has(qf, 'copy-question-heading', 'WARN'), JSON.stringify(qf.findings));
  assert.ok(!has(qf, 'copy-question-heading', 'FAIL'));
});
test('two-fragment budget: one passes, three FAIL', () => {
  const one = run(page('Pro. Beyond.', '<p>MacBook Air, named in this line for buyers.</p>'));
  assert.ok(!has(one, 'copy-two-fragment', 'FAIL'));
  const three = run(page('Twelve rooms. Three ways to stay.', '<h2>Short menu. Long list.</h2><h2>Warm light. Quiet rooms.</h2>'));
  assert.ok(has(three, 'copy-two-fragment', 'FAIL'), JSON.stringify(three.findings));
});
test('contrast budget: five contrasts FAIL', () => {
  const r = run(page('Bakery on Mill Street', '<p>Fresh, not frozen. Baked daily, not shipped. Warm, not rushed. Local, not corporate. Simple, not fussy.</p>'));
  assert.ok(has(r, 'copy-contrast', 'FAIL'), JSON.stringify(r.findings));
});
test('banned buttons FAIL; weak verb WARNs; verb+object passes', () => {
  assert.ok(has(run(page('Bakery', '<button>Learn more</button>')), 'copy-button-banned', 'FAIL'));
  assert.ok(has(run(page('Bakery', '<button>Submit</button>')), 'copy-button-weak', 'WARN'));
  const ok = run(page('Bakery on Mill Street', '<button>Book a table</button>'));
  assert.ok(!ok.findings.some((f) => f.id.startsWith('copy-button') && f.sev === 'FAIL'));
});
test('virtue words: five self-praise FAILs, literal "quiet room" does not count', () => {
  const r = run(page('Guesthouse', '<p>We are honest and calm and simply thoughtful. Our quiet room overlooks the bay.</p>'));
  assert.ok(!has(r, 'copy-virtue', 'FAIL'), JSON.stringify(r.findings));
  const r2 = run(page('Guesthouse', '<p>An honest, truly thoughtful, actually careful team that is simply dedicated.</p>'));
  // honest, truly, thoughtful, actually, simply = 5 hits -> FAIL at budget 2 (2*2+1)
  assert.ok(has(r2, 'copy-virtue', 'FAIL'), JSON.stringify(r2.findings));
});
test('proof figure WARNs unsourced, is sourced by --facts', () => {
  const html = page('Invoice app for freelancers', '<p>Save 3x faster billing. Trusted by 10,000+ teams.</p>');
  const r = run(html);
  assert.ok(has(r, 'copy-proof-figure', 'WARN'));
  const r2 = run(html, { facts: 'Invoices processed for 10,000+ teams last year; billing is 3x faster per the founder.' });
  assert.ok(!has(r2, 'copy-proof-figure', 'WARN'), JSON.stringify(r2.findings));
});
test('waivers suppress a FAIL and record the reason', () => {
  const r = run(page('Elevate Pilates studio', '<p>Reformer classes in Leith.</p>'), {
    waivers: [{ id: 'copy-slop-word', match: 'elevate', reason: 'the client\'s own brand name, from the brief' }],
  });
  assert.equal(r.status, 0, JSON.stringify(r.findings));
  assert.equal(r.waived.length, 1);
  assert.match(r.waived[0].waived_reason, /brand name/);
});
test('markdown draft: voice-card lines ignored, slop in body FAILs', () => {
  const md = '# Copy draft\nVoice: apple-clear\nNever: slop words like seamless\n\n## Hero\n# Seamless payroll for teams\n';
  const r = run(md, { ext: '.md' });
  assert.ok(has(r, 'copy-slop-word', 'FAIL'), JSON.stringify(r.findings));
});
test('process talk in a heading FAILs without instructions', () => {
  const r = run(page('Worksheet board', '<h2>As shown below</h2><p>Try it now.</p>'));
  assert.ok(has(r, 'copy-process-talk', 'FAIL'), JSON.stringify(r.findings));
});
test('stat strip and em dashes WARN but do not FAIL', () => {
  const r = run(page('Gym in Leeds', '<p>24/7 access</p><p>180 routes</p><p>40 classes a week</p><p>One pass — no contract — cancel anytime — really.</p>'));
  assert.equal(r.status, 0, JSON.stringify(r.findings));
  assert.ok(has(r, 'copy-stat-strip', 'WARN') || has(r, 'copy-em-dash', 'WARN'));
});
test('bracketed placeholders FAIL ([Bakery Name], [price]); quoted [sic] passes', () => {
  assert.ok(has(run(page('[Bakery Name]', '<p>Sourdough on Mill Street.</p>')), 'copy-residue', 'FAIL'));
  assert.ok(has(run(page('Bakery on Mill Street', '<p>Loaf [price] each.</p>')), 'copy-residue', 'FAIL'));
  const sic = run(page('Bakery on Mill Street', '<p>“Fresh [sic] daily” — the sign outside says so.</p>'));
  assert.ok(!has(sic, 'copy-residue', 'FAIL'), JSON.stringify(sic.findings));
});
test('usage error exits 2', () => {
  const r = spawnSync(process.execPath, [lint], { encoding: 'utf8' });
  assert.equal(r.status, 2);
});
test('cycle1: leak in <title>/meta description FAILs (visible copy there too)', () => {
  const html = '<!doctype html><html><head><title>Use the board, not a video of it</title><meta name="description" content="Worksheets that fit your class."></head><body><h1>Worksheets that fit your class.</h1></body></html>';
  const r = run(html, { instructions: 'Remove a video section and replace it by a live demo.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle1: body-paragraph leak with a ditch synonym FAILs', () => {
  const r = run(page('Worksheets that fit your class.', '<p>Ditch the video. This is better.</p>'),
    { instructions: 'Remove a video section and replace it by a live demo.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle1: plural evasion (videos in instruction, video in headline) FAILs', () => {
  const r = run(page('Not a video. A worksheet.', '<p>Paste lesson notes and print.</p>'),
    { instructions: 'Remove the videos from the hero and show the board instead.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle1: bucket-table lines in --facts do not exempt the removed word', () => {
  const facts = '| DO | remove the video section |\nWhat it is: worksheet builder for teachers';
  const r = run(page('Use the board, not a video of it.', '<p>Paste lesson notes.</p>'),
    { instructions: 'Remove a video section and replace it by a live demo.', facts });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle1: contractions do not eat directive clauses (single quotes not exempt)', () => {
  const r = run(page('Our pricing table', '<p>See every plan side by side.</p>'),
    { instructions: "It's clear we shouldn't keep the pricing table, remove it." });
  assert.ok(has(r, 'copy-leak', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle2: leaked instruction in alt text FAILs; banned submit value FAILs', () => {
  const html = page('Worksheets that fit your class.', '<img src="b.png" alt="Use the worksheet board, not a video of it"><form><input type="submit" value="Learn more"></form>');
  const r = run(html, { instructions: 'Remove a video section and replace it by a live demo.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(has(r, 'copy-button-banned', 'FAIL'), JSON.stringify(r.findings));
});
test('cycle2: empty decorative alt and a real alt description pass', () => {
  const r = run(page('Bakery on Mill Street', '<img src="loaf.jpg" alt=""><img src="shop.jpg" alt="The bakery counter on Mill Street">'));
  assert.equal(r.status, 0, JSON.stringify(r.findings));
});
test('cycle3: fragment hero with no category word from facts WARNs; category present passes', () => {
  const facts = 'What it is: payroll app for restaurants. Saves payroll hours weekly.';
  const bad = run(page('Pro. Beyond.', '<p>Built for busy people everywhere.</p>'), { facts });
  assert.ok(has(bad, 'copy-category-missing', 'WARN'), JSON.stringify(bad.findings));
  const good = run(page('Payroll for restaurants', '<p>Built for busy people everywhere.</p>'), { facts });
  assert.ok(!has(good, 'copy-category-missing'), JSON.stringify(good.findings));
  const noFacts = run(page('Pro. Beyond.', '<p>Built for busy people everywhere.</p>'));
  assert.ok(!has(noFacts, 'copy-category-missing'), 'no --facts: check stays human, no false WARN');
});
test('cycle4: object-less buttons WARN (Get started / Start now); verb+object passes', () => {
  const r = run(page('Payroll for restaurants', '<button>Get started</button><button>Start now</button>'));
  assert.ok(has(r, 'copy-button-weak', 'WARN'), JSON.stringify(r.findings));
  const ok = run(page('Payroll for restaurants', '<button>Print a worksheet</button><button>Try it free</button>'));
  assert.ok(!has(ok, 'copy-button-weak'), JSON.stringify(ok.findings));
});
test('cycle5: streamline/frictionless FAIL; heading proof figures WARN, sourced passes', () => {
  const r = run(page('98% of teachers love it', '<p>Streamline your workflow with frictionless planning.</p>'));
  assert.ok(has(r, 'copy-slop-word', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(has(r, 'copy-proof-figure', 'WARN'), JSON.stringify(r.findings));
  const sourced = run(page('98% of teachers love it', '<p>From our March survey.</p>'), { facts: 'Survey, March: 98% of teachers said they would recommend it.' });
  assert.ok(!has(sourced, 'copy-proof-figure', 'WARN'), JSON.stringify(sourced.findings));
});
test('cycle6: process-talk synonyms FAIL in headings, WARN in body', () => {
  const r = run(page('Worksheets that fit your class.', '<h2>Take a tour</h2><p>Scroll down and here\'s a look at the board.</p>'));
  assert.ok(has(r, 'copy-process-talk', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(has(r, 'copy-process-talk', 'WARN'), JSON.stringify(r.findings));
});
test('cycle7: empty instructions WARNs; reasonless waiver does not suppress; missing flag value exits 2', () => {
  const r = run(page('Use the board, not a video of it.'), { instructions: '' });
  assert.ok(has(r, 'copy-instructions-empty', 'WARN'), JSON.stringify(r.findings));
  const w = run(page('Seamless worksheets', '<p>For teachers.</p>'), { waivers: [{ id: 'copy-slop-word', match: 'seamless', reason: '' }] });
  assert.ok(has(w, 'copy-slop-word', 'FAIL'), 'a waiver without a reason must not suppress');
  const somePage = path.join(tmp, 'flagpage.html'); fs.writeFileSync(somePage, page('Bakery'));
  const missing = spawnSync(process.execPath, [lint, somePage, '--instructions'], { encoding: 'utf8' });
  assert.equal(missing.status, 2); assert.match(missing.stderr, /--instructions needs a value/);
});
test('cycle8: CJK hero counted by characters, not spaces', () => {
  const long = run(page('这是为老师们准备的灵感工作表生成工具可以打印出来分发给学生们', '<p>粘贴你的课程笔记。</p>'));
  assert.ok(has(long, 'copy-headline-cjk-long', 'WARN'), JSON.stringify(long.findings));
  const short = run(page('为老师做的工作表', '<p>粘贴你的课程笔记。</p>'));
  assert.ok(!has(short, 'copy-headline-cjk-long'), JSON.stringify(short.findings));
});
test('cycle9: CSS generated content is linted; aria-hidden does not hide slop; paraphrase earns a synonym WARN', () => {
  const html = '<!doctype html><html><head><title>t</title><style>.x::before{content:"Use the board, not a video of it"}</style></head><body><h1>Worksheets that fit your class.</h1><div aria-hidden="true"><p>Seamless effortless supercharge</p></div></body></html>';
  const r = run(html, { instructions: 'Remove a video section and replace it by a live demo.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(has(r, 'copy-slop-word', 'FAIL'), JSON.stringify(r.findings));
  const para = run(page('Way better than a recording.', '<p>Paste lesson notes and print.</p>'), { instructions: 'Remove a video section and replace it by a live demo.' });
  assert.ok(has(para, 'copy-leak-synonym', 'WARN'), JSON.stringify(para.findings));
});
test('cycle9b: declarative removal ("we removed the video") is a clause; facts-exempt status-quo contrast passes', () => {
  const r = run(page('Ditch the video. Play with it live.', '<p>Paste lesson notes and print.</p>'),
    { instructions: 'We removed the video section and put a live board in its place.' });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
  const ok = run(page('Digital worksheets, not paper.', '<p>Print or share from the board.</p>'),
    { instructions: 'We replaced paper worksheets with digital ones.', facts: 'Replaces paper worksheets for classrooms.' });
  assert.ok(!has(ok, 'copy-leak-negated', 'FAIL'), JSON.stringify(ok.findings));
});
test('cycle10: embedded directive ("I need you to remove…") is detected, no empty-instructions WARN', () => {
  const instructions = 'hey, on our landing page I need you to remove the video section near the top and replace it by a live demo instead.';
  const r = run(page('Ditch the video. Play with it live.', '<p>Paste lesson notes and print.</p>'), { instructions });
  assert.ok(has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(!has(r, 'copy-instructions-empty'), JSON.stringify(r.findings));
});
test('replacement object mentioned positively is not a leak', () => {
  const instructions = 'Remove a video section and replace it by a live demo.';
  const r = run(page('Try the live worksheet board', '<p>Edit it, check it, print it.</p>'), { instructions });
  assert.ok(!has(r, 'copy-leak', 'FAIL'), JSON.stringify(r.findings));
  assert.ok(!has(r, 'copy-leak-negated', 'FAIL'), JSON.stringify(r.findings));
});
