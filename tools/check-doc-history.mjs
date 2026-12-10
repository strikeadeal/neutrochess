import { execFileSync } from 'node:child_process';
import { readFileSync, lstatSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const baseline = '90dd430bbfa1a4a8a663d08b97a70fd65cddd98c'; // Main at the split, after PR #47.
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 });
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const errors = [];

function paragraphs(doc) {
  // A blank Markdown line separates blocks. Keep all other whitespace and punctuation exact.
  return doc.split(/\r?\n[ \t]*\r?\n(?:[ \t]*\r?\n)*/).map((block) => block.replace(/\r?\n$/, '')).filter(Boolean);
}

const current = read('../DECISIONS.md');
const history = read('../DECISIONS-HISTORY.md');
const oldDecisions = git('show', `${baseline}:DECISIONS.md`);
let preserved = 0;
for (const [file, before, now, archive] of [
  ['DECISIONS.md', oldDecisions, current, history],
  ['VERIFICATION.md', git('show', `${baseline}:VERIFICATION.md`), read('../VERIFICATION.md'), read('../VERIFICATION-HISTORY.md')],
]) {
  const copies = new Map();
  for (const block of [...paragraphs(now), ...paragraphs(archive)]) {
    copies.set(block, (copies.get(block) ?? 0) + 1);
  }
  for (const block of paragraphs(before)) {
    const available = copies.get(block) ?? 0;
    if (!available) {
      errors.push(`${file}: missing original paragraph beginning ${JSON.stringify(block.slice(0, 115))}`);
    } else {
      copies.set(block, available - 1);
      preserved++;
    }
  }
}

// GitHub's heading fragments for these numbered, plain-text headings in the original log.
const slug = (heading) => heading.toLowerCase().replace(/[^\p{L}\p{N} _-]/gu, '').replaceAll(' ', '-');
const numberedHeadings = (doc) => Array.from(doc.matchAll(/^## (\d+)\. (.+)$/gm), ([, number, title]) => [Number(number), slug(`${number}. ${title}`)]);
const oldSections = new Map(numberedHeadings(oldDecisions));
const archiveAnchors = new Map(numberedHeadings(history));
const currentAnchors = new Set(Array.from(current.matchAll(/^<a id="([\w-]+)"><\/a>$/gm), ([, anchor]) => anchor));
const index = new Set();
for (const [, number, targets, archive] of current.matchAll(/^\| §(\d+) \| [^|]+ \| ([^|]+) \| ([^|]+) \|$/gm)) {
  const section = Number(number);
  const original = oldSections.get(section);
  const destination = /^\s*\[[^\]]+\]\(DECISIONS-HISTORY\.md#([\w-]+)\)\s*$/.exec(archive)?.[1];
  const links = Array.from(targets.matchAll(/\]\(#([\w-]+)\)/g), ([, anchor]) => anchor);
  if (index.has(section) || !original || destination !== original || archiveAnchors.get(section) !== destination
      || !links.length || links.some((anchor) => !currentAnchors.has(anchor))) {
    errors.push(`DECISIONS.md: invalid index row for §${section}`);
  } else {
    index.add(section);
  }
}
for (const section of oldSections.keys()) {
  if (!index.has(section)) errors.push(`DECISIONS.md: no valid index row for §${section}`);
}

// Include Git-tracked text and new non-ignored files for local runs. References can be single
// (§24), dotted (§11.2), ranges (§18–20), or the grouped form (§§10–11, 15–17 and 21).
const single = /(?<!§)§[ \t]*\d+(?:\.\d+)?(?:[ \t]*[-–—][ \t]*\d+(?:\.\d+)?)?/g;
const grouped = /§§[ \t]*\d+(?:\.\d+)?(?:[ \t]*[-–—][ \t]*\d+(?:\.\d+)?)?(?:(?:[ \t]*,[ \t]*(?:and[ \t]+)?|[ \t]+and[ \t]+)\d+(?:\.\d+)?(?:[ \t]*[-–—][ \t]*\d+(?:\.\d+)?)?)*/g;
const range = /(\d+)(?:\.\d+)?(?:[ \t]*[-–—][ \t]*(\d+)(?:\.\d+)?)?/g;
const files = new Set(git('ls-files', '-z', '--cached', '--others', '--exclude-standard').split('\0').filter(Boolean));
let references = 0;
for (const file of files) {
  const path = root + file;
  if (!lstatSync(path, { throwIfNoEntry: false })?.isFile()) continue;
  const data = readFileSync(path);
  if (data.includes(0) || !data.includes('§')) continue;
  const lines = data.toString('utf8').split('\n');
  for (const [lineNumber, line] of lines.entries()) {
    for (const [reference] of [...line.matchAll(single), ...line.matchAll(grouped)]) {
      for (const [, first, last = first] of reference.matchAll(range)) {
        const start = Number(first);
        const end = Number(last);
        if (!index.has(start) || !index.has(end) || start > end) {
          errors.push(`${file}:${lineNumber + 1}: unresolved reference ${reference}`);
          continue;
        }
        for (let section = start; section <= end; section++) {
          if (index.has(section)) references++;
          else errors.push(`${file}:${lineNumber + 1}: no entry for §${section} in ${reference}`);
        }
      }
    }
  }
}

if (errors.length) {
  console.error(errors.join('\n'));
  process.exitCode = 1;
} else {
  console.log(`${preserved} original paragraphs preserved. ${references} section references resolve through ${index.size} index entries.`);
}
