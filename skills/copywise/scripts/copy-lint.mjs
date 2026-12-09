#!/usr/bin/env node
/*
  copywise-skill copy-lint.mjs - lint user-visible copy for slop, leaked instructions,
  process talk, and over-used devices. Node 20+, no dependencies.

    node copy-lint.mjs <page.html | draft.md | file.txt> [more...]
      [--instructions <prompt.txt>]   raw user instruction; visible copy must not leak it
      [--facts <facts.txt>]           sourced facts; proof figures found here are downgraded,
                                      and their content words are exempt from leak detection
      [--waivers <waivers.json>]      [{id, match, reason}] suppress a finding by id + substring
      [--year YYYY]                   expected copyright year (default: current year)
      [--json]

  Exit: 0 = no FAIL, 1 = FAIL present, 2 = usage / unreadable file.
  FAIL: residue, slop words, stock phrases, instruction leaks (verbatim, overlap, negated
        removed-object), process talk in visible text, hero headline > 8 words, a device at
        twice its budget plus one, banned button labels.
  WARN: device over budget, weak button, question heading (with FAQ in doc), proof figures
        without a facts source, stat strip, em dashes > 2, exclamations, stale copyright year.
  Rules: references/copy.md, references/leak-firewall.md.
*/
import fs from 'node:fs';
import path from 'node:path';

const die = (m) => { console.error('copy-lint: ' + m); process.exit(2); };
const args = process.argv.slice(2);
const files = []; let instructions = '', factsText = '', waivers = [], asJson = false, YEAR = new Date().getFullYear();
let instructionsPath = '', factsPath = '', waiversPath = '';
let argI = 0;
const needVal = (flag) => { const v = args[++argI]; if (v === undefined || v.startsWith('--')) die(`${flag} needs a value`); return v; };
for (argI = 0; argI < args.length; argI++) { const i = argI;
  const a = args[i];
  if (a === '--json') asJson = true;
  else if (a === '--instructions') instructionsPath = needVal(a);
  else if (a === '--facts') factsPath = needVal(a);
  else if (a === '--waivers') waiversPath = needVal(a);
  else if (a === '--year') { YEAR = parseInt(needVal(a), 10); if (!(YEAR > 1990 && YEAR < 2200)) die('--year needs a year'); }
  else if (a.startsWith('--')) die('unknown option ' + a);
  else files.push(a);
}
if (!files.length) die('usage: copy-lint.mjs <page.html|draft.md|file.txt> [more...] [--instructions prompt.txt] [--facts facts.txt] [--waivers waivers.json] [--json]');
const readOr = (p, what) => { try { return fs.readFileSync(p, 'utf8'); } catch (e) { die(`cannot read ${what} ${p}: ${e.message}`); } };
if (instructionsPath) instructions = readOr(instructionsPath, 'instructions');
if (factsPath) factsText = readOr(factsPath, 'facts');
if (waiversPath) { try { waivers = JSON.parse(readOr(waiversPath, 'waivers')); } catch (e) { die(`waivers ${waiversPath} is not valid JSON: ${e.message}`); } }

