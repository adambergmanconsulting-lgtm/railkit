'use strict';

const fs = require('fs');
const path = require('path');

/**
 * Drop ui/fit intent lines and CANONICAL rows when those packs were not installed.
 */
function stripPackIntents(host, packs, kept = []) {
  const lineDrop = [];
  if (!packs.has('ui')) {
    lineDrop.push(
      /ui-review|ui-principles|ui-naming|in-page-layout|living-design|mutation-chrome|Mutation chrome|CRUD visibility|UI review|UI \/ design|UI chrome|UX ranks|Locked chrome|In-page regions|Action visibility|create honesty|illegal chrome/i
    );
  }
  if (!packs.has('fit')) {
    lineDrop.push(
      /fit-review|customer-targets|customer-fit|fit \/ who|Feature \/ claim fit|Who we serve|who we serve/i
    );
  }
  if (!lineDrop.length) return;

  const files = [
    'llm.txt',
    '.cursorrules',
    'README.md',
    'docs/CANONICAL-SOURCES.md',
    'agents/README.md',
    'docs/DOCUMENTATION-PRINCIPLES.md',
    'docs/MAP.md',
  ];
  for (const rel of files) {
    const abs = path.join(host, rel);
    if (!fs.existsSync(abs)) continue;
    if (kept.includes(rel.split(path.sep).join('/'))) continue;
    const original = fs.readFileSync(abs, 'utf8');
    let text = original.replace(/Shared Prefer\/Avoid for review skills \(([^)]+)\)/, (_, list) => {
      const parts = list
        .split(',')
        .map((s) => s.trim())
        .filter((s) => {
          if (!packs.has('ui') && /ui-review/.test(s)) return false;
          if (!packs.has('fit') && /fit-review/.test(s)) return false;
          return true;
        });
      return `Shared Prefer/Avoid for review skills (${parts.join(', ')})`;
    });
    const next = text
      .split(/\r?\n/)
      .filter((line) => !lineDrop.some((re) => re.test(line)))
      .join('\n');
    if (next !== original) fs.writeFileSync(abs, next.endsWith('\n') ? next : `${next}\n`);
  }
}

function writeRepoProfile(host, packs, profile, deps) {
  const { kitRoot, installState, force } = deps;
  const dest = path.join(host, 'docs', 'ops', 'repo-profile.md');
  const destPosix = 'docs/ops/repo-profile.md';
  if (!force && fs.existsSync(dest)) {
    installState.kept.push(destPosix);
    return;
  }
  const templatePath = path.join(kitRoot, 'templates', 'repo-profile.md');
  if (!fs.existsSync(templatePath)) return;
  const text = fs
    .readFileSync(templatePath, 'utf8')
    .replaceAll('{{PROFILE_PACKS}}', `${profile}: ${[...packs].join(', ')}`)
    .replaceAll('{{HAS_UI}}', packs.has('ui') ? 'yes' : 'no')
    .replaceAll('{{HAS_FIT}}', packs.has('fit') ? 'yes' : 'no');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, text);
}

module.exports = { stripPackIntents, writeRepoProfile };
