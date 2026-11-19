'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

function rewriteHostNativeNames(host, scriptsLayout, { walkFiles, installState }) {
  for (const abs of walkFiles(host)) {
    if (!/\.(md|mdc|txt|yml|yaml|json)$/i.test(abs) && !abs.endsWith('.cursorrules')) {
      continue;
    }
    const rel = path.relative(host, abs).split(path.sep).join('/');
    if (installState.kept.includes(rel)) continue;
    if (rel === 'docs/ops/working-agreements-note.md') continue;
    let text;
    try {
      text = fs.readFileSync(abs, 'utf8');
    } catch {
      continue;
    }
    if (text.includes('\0')) continue;
    let next = text
      .replaceAll('check:railkit', 'check:quality')
      .replaceAll('docs/ops/kit-version.json', 'docs/ops/working-agreements-note.md');
    if (scriptsLayout === 'merge') {
      next = next.replaceAll('scripts/railkit/', 'scripts/').replaceAll('scripts/railkit', 'scripts');
    }
    if (next !== text) fs.writeFileSync(abs, next);
  }
  fs.rmSync(path.join(host, 'docs', 'ops', 'kit-version.json'), { force: true });
}

function writeWorkingAgreementsNote(host, { kitRoot, GITHUB, installState }) {
  let commit = 'unknown';
  try {
    commit = execFileSync('git', ['rev-parse', 'HEAD'], {
      cwd: kitRoot,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch {
    commit = 'unknown';
  }
  const date = new Date().toISOString().slice(0, 10);
  const destDir = path.join(host, 'docs', 'ops');
  fs.mkdirSync(destDir, { recursive: true });
  const templatePath = path.join(kitRoot, 'templates', 'working-agreements-note.md');
  let note;
  if (fs.existsSync(templatePath)) {
    note = fs
      .readFileSync(templatePath, 'utf8')
      .replaceAll('{{SOURCE}}', GITHUB)
      .replaceAll('{{COMMIT}}', commit)
      .replaceAll('{{DATE}}', date);
  } else {
    note = `# Working agreements\n\nAdded from ${GITHUB} (commit \`${commit}\`) on ${date}.\n\nUse \`npm run check:quality\`.\n`;
  }
  const notePath = path.join(destDir, 'working-agreements-note.md');
  if (!installState.force && fs.existsSync(notePath)) {
    installState.kept.push('docs/ops/working-agreements-note.md');
  } else {
    fs.writeFileSync(notePath, note.endsWith('\n') ? note : `${note}\n`);
  }
  const metaPath = path.join(destDir, 'working-agreements.json');
  if (!installState.force && fs.existsSync(metaPath)) {
    installState.kept.push('docs/ops/working-agreements.json');
  } else {
    fs.writeFileSync(
      metaPath,
      `${JSON.stringify({ commit, installedAt: date, source: GITHUB }, null, 2)}\n`
    );
  }
  fs.rmSync(path.join(destDir, 'kit-version.json'), { force: true });
}

function dropAbsentHostingLink(host, packs, { installState }) {
  if (packs.has('hosting')) return;
  const canonical = path.join(host, 'docs', 'CANONICAL-SOURCES.md');
  if (!fs.existsSync(canonical)) return;
  if (installState.kept.includes('docs/CANONICAL-SOURCES.md')) return;
  const text = fs.readFileSync(canonical, 'utf8');
  const next = text
    .replace(
      /\[integrations-as-code\.md\]\(([^)]+)\) \+ \[`infra\/contracts\/`\]\([^)]+\)/g,
      '[integrations-as-code.md]($1)'
    )
    .replace(
      /\[integrations-as-code\.md\]\(([^)]+)\) \+ `infra\/contracts\/`/g,
      '[integrations-as-code.md]($1)'
    );
  if (next !== text) fs.writeFileSync(canonical, next);
}

module.exports = {
  rewriteHostNativeNames,
  writeWorkingAgreementsNote,
  dropAbsentHostingLink,
};