// ---------------------------------------------------------------- text utilities
const ENT = { nbsp: ' ', amp: '&', mdash: '—', ndash: '–', rsquo: "'", lsquo: "'", ldquo: '"', rdquo: '"', middot: '·', hellip: '…', quot: '"', apos: "'", lt: '<', gt: '>', euro: '€', pound: '£', copy: '©' };
const decode = (s) => s.replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(+n); } catch { return ' '; } })
  .replace(/&#x([0-9a-f]+);/gi, (_, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch { return ' '; } })
  .replace(/&([a-z]+);/gi, (m, n) => ENT[n.toLowerCase()] ?? ' ');
const tidy = (s) => s.replace(/[‘’ʼ′]/g, "'").replace(/[“”„″]/g, '"').replace(/[    ]/g, ' ');
const squash = (s) => s.replace(/\s+/g, ' ').trim();
const wc = (s) => s.split(/\s+/).filter(Boolean).length;
const clip = (s, n = 110) => (s.length > n ? s.slice(0, n - 3) + '...' : s);
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const wordRe = (w) => new RegExp(`\\b${esc(w).replace(/ /g, '\\s')}\\b`, 'gi');
const ABBR = /\b(St|Ste|Dr|Mt|Mr|Mrs|Ms|Co|No|Nos|Nr|Ave|Rd|Ln|Ltd|Inc|Jr|Sr|Ft|Pt|Prof|Rev|Capt|Sgt|Lt|vs|approx|est|incl|excl|dept|tel|fig|vol|ca|cf|e\.g|i\.e|a\.m|p\.m)\./gi;
const unabbr = (s) => s.replace(ABBR, (m) => m.replace(/\./g, '․'));
function sentenceAt(b, i) {
  const t = unabbr(b); let s = 0;
  for (const m of t.matchAll(/[.!?](?=\s+[A-Z"'(])/g)) { if (m.index >= i) break; s = m.index + 1; }
  const e = t.slice(i).search(/[.!?](\s+[A-Z"'(]|\s*$)/);
  return b.slice(s, e < 0 ? b.length : i + e + 1).trim();
}

// ---------------------------------------------------------------- reading copy
const BLOCK = new Set('address article aside blockquote body br dd details dialog div dl dt fieldset figcaption figure footer form h1 h2 h3 h4 h5 h6 header hr html li main nav ol p section summary table tbody td tfoot th thead tr ul option caption legend'.split(' '));
const LINE_TAGS = new Set(['a', 'button', 'label']);
const EYEBROW = /^(eyebrow|kicker|overline|pretitle|section-label|section-kicker|tagline|tag-line)(__|--|$)/;
const attrOf = (a, k) => { const m = a.match(new RegExp(`(?:^|\\s)${k}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i')); return m ? (m[1] ?? m[2] ?? m[3]) : null; };
const hasAttr = (a, k) => new RegExp(`(?:^|\\s)${k}(?=[\\s=/>]|$)`, 'i').test(a);

// Returns {title, meta, blocks:[{text,heading,footer}], lines:[{text,footer}], headings:[{level,text}], eyebrows, actions:[text], all}
function readHtml(raw) {
  const title = tidy(decode(((raw.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || '').replace(/<[^>]+>/g, ' ')));
  const metaTag = [...raw.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).find((t) => /name\s*=\s*["']?description/i.test(t));
  const meta = metaTag ? tidy(decode(attrOf(metaTag.slice(5), 'content') || '')) : '';
  // CSS generated content (::before/::after) is visible copy too: collect multi-word strings
  const cssContent = [...raw.matchAll(/content\s*:\s*(?:"([^"]{3,200})"|'([^']{3,200})')/gi)]
    .map((m) => squash(tidy(decode(m[1] || m[2] || '')))).filter((s) => wc(s) >= 2);
  const skipBody = raw.replace(/<!doctype\b[^>]*>/gi, ' ').replace(/<\?[\s\S]*?\?>/g, ' ').replace(/<head\b[\s\S]*?<\/head>/gi, ' ')
    .replace(/<(script|style|svg|template|noscript)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ');
  const blocks = [], lines = [], headings = [], actions = [], alts = [];
  let block = '', line = '', head = null, foot = 0, eyebrows = 0, actionBuf = null;
  const flushLine = () => { const t = squash(line); if (t) lines.push({ text: t, footer: foot > 0 }); line = ''; };
  const flushBlock = () => { flushLine(); const t = squash(block); if (t) blocks.push({ text: t, heading: head ? head.level : 0, footer: foot > 0 }); block = ''; };
  const flushAction = () => { if (actionBuf !== null) { const t = squash(actionBuf); if (t) actions.push(t); actionBuf = null; } };
  for (const m of skipBody.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*)>|([^<]+)|</g)) {
    if (m[4] !== undefined || m[0] === '<') {
      const t = tidy(decode(m[4] ?? '<'));
      block += t; line += t; if (head) head.text += t; if (actionBuf !== null) actionBuf += t;
      continue;
    }
    const close = m[1] === '/', tag = m[2].toLowerCase(), a = m[3] || '';
    if (!close && (attrOf(a, 'class') || '').split(/\s+/).some((c) => EYEBROW.test(c))) eyebrows++;
    // alt text, placeholders and submit-button values are visitor-visible copy: read them too
    if (!close) {
      const alt = squash(tidy(decode(attrOf(a, 'alt') || '')));
      if (alt) alts.push(alt);
      if (tag === 'input') {
        const ph = squash(tidy(decode(attrOf(a, 'placeholder') || '')));
        if (ph) alts.push(ph);
        if (/^(submit|button|reset)$/i.test(attrOf(a, 'type') || '')) {
          const v = squash(tidy(decode(attrOf(a, 'value') || '')));
          if (v) actions.push(v);
        }
      }
    }
    if (tag === 'a' || tag === 'button') {
      if (!close && actionBuf === null) { flushLine(); actionBuf = ''; block += ' '; }
      else if (close) { block += ' '; flushAction(); }
      continue;
    }
    if (/^h[1-6]$/.test(tag)) {
      flushBlock();
      if (!close) head = { level: +tag[1], text: '' };
      else if (head) { const t = squash(head.text); if (t) headings.push({ level: head.level, text: t }); head = null; }
      continue;
    }
    if (tag === 'footer') { flushBlock(); foot = Math.max(0, foot + (close ? -1 : 1)); continue; }
    if (BLOCK.has(tag)) { flushBlock(); if (head) head.text += ' '; continue; }
    if (LINE_TAGS.has(tag)) { flushLine(); if (!/\s$/.test(block)) block += ' '; }
  }
  flushBlock(); flushAction();
  return { title: squash(title), meta: squash(meta), blocks, lines, headings, eyebrows, actions, alts: [...alts, ...cssContent], all: squash(blocks.map((b) => b.text).join(' ') + ' ' + alts.join(' ') + ' ' + cssContent.join(' ') + ' ' + title) };
}

const DRAFT_LABEL = /^((the )?(hero|footer|prices?|faq|about|story|close|closing|nav|header|buttons|microcopy|meta)|(copy )?draft\b.*)$/i;
const CARD = /^(voice|register|pairs|person|sentences|humou?r|house words|never|tone|reader|notes?)\s*:/i;
const BUCKET_LINE = /^(DO|COPY|FACT|CONSTRAINT|META)\s*:/i;
function readText(raw) {
  const ls = []; let fence = false;
  raw = raw.replace(/<!--[\s\S]*?-->/g, ' '); // draft markers (<!-- exact -->) are notes, not copy
  for (const l0 of tidy(raw).split(/\r?\n/)) {
    const l = l0.trim();
    if (/^(```|~~~)/.test(l)) { fence = !fence; continue; }
    if (fence || !l || CARD.test(l.replace(/^[-*]\s+/, '')) || BUCKET_LINE.test(l.replace(/^[-*]\s+/, ''))) continue;
    ls.push(l);
  }
  const blocks = [];
  for (const l of ls) {
    const lv = (l.match(/^#{1,6}(?=\s)/) || [''])[0].length;
    blocks.push({ text: l.replace(/^#+\s*/, '').replace(/^[-*]\s+/, ''), heading: lv <= 4 ? lv : 0, footer: false });
  }
  const copy = blocks.filter((b) => !(b.heading && DRAFT_LABEL.test(b.text)));
  const headings = copy.filter((b) => b.heading).map((b) => ({ level: b.heading, text: b.text }));
  const actions = copy.filter((b) => /^[-*]\s*(button|action)\s*:/i.test(b.text)).map((b) => b.text.replace(/^[-*]\s*(button|action)\s*:\s*/i, ''));
  return { title: '', meta: '', blocks: copy, lines: copy.map((b) => ({ text: b.text, footer: false })), headings, eyebrows: 0, actions, alts: [], all: copy.map((b) => b.text).join(' ') };
}

// ---------------------------------------------------------------- rule data
const SLOP = ['delve', 'delves', 'tapestry', 'testament to', 'realm', 'embark', 'beacon', 'multifaceted', 'paradigm', 'myriad', 'plethora', 'meticulous', 'meticulously', 'intricate', 'interplay', 'garner',
  'elevate', 'elevates', 'elevated', 'elevating', 'unlock', 'unlocks', 'unleash', 'unleashes', 'empower', 'empowers', 'empowering', 'harness', 'supercharge', 'supercharged', 'turbocharge', 'seamless', 'seamlessly', 'effortless', 'effortlessly',
  'cutting-edge', 'revolutionary', 'revolutionize', 'revolutionise', 'transformative', 'holistic', 'next-level', 'world-class', 'best-in-class', 'game-changer', 'game changer', 'game-changing', 'state-of-the-art', 'bespoke', 'synergy', 'leverage',
  'reimagine', 'reimagined', 'reimagining', 'next-generation', 'next-gen', 'powerful', 'robust', 'nestled', 'boasts', 'unparalleled', 'unrivaled', 'unrivalled',
  'streamline', 'streamlines', 'streamlined', 'streamlining', 'frictionless', 'frictionlessly'];
const SPEC = String.raw`\d[\d,.]*\s?(w|kw|hp|ps|v|nm|mah|wh|kwh|lumens?|lm|watts?|volts?|pa|bar|cc|l|litres?|liters?|kg|rpm)\b`;
const LITERAL = {
  harness: /^(?!(es|ed|ing)?\s+(the|your|our|its|their|this|that|every|all|ai|data|power)\b)/i,
  unlock: /^s?\s+(the |your |a )?(door|doors|bike|bikes|car|phone|scooter|scooters|locker|lockers|gate|box|room)\b/i,
  unlocks: /^\s+(the |your |a )?(door|doors|bike|car|phone|scooter|locker|gate|box|room)\b/i,
  elevated: /^\s+(train|track|tracks|walkway|platform|terrace|deck|heart rate|heart-rate|position|ground|site|plot|bed|beds|garden|view|views|railway|line)\b/i,
  seamless: /^\s+(knit|knitted|knitting|garments?|socks?|tights|leggings|bras?|tubes?|pipes?|steel|gutters?|flooring|floors?|stockings|underwear)\b/i,
  bespoke: /^\s+(tailoring|tailor|tailors|suits?|shirts?|shoes|boots|jackets?|trousers|joinery|kitchens?|furniture|cabinetry|wardrobes?)\b/i,
  leverage: (a, b) => /^\s+(of\s+\d|up to|ratios?|limits?|\d)/i.test(a) || /^[^.]{0,24}\b\d+:\d+\b/.test(a) || /\b(with|max(imum)?|margin|financial|high|low|no)\s+$/i.test(b),
  tapestry: (a, b) => /^\s+(weaving|weavers?|workshops?|class(es)?|courses?|looms?|museum|studio|restoration|conservation|kits?|wool|yarn|frames?)\b/i.test(a) || /\b(woven|wool|silk|hand-woven|medieval|antique)\s+$/i.test(b),
  intricate: /^\s+(lace|beadwork|embroidery|carvings?|inlays?|marquetry|filigree|knotwork|cutwork|quilting|stitch(ing|es)?|engravings?|joints?|dovetails?|smocking|plasterwork|ironwork|woodwork|tracery)\b/i,
  powerful: new RegExp(String.raw`^\s+(and\s+)?${SPEC}`, 'i'),
  robust: /^\s+(steel|stainless|aluminium|aluminum|alloy|oak|ash|beech|timber|cast[- ]iron|iron|carbon|frames?|chassis|casing|housing|hinges?|axles?|welds?|tyres?|tires?|zips?|stitching|canvas|leather)\b/i,
};
const literal = (w, after, before) => { const l = LITERAL[w]; return !!l && (typeof l === 'function' ? l(after, before) : l.test(after)); };
const STOCK = [/in today'?s (fast-paced|digital|modern|ever-changing|busy)/i, /unlock the (power|potential)/i, /harness the power/i, /the future of [a-z]+ is (here|now)/i, /say goodbye to/i,
  /whether you'?re an? /i, /look no further/i, /join (thousands|millions|hundreds) of/i, /trusted by (teams|businesses|companies|brands|people) (worldwide|everywhere|around the world)/i, /imagine a world/i,
  /ready to (transform|take your|elevate|level up)/i, /ever-evolving/i, /one-stop shop/i, /take (it|your [a-z]+|things) to the next level/i,
  /\b(it'?s|this is|we'?re|we are) not just (a|an|another)\b/i, /\bnot only\b[^.!?]{1,60}\bbut also\b/i, /\bhere'?s the thing\b/i, /\blet that sink in\b/i, /\blet'?s dive in\b/i,
  /\bit'?s (important|worth) (to note|noting)\b/i, /\b(in|with) just a few clicks\b/i, /\bwe'?ve got you covered\b/i, /\bthe possibilities are endless\b/i, /\bat your fingertips\b/i, /\b[a-z]+ made (simple|easy)\b/i];
const RESIDUE = [/lorem ipsum/i, /\[(your |company |brand |business )?(company|brand|business|product) name\]/i, /\bcertainly!/i, /\bi hope this helps\b/i, /\bas an ai\b/i, /\[insert\b/i, /\[NEED\b[^\]]*\]?/i, /\{\{\s*[\w.]+\s*\}\}/, /\bgreat question!/i, /\bTODO\b(?![\w-]*ing)/,
  // a bracketed placeholder left for the client: [Bakery Name], [price], [City Name] (a quoted "[sic]" stays legal)
  /\[[A-Z][^\]\n]{0,50}\]/, /\[[^\]\n]{0,30}\b(name|city|town|price|amount|date|year|service|product|company|business|brand|title|headline|tagline)\b[^\]\n]{0,30}\]/i];
const MARKDOWN = [/\*\*(?=[^\s*])[^*\n]{1,60}(?<=[^\s*])\*\*/, /(^|\s)#{2,3} [A-Z]/];
const VIRTUE = ['honest', 'honestly', 'calm', 'calmly', 'quiet', 'quietly', 'actually', 'genuine', 'genuinely', 'truly', 'simply', 'thoughtful', 'thoughtfully', 'carefully', 'intentional', 'intentionally', 'steady', 'dependable'];
const VIRTUE_THING = /^\s+(rooms?|bedrooms?|hours?|streets?|lanes?|roads?|corners?|carriages?|zones?|side|end|areas?|nights?|mornings?|evenings?|seasons?|months?|days?|weeks?|times?|tables?|spots?|places?|gardens?|villages?|valleys?|bays?|beach(es)?|coves?|waters?|seas?|lakes?|rivers?|harbou?r|conditions|weather|winds?|mode|motors?|fans?|pumps?|engines?|compressors?|keyboards?|keys|switches|cabins?|wards?|floors?|parts?|spares?|leather|wool|silk|antiques?|replacements?|flow|current|supply|pace|state|climb|descent|rain|breeze)\b/i;
const VIRTUE_LIT_WORDS = new Set(['calm', 'quiet', 'steady', 'genuine']);
const VIRTUE_MACHINE = /\b(runs?|running|hums?|closes?|shuts?|opens?|spins?|turns?|rolls?|glides?|operates?|works?|starts?|drives?|flows?|sits?)\s+$/i;
const VIRTUE_SELF = /^(team|service|staff|approach|process|brand|company|studio|design|support|people|tone|voice|work|product|app|software|advice|prices?|pricing|way|style|we|i)$/i;
const VIRTUE_PLACE = /\b(the|a|this|that|its|their|each|every|our)\s+([a-z-]+)(\s+[a-z-]+)?\s+(is|are|stays?|gets?|was|were|feels?|remains?|keeps?|lies|lie|turns?|goes|go|falls?)\s+(\w+\s+)?$/i;
function virtueLiteral(w, after, before) {
  if (/ly$/.test(w)) return VIRTUE_MACHINE.test(before);
  if (!VIRTUE_LIT_WORDS.has(w)) return false;
  if (VIRTUE_THING.test(after)) return true;
  const p = before.match(VIRTUE_PLACE);
  return !!p && !VIRTUE_SELF.test(p[3] ? p[3].trim() : p[2]) && p[1].toLowerCase() !== 'our';
}
const PUFF = [/\bserves as\b/i, /\bstands as\b/i, /\bpivotal\b/i, /\bcrucial\b/i, /\bplays an? (key|vital|crucial|pivotal|central) role\b/i, /\bin the heart of\b/i, /\bwhere [a-z]+(?: [a-z]+)? meets [a-z]+/i, /\bas seen in\b/i, /\bthe world of\b/i];
// strong process talk: FAIL anywhere. soft: FAIL in headings/actions, WARN in body.
const PROCESS_STRONG = [/preloaded/i, /standalone (demo|page|version)/i, /\bdemo recreates\b/i, /\brecreates the\b/i, /this section (shows|introduces|walks)/i, /as shown below/i, /as (shown|seen) above/i, /screenshot below/i, /in this (live )?demo\b/i, /this (live )?demo\b/i];
const PROCESS_SOFT = [/this (section|page|screen|hero)\b/i, /below,? (you|we)/i, /here are \d+ reasons/i, /we'?ve (added|built|included)/i, /you'?ll find below/i, /on this page\b/i, /in this section\b/i,
  /take a (quick |mini |short )?tour/i, /scroll (down|up)\b/i, /here'?s a look\b/i, /in the (demo|video|screenshot) below/i, /above,? (you|we)/i];

// ---------------------------------------------------------------- leak detection
const STOP = new Set('a an the it its this that these those and or but by with to of for on in at as from into your our you we they them their is are was were be been being have has had do does did will would can could should must may might shall i me my mine he she his her hers him us who whom which what when where why how than then so such if when while because just also very really more most much many own same other another each every any all no not only over under again once here there above below'.split(' '));
const GENERIC = new Set('page section screen hero heading headings headline copy text website site make sure please keep short long use using show put add remove replace change move turn turn into demo live section above fold first new good great simple clean nice beautiful really just make sure ensure include set get gets got'.split(' '));
// split hyphens (mobile-first -> mobile, first) and stem a trailing plural s consistently on
// both sides, so "videos" in an instruction matches "video" in a headline
const stem = (w) => (w.length > 4 && w.endsWith('s') && !w.endsWith('ss') ? w.slice(0, -1) : w);
const contentWords = (s, exempt) => (s.toLowerCase().match(/[a-z][a-z'-]*/g) || [])
  .flatMap((tok) => tok.split('-'))
  .filter((w) => w.length >= 3 && !STOP.has(w) && !GENERIC.has(w))
  .map(stem)
  .filter((w) => w.length >= 3 && !STOP.has(w) && !GENERIC.has(w) && !(exempt && exempt.has(w)));
const DIRECTIVE_FIRST = /^(please\s+)?(remove|replace|delete|add|make|ensure|keep|avoid|use|show|put|move|change|convert|turn|disable|enable|hide|shorten|rewrite|build|create|include|exclude|drop|swap|switch|fix|update|rename|reorder|place|insert|start|stop|don't|dont|shouldn't|shouldnt|mustn't|mustnt|do\s+not|never|no\s+longer|get\s+rid\s+of)\b/i;
// -n't contractions spelled out: \bshould\b never matches "shouldn't" (shouldn + 't)
const DIRECTIVE_ANY = /\b(make\s+sure|ensure|don't|dont|shouldn't|shouldnt|mustn't|mustnt|won't|can't|isn't|aren't|doesn't|didn't|do\s+not|never|must|should|needs?\s+(you\s+)?to|wants?\s+you\s+to|asked\s+you\s+to|instead\s+of|get\s+rid\s+of|removed|replaced|deleted|dropped)\b|\b(?:took|taken)\s+\w+\s+away\b/i;
function doClauses(raw, exempt) {
  // double/curly/backtick quoted spans are COPY (explicit wording): exempt them entirely.
  // Single quotes are NOT exempt: apostrophes in contractions ("shouldn't") would eat real clauses.
  const noQuotes = raw.replace(/"[^"\n]{1,300}"|`[^`\n]{1,300}`|“[^”\n]{1,300}”/g, ' ');
  const clauses = [];
  for (const rawSentence of noQuotes.split(/(?<=[.!?])\s+|\n+/)) {
    const s = squash(rawSentence.replace(/^\s*(?:\d+[.)]\s*|[-*•]\s*)+/, '')); if (!s) continue;
    // a sentence may hold two directives joined by comma/and: "remove the video, replace it with a demo" -> keep whole sentence as one clause
    const words = s.split(/\s+/);
    const head = words.slice(0, 4).join(' ');
    if (DIRECTIVE_FIRST.test(s) || DIRECTIVE_ANY.test(s) || DIRECTIVE_FIRST.test(head.replace(/^and\s+/i, '').replace(/^then\s+/i, ''))) {
      clauses.push({ text: s, words: contentWords(s, exempt) });
    }
  }
  return clauses;
}
function removedObjectWords(clauses, exempt) {
  const out = new Set();
  const boundary = new Set(['with', 'by', 'and', 'instead', 'using', 'via', 'so', 'to']);
  for (const c of clauses) {
    const took = c.text.match(/\b(?:took|taken)\s+(.+?)\s+away\b/i);
    if (took) { for (const w of contentWords(took[1], exempt)) out.add(w); continue; }
    const m = c.text.match(/\b(remove|removed|delete|deleted|drop|dropped|replace|replaced|get rid of|swap out|swapped out|no longer)\b([^.,;:!?]*)/i);
    if (!m) continue;
    const isReplace = /replace|swap/i.test(m[1]);
    const after = m[2];
    // for "replace X with/by Y": X is before with/by; for "remove X and ...": X ends at 'and'
    let chunk = after;
    if (isReplace) { const cut = chunk.search(/\s+(with|by|using|via)\s+/i); if (cut >= 0) chunk = chunk.slice(0, cut); }
    for (const w of contentWords(chunk, exempt)) {
      if (boundary.has(w)) break;
      out.add(w);
      if (out.size > 40) break;
    }
  }
  return out;
}
// near-synonyms of commonly removed objects: a paraphrased leak ("better than a recording"
// for a removed video) earns a WARN for human judgement, never a silent pass
const REMOVED_SYNONYMS = { video: ['recording', 'clip', 'footage', 'movie', 'film'], demo: ['preview'], photo: ['picture', 'image', 'screenshot'], screenshot: ['image', 'picture', 'photo'], pricing: ['price', 'cost'], price: ['pricing', 'cost'] };
function removedSynonyms(removed) {
  const out = new Set();
  for (const w of removed) for (const s of (REMOVED_SYNONYMS[w] || [])) if (!removed.has(s)) out.add(s);
  return out;
}
function longestCommonRun(a, b) {
  let best = 0;
  for (let i = 0; i < a.length; i++) for (let j = 0; j < b.length; j++) {
    let k = 0; while (a[i + k] && a[i + k] === b[j + k]) k++;
    if (k > best) best = k;
  }
  return best;
}

// ---------------------------------------------------------------- lint one file
function lintOne(file) {
  const raw = fs.readFileSync(file, 'utf8');
  const isHtml = /\.html?$/i.test(file);
  const R = isHtml ? readHtml(raw) : readText(raw);
  const body = [...R.blocks.map((b) => b.text), ...(R.alts || [])];
  // Facts exemption, minus the bucket table: a brief.md row like "| DO | remove the video |"
  // must not exempt the very words the instruction removed. Only genuine fact lines exempt.
  const factLines = factsText.split(/\r?\n/).filter((l) => {
    const firstCell = (l.split('|')[1] || l).replace(/[*`]/g, '').trim().toUpperCase();
    return !/^(DO|COPY|FACT|CONSTRAINT|META)\b/.test(firstCell) && !BUCKET_LINE.test(l.trim());
  }).join('\n');
  const exempt = new Set(factsText ? contentWords(factLines, null) : []);
  const findings = [];
  const add = (sev, id, hits, msg, fix) => findings.push({ sev, id, count: Array.isArray(hits) ? hits.length : hits, msg, fix: fix || '', examples: (Array.isArray(hits) ? [...new Set(hits.map((h) => (typeof h === 'string' ? h : h.m)))].slice(0, 8) : []).map((e) => clip(e)) });
  const hitsIn = (re, src = body.filter((b) => wc(b) >= 2)) => src.flatMap((b) => [...b.matchAll(new RegExp(re.source, re.flags.includes('g') ? re.flags : re.flags + 'g'))].map((m) => ({ m: m[0].trim(), s: sentenceAt(b, m.index) })));
  const withMeta = [...body, R.title, R.meta].filter(Boolean);

  // FAIL: residue / slop / stock
  const residue = [...RESIDUE, ...(isHtml ? MARKDOWN : [])].flatMap((re) => hitsIn(re, withMeta));
  if (residue.length) add('FAIL', 'copy-residue', residue, 'chatbot residue, a template token, markdown, TODO or [NEED] left in the copy', 'write the real words from the brief, or leave the element out');
  const slop = [];
  for (const w of SLOP) for (const b of withMeta) for (const m of b.matchAll(wordRe(w))) {
    const after = b.slice(m.index + m[0].length, m.index + m[0].length + 40), before = b.slice(Math.max(0, m.index - 40), m.index);
    if (literal(w, after, before)) continue;
    slop.push({ m: m[0].toLowerCase(), s: sentenceAt(b, m.index) });
  }
  if (slop.length) add('FAIL', 'copy-slop-word', slop, `slop words (${[...new Set(slop.map((s) => s.m))].slice(0, 6).join(', ')})`, 'replace each with the fact it stands in for: the step count, the figure, the material, the place');
  const stock = STOCK.flatMap((re) => hitsIn(re, withMeta));
  if (stock.length) add('FAIL', 'copy-stock-phrase', stock, 'stock phrases that fit any business', 'say what this business does, for whom, with one fact from the brief');

  // FAIL: process talk
  const procStrong = PROCESS_STRONG.flatMap((re) => hitsIn(re));
  if (procStrong.length) add('FAIL', 'copy-process-talk', procStrong, 'the page talks about itself or how it was built (preloaded / standalone demo / as shown below…)', 'name the visitor outcome or the thing itself; never narrate the build (leak-firewall.md)');
  const headingTexts = R.headings.map((h) => h.text);
  const procSoftHead = PROCESS_SOFT.flatMap((re) => [...headingTexts, ...R.actions].flatMap((b) => [...b.matchAll(new RegExp(re.source, 'gi'))].map((m) => ({ m: m[0] }))));
  const procSoftBody = PROCESS_SOFT.flatMap((re) => hitsIn(re, body.filter((b) => wc(b) >= 4 && !headingTexts.includes(b))));
  if (procSoftHead.length) add('FAIL', 'copy-process-talk', procSoftHead, 'a heading or button talks about the page itself', 'headings name things or outcomes, not sections of the page');
  if (procSoftBody.length) add('WARN', 'copy-process-talk', procSoftBody, 'body copy talks about the page itself', 'make the point directly; delete "in this section / below you\'ll find" framing');

  // FAIL/WARN: instruction leaks
  if (instructionsPath) {
    const clauses = doClauses(instructions, exempt);
    if (!instructions.trim() || !clauses.length) add('WARN', 'copy-instructions-empty', 1, '--instructions was given but no directive clauses were found in it', 'save the user\'s instruction VERBATIM and complete; an empty or summarized file silently disables leak detection');
    const removed = removedObjectWords(clauses, exempt);
    const removedSyn = removedSynonyms(removed);
    // title/meta are visible copy too (search results, tabs): a leak there is a leak
    const visible = [
      ...headingTexts.map((text) => ({ text, kind: 'heading' })),
      ...R.actions.map((text) => ({ text, kind: 'action' })),
      ...[R.title, R.meta].filter(Boolean).map((text) => ({ text, kind: 'meta' })),
      ...body.filter((b) => wc(b) <= 12).map((text) => ({ text, kind: 'body' })),
    ];
    const leakHits = [], negHits = [], removedOnly = [], synHits = [];
    for (const { text: v, kind } of visible) {
      const vw = contentWords(v, exempt);
      if (!vw.length) continue;
      for (const c of clauses) {
        const run = longestCommonRun(vw, c.words);
        const overlap = vw.filter((w) => c.words.includes(w)).length / vw.length;
        if (run >= 3 || (vw.length >= 2 && overlap >= 0.6)) {
          leakHits.push({ m: v, s: `overlaps instruction: "${clip(c.text, 80)}"` }); break;
        }
      }
      const hitsRemoved = vw.filter((w) => removed.has(w));
      if (hitsRemoved.length && removed.size) {
        if (/\b(not|no|never|instead|rather than|without|isn't|isnt|ditch|goodbye|farewell|forget|drop|retire|no more)\b/i.test(v)) negHits.push({ m: v, s: `names removed object "${hitsRemoved.join(', ')}" in a contrast` });
        else if (kind !== 'body' || wc(v) <= 8) removedOnly.push({ m: v, s: `names removed object "${hitsRemoved.join(', ')}"` });
      }
      const synFound = vw.filter((w) => removedSyn.has(w));
      if (synFound.length && /\b(than|better|instead|not|no|never|rather|old|former|previously)\b/i.test(v)) synHits.push({ m: v, s: `near-synonym of a removed object: "${synFound.join(', ')}"` });
    }
    if (leakHits.length) add('FAIL', 'copy-leak', leakHits, 'visible copy overlaps an instruction to the agent (instruction-to-UI leakage)', 'rewrite from facts: instructions change the build, never the wording (leak-firewall.md). Quote exact copy in the instruction to exempt it');
    if (negHits.length) add('FAIL', 'copy-leak-negated', negHits, 'copy contrasts against something the instruction removed — the visitor never had it', 'state the positive outcome alone; a contrast whose other half was removed is a leak');
    if (removedOnly.length) add('WARN', 'copy-leak-removed-object', removedOnly, 'a heading or button names something the instruction removed', 'check it is a real product fact, not leftover build material; facts-file words are exempt');
    if (synHits.length) add('WARN', 'copy-leak-synonym', synHits, 'copy contrasts against a near-synonym of something the instruction removed (possible paraphrased leak)', 'run the promotion test: would a visitor who never saw the prompt understand this contrast? If not, rewrite from facts');
  }

  // Headlines
  const h1s = R.headings.filter((h) => h.level === 1);
  const hero = h1s[0] || R.headings[0];
  if (isHtml && !h1s.length) add('WARN', 'copy-no-h1', 1, 'no <h1> on the page', 'one h1 naming what this is (copy.md rule 2)');
  if (hero) {
    const n = wc(hero.text.replace(/[.!?]+$/, ''));
    const cjkChars = (hero.text.match(/[㐀-鿿぀-ヿ가-힯]/g) || []).length;
    if (cjkChars >= 4) {
      // CJK headlines have no spaces to count: budget by character (Apple zh headlines run short)
      const chars = hero.text.replace(/[\s\p{P}]/gu, '').length;
      if (chars > 16) add('WARN', 'copy-headline-cjk-long', [{ m: hero.text }], `CJK hero headline is ${chars} characters (budget 16)`, 'one idea per line; move the detail to the line under it');
    } else if (n > 8) add('FAIL', 'copy-headline-long', [{ m: hero.text }], `hero headline is ${n} words (budget 8)`, 'one idea: cut to the benefit or the category + buyer; put the rest in the sub-line');
    else if (n === 0) add('WARN', 'copy-headline-empty', 1, 'empty hero headline', 'name the thing');
  }
  // Rule 2, counted: with --facts, the hero + its first body line must share a content word
  // with the fact sheet (the category noun or buyer word). A fragment hero over a content-free
  // subhead is the exact failure this catches; without --facts it stays a human check.
  if (factsText && exempt.size >= 3 && hero) {
    const h1Idx = R.blocks.findIndex((b) => b.heading === 1);
    const subBlock = (h1Idx >= 0 ? R.blocks.slice(h1Idx + 1) : R.blocks).find((b) => !b.heading && wc(b.text) >= 3);
    const firstScreen = hero.text + ' ' + (subBlock ? subBlock.text : '');
    const shared = contentWords(firstScreen, null).filter((w) => exempt.has(w));
    if (!shared.length) add('WARN', 'copy-category-missing', [{ m: clip(firstScreen, 80) }], 'the first screen shares no category/buyer word with the fact sheet', 'name the category and who it is for in the headline or its first five words of sub-line (copy.md rule 2)');
  }
  const BARE_HEADINGS = new Set(['get started', 'learn more', 'click here', 'discover more', 'explore more', 'welcome', 'welcome to', 'home', 'introduction', 'start now']);
  const bare = headingTexts.filter((h) => BARE_HEADINGS.has(h.toLowerCase().replace(/[.!?]+$/, '').trim()));
  if (bare.length) add('FAIL', 'copy-bare-command', bare.map((m) => ({ m })), 'a bare command/greeting used as a heading', 'name the thing or the outcome: verb + object, or a plain claim with its noun');
  const hasFaq = /faq|frequently asked/i.test(R.all);
  const questions = headingTexts.filter((h) => h.trim().endsWith('?'));
  if (questions.length) add(hasFaq ? 'WARN' : 'FAIL', 'copy-question-heading', questions.map((m) => ({ m })), 'a question used as a heading', 'headings name things; questions belong in the FAQ');
  const longH = headingTexts.filter((h) => h !== (hero && hero.text) && wc(h) > 10);
  if (longH.length) add('WARN', 'copy-heading-long', longH.map((m) => ({ m })), 'a section heading over 10 words', 'name the section in ≤8 words; move the claim under it');

  // Buttons / actions
  const BANNED_BTN = new Set(['learn more', 'read more', 'click here', 'discover', 'explore more', 'more']);
  const VERB_OK = new Set('book buy order pre-order reserve try start get download compare see watch read find join subscribe sign create add send request contact configure print open play view check build make choose select apply email call shop register login sign-in start-free water snooze feed plant'.split(' '));
  const bannedBtn = [], weakBtn = [];
  const WEAK_EXACT = new Set(['get started', 'start now', 'try now', 'click', 'go', 'ok', 'yes']);
  for (const a of R.actions) {
    const norm = a.toLowerCase().replace(/[.!?]+$/, '').trim();
    if (BANNED_BTN.has(norm)) { bannedBtn.push({ m: a }); continue; }
    if (WEAK_EXACT.has(norm)) { weakBtn.push({ m: a }); continue; }
    const first = (norm.split(/\s+/)[0] || '').replace(/[^a-z-]/g, '');
    const firstBase = first.replace(/(s|es|ing|ed)$/, '');
    if (!VERB_OK.has(first) && !VERB_OK.has(firstBase) && !norm.startsWith('sign ') && !norm.startsWith('pre-order')) weakBtn.push({ m: a });
  }
  if (bannedBtn.length) add('FAIL', 'copy-button-banned', bannedBtn, 'banned button label (Learn more / Click here / Discover…)', 'verb + what the visitor gets: "See the rooms", "Print a worksheet"');
  if (weakBtn.length) add('WARN', 'copy-button-weak', weakBtn.slice(0, 6), 'button/action does not clearly start with a verb (Submit / OK / Go…)', 'verb + object, same wording everywhere the action appears');

  // Device budgets
  const budget = (id, hits, max, msg, fix, failAt = max * 2 + 1) => {
    if (!hits.length) return;
    if (hits.length >= failAt) add('FAIL', id, hits, `${msg}: ${hits.length}, budget ${max} (a tic, not a device)`, fix);
    else if (hits.length > max) add('WARN', id, hits, `${msg}: ${hits.length}, budget ${max}`, fix);
    else add('INFO', id, hits, `${msg}: ${hits.length} of ${max}`, '');
  };
  const NUMW = '(one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|\\d+)';
  budget('copy-two-fragment', headingTexts.filter((h) => /^[^.?!]{2,48}[.!] [^.?!]{2,55}[.!]?$/.test(unabbr(h)) && wc(h) <= 14).map((m) => ({ m })), 1, 'two-fragment headings "X. Y."', 'spend it once (the hero); give other headings a name, a verb + object, or a plain claim');
  budget('copy-number-pair', headingTexts.filter((h) => new RegExp(`^${NUMW}\\b[^.]*?[,.]\\s+${NUMW}\\b`, 'i').test(unabbr(h))).map((m) => ({ m })), 1, 'number-pair headings "Four X, one Y"', 'say what the section holds; let the line under it carry the claim');
  budget('copy-contrast', hitsIn(/, not (?!only|just)[a-z]|\bisn't\b|\bnot just\b|\brather than\b|\binstead of\b|\bwithout the\b|\bnot by\b/i, body.filter((b) => !/\?\s*$/.test(b))), 2, 'contrast frames ("X, not Y", rather than, instead of…)', 'state the positive fact alone; count all substitutes together');
  budget('copy-negation', hitsIn(/\bNo [^.,\n]{1,30}(, no |\. No )[^.\n]{0,40}/), 1, 'negation runs "No X, no Y"', 'keep one, only if each item is a refusal a buyer can check');
  const virtue = [];
  for (const b of body.filter((x) => wc(x) >= 5)) for (const w of VIRTUE) for (const m of b.matchAll(wordRe(w))) {
    const after = b.slice(m.index + m[0].length, m.index + m[0].length + 30), before = b.slice(Math.max(0, m.index - 50), m.index);
    if (virtueLiteral(m[0].toLowerCase(), after, before)) continue;
    virtue.push({ m: m[0].toLowerCase(), s: sentenceAt(b, m.index) });
  }
  budget('copy-virtue', virtue, 2, 'virtue words about ourselves (honest, simply, actually, calm…)', 'show it with a fact or a limit instead of saying it');
  budget('copy-ing-rider', hitsIn(/, (ensuring|enabling|allowing|empowering|helping|letting|giving|making it|creating|delivering|fostering)\b[^\n]*/i), 1, '-ing riders (", ensuring…")', 'end the sentence at its claim', 99);
  budget('copy-puffery', PUFF.flatMap((re) => hitsIn(re)), 0, 'puffery ("serves as", "pivotal", "where X meets Y")', 'plain "is" and "has"; name the street, figure, or thing', 99);
  const phrases = (re) => [...new Set(body.flatMap((b) => [...b.matchAll(new RegExp(re.source, 'gi'))].map((m) => m[0].toLowerCase())))];
  budget('copy-since', phrases(/\bsince (19|20)\d\d\b/).map((m) => ({ m })), 1, '"since [year]" repeated', 'say it once, where it matters', 99);
  budget('copy-response-time', phrases(/\b(within|in under) (one|two|three|24|48|\d+) (working |business )?(days?|hours?)\b/).map((m) => ({ m })), 1, 'response-time promises repeated', 'one wording, only if the brief gives it', 99);

  // Proof figures
  const proofy = hitsIn(/\b\d+(\.\d+)?\s?x (faster|more|better|cheaper|quicker)\b|\b\d[\d,.]*\s?(k|m)?\+ (teams|customers|users|companies|businesses|clients|people|members|creators|developers|happy|teachers|students|readers|writers|designers|founders|teams)\b|\b\d+(\.\d+)?% (of )?[a-z]+/i);
  // a figure inside a heading is a claim whatever noun follows it: 98% of teachers, 3x faster
  for (const h of headingTexts) for (const m of h.matchAll(/\b\d[\d,.]*\s?(?:%|x\b|\+)/gi)) proofy.push({ m: m[0].trim(), s: h });
  const unsourced = proofy.filter((h) => {
    if (!factsText) return true;
    const nums = (h.m.match(/\d[\d,.+]*/g) || []);
    return !nums.some((n) => factsText.toLowerCase().includes(n.toLowerCase()));
  });
  if (unsourced.length) add('WARN', 'copy-proof-figure', unsourced, `${unsourced.length} proof figure(s) without a source in --facts ("3× faster", "10,000+ teams")`, 'keep only figures the brief gives, with unit, in a sentence; pass --facts to source them');
  if (proofy.length && unsourced.length < proofy.length) add('INFO', 'copy-proof-figure', proofy.filter((h) => !unsourced.includes(h)), 'proof figure(s) sourced in --facts', '');

  // Punctuation, strips, labels
  const prose = body.filter((b) => wc(b) >= 5).join(' ');
  const emd = (prose.match(/—/g) || []).length;
  if (emd > 2) add('WARN', 'copy-em-dash', emd, `${emd} em dashes in the body (budget 2)`, 'comma, colon, brackets, or a full stop where each is natural');
  const bang = body.filter((b) => b.includes('!') && /[a-z]/i.test(b));
  if (bang.length) add('WARN', 'copy-exclaim', bang.map((m) => ({ m })), `${bang.length} line(s) with an exclamation mark`, 'end on a full stop');
  const PRICE = /^([$€£]\s?)?(\d{1,6}|\d{1,3}([.,' ]\d{3})+)([.,]\d{1,2})?\s?(€|£|\$|eur|kr|chf|zł|,-)?$/i;
  const TIME = /^\d{1,2}[:.]\d\d\s?(am|pm|a\.m\.|p\.m\.)?(\s?[–-]\s?\d{1,2}[:.]\d\d\s?(am|pm)?)?$/i;
  const STAT = /^[~<>≈+−-]?\s?[$€£]?\d[\d,.]*\s?(%|\+|k|kg|m|ms|min|x|×|★|\/5|\/10| ?of \d+| ?days?| ?hrs?| ?hours?| ?years?| ?weeks?)?$|^\d+(\.\d)?\s?\/\s?5$/i;
  let run = 0; const strips = [];
  for (const { text: l } of R.lines) {
    if (/^0\d\.?$/.test(l)) continue;
    if (PRICE.test(l) && /[.,]\d{2}\b|[$€£]|eur|kr|chf/i.test(l)) continue;
    if (TIME.test(l) || STAT.test(l)) run++;
    else if (wc(l) > 9) { if (run >= 3) strips.push(run + ' bare figures in a row'); run = 0; }
  }
  if (run >= 3) strips.push(run + ' bare figures in a row');
  if (strips.length) add('WARN', 'copy-stat-strip', strips, 'a strip of bare figures', 'put each number in the sentence it proves');
  if (R.eyebrows >= 4) add('WARN', 'copy-eyebrows', R.eyebrows, `${R.eyebrows} eyebrow/kicker labels`, 'one or two a page; a heading that names the thing needs none');
  const numbered = R.lines.filter((l) => /^0\d\.?$/.test(l.text)).length;
  if (numbered >= 6) add('WARN', 'copy-numbered', numbered, `${numbered} step numbers`, 'number only steps that happen in order');
  const footLines = R.lines.filter((l) => l.footer).map((l) => l.text);
  const cy = [...(R.all + ' ' + R.title).matchAll(/©\s*(?:[^\d\n]{0,30}?)((?:19|20)\d\d)(?:\s*[–-]\s*((?:19|20)\d\d))?/g)].map((m) => +(m[2] || m[1]));
  if (cy.length && Math.max(...cy) < YEAR) add('WARN', 'copy-stale-year', cy.map(String), `the copyright line says ${Math.max(...cy)}`, `write the current year (${YEAR})`);
  if (footLines.length > 14) add('INFO', 'copy-footer-long', footLines.length, 'a long footer (facts only: brand, year, Privacy, Terms, credits)', '');

  // Waivers: [{id, match, reason}] - suppress findings whose id matches and an example contains match (case-insensitive)
  const waived = [];
  const kept = [];
  for (const f of findings) {
    const w = waivers.find((x) => x.id === f.id && String(x.reason || '').trim() && (!x.match || f.examples.some((e) => e.toLowerCase().includes(String(x.match).toLowerCase()))));
    if (w) waived.push({ ...f, waived_reason: w.reason || '' });
    else kept.push(f);
  }
  const order = { FAIL: 0, WARN: 1, INFO: 2 };
  kept.sort((a, b) => order[a.sev] - order[b.sev]);
  return { file, words: wc(R.all), headings: headingTexts, findings: kept, waived };
}

const results = [];
for (const f0 of files) {
  let f = f0;
  try { if (fs.statSync(f).isDirectory()) f = path.join(f, 'index.html'); } catch { /* read below dies clearly */ }
  try { results.push(lintOne(f)); } catch (e) { die(`cannot read ${f}: ${e.message}`); }
}
const failed = results.some((r) => r.findings.some((x) => x.sev === 'FAIL'));
if (asJson) {
  console.log(JSON.stringify({ files: results, instructions_used: Boolean(instructionsPath), facts_used: Boolean(factsPath) }, null, 1));
} else {
  for (const r of results) {
    const n = (s) => r.findings.filter((x) => x.sev === s).length;
    console.log(`\n== ${r.file}  (${r.words} words)  ${n('FAIL')} FAIL, ${n('WARN')} WARN${r.waived.length ? `, ${r.waived.length} waived` : ''}`);
    for (const f of r.findings) {
      console.log(`  ${f.sev.padEnd(4)} ${f.id.padEnd(26)} ${f.msg}`);
      for (const e of f.examples) console.log(`       - ${e}`);
      if (f.fix && f.sev !== 'INFO') console.log(`       fix: ${f.fix}`);
    }
    for (const f of r.waived) console.log(`  WAIVED ${f.id.padEnd(26)} ${f.msg} — ${f.waived_reason}`);
  }
  if (!failed) console.log('\nGATE: PASS (no FAIL)');
  else console.log('\nGATE: FAIL');
}
process.exit(failed ? 1 : 0);
