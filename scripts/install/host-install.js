'use strict';

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const { writeRepoProfile: writeRepoProfileFile } = require('./pack-intents');
const { prunePacks: prunePacksFn } = require('./pack-prune');
const {
  hostRelToKitRel,
  rewriteLinks: rewriteLinksFn,
} = require('./link-rewrite');

function createInstaller(ctx) {
  const {
    kitRoot,
    GITHUB,
    KIT_ROOTS,
    RATCHET_DEFAULT,
    installState,
    measureArchitecture,
    copyFile,
    rm,
    walkFiles,
  } = ctx;

function rewriteLinks(text, kitRel, skippedKitRels, scriptsLayout) {
  return rewriteLinksFn(text, kitRel, skippedKitRels, scriptsLayout, GITHUB);
}

function prunePacks(host, packs) {
  return prunePacksFn(host, packs, { rm, installState });
}

function rewriteTree(host, scriptsLayout, skippedKitRels) {
  for (const abs of walkFiles(host)) {
    if (!abs.endsWith('.md') && !abs.endsWith('.mdc') && !abs.endsWith('llm.txt')) continue;
    const hostRel = path.relative(host, abs);
    const hostPosix = hostRel.split(path.sep).join('/');
    if (installState.kept.includes(hostPosix)) continue;
    const kitRel = hostRelToKitRel(hostRel, scriptsLayout);
    if (!kitRel) continue;
    const text = fs.readFileSync(abs, 'utf8');
    const next = rewriteLinks(text, kitRel, skippedKitRels, scriptsLayout);
    let patched = next;
    if (hostPosix === 'llm.txt') {
      patched = patched.replace(/^- browse docs -> docs\/MAP\.md\r?\n/m, '');
    }
    if (hostPosix === 'AGENTS.md') {
      patched = patched.replace(
        /\*\*Do not browse\*\* docs\/MAP\.md or `docs\/wip\/` unless you have a named task\./,
        '**Do not browse** `docs/wip/` unless you have a named task. This host has no doc map.'
      );
    }
    if (patched !== text) fs.writeFileSync(abs, patched);
  }
}

function patchArchitectureRoots(host, scriptsDest) {
  const budgetsPath = path.join(scriptsDest, 'architecture', 'architecture-budgets.json');
  if (!fs.existsSync(budgetsPath)) return 'unchanged';
  const budgets = JSON.parse(fs.readFileSync(budgetsPath, 'utf8'));
  if (JSON.stringify(budgets.roots) !== JSON.stringify(KIT_ROOTS)) return 'already set';
  if (fs.existsSync(path.join(host, 'src'))) budgets.roots = ['src'];
  else if (
    fs.existsSync(path.join(host, 'apps')) &&
    fs.existsSync(path.join(host, 'packages'))
  ) {
    budgets.roots = ['apps', 'packages'];
  } else {
    return 'kit default (no src, apps, or packages)';
  }
  fs.writeFileSync(budgetsPath, `${JSON.stringify(budgets, null, 2)}\n`);
  return budgets.roots.join(', ');
}

function patchOwnership(host, scriptsDest) {
  const rel = path.join(scriptsDest, 'documentation', 'documentation-ownership.json');
  if (!fs.existsSync(rel)) return;
  const cfg = JSON.parse(fs.readFileSync(rel, 'utf8'));
  cfg.decidingHomes = (cfg.decidingHomes || []).filter((home) =>
    fs.existsSync(path.join(host, home))
  );
  fs.writeFileSync(rel, `${JSON.stringify(cfg, null, 2)}\n`);
}

function patchDocumentationBudgets(host, scriptsDest) {
  const budgetsPath = path.join(scriptsDest, 'documentation', 'documentation-budgets.json');
  if (!fs.existsSync(budgetsPath)) return;
  const budgets = JSON.parse(fs.readFileSync(budgetsPath, 'utf8'));
  for (const area of Object.values(budgets.areas || {})) {
    area.globs = (area.globs || []).filter((glob) => {
      if (glob.includes('*')) return true;
      return fs.existsSync(path.join(host, glob));
    });
  }
  fs.writeFileSync(budgetsPath, `${JSON.stringify(budgets, null, 2)}\n`);
}

function patchScriptsReadme(scriptsDest) {
  const readme = path.join(scriptsDest, 'README.md');
  if (!fs.existsSync(readme)) return;
  if (path.basename(scriptsDest) === 'railkit') return;
  const text = fs
    .readFileSync(readme, 'utf8')
    .replace(/\]\(\.\.\/\.\.\/docs\//g, '](../docs/');
  fs.writeFileSync(readme, text);
}

function copyPrChecks(host) {
  const destDir = path.join(host, '.github', 'workflows');
  if (fs.existsSync(destDir) && fs.readdirSync(destDir).length > 0) return;
  copyFile(
    path.join(kitRoot, 'templates', 'pr-checks.yml'),
    path.join(destDir, 'pr-checks.yml')
  );
}

function trimAdopt(host, scriptsDest) {
  rm(host, 'docs/00-QUICK-START.md');
  retargetQuickStart(host);
  patchOwnership(host, scriptsDest);
  forbidPlaceholders(scriptsDest);
  const receipt = path.join(host, 'docs/ops/adopt-receipt.md');
  if (!fs.existsSync(receipt)) {
    const template = path.join(kitRoot, 'templates', 'adopt-receipt.md');
    copyFile(template, receipt);
  }
}

function retargetQuickStart(host) {
  for (const abs of walkFiles(host)) {
    const rel = path.relative(host, abs).split(path.sep).join('/');
    if (!/\.(md|mdc|txt)$/.test(rel) && rel !== '.cursorrules') continue;
    const text = fs.readFileSync(abs, 'utf8');
    if (!text.includes('00-QUICK-START.md')) continue;
    let next = text.replaceAll('00-QUICK-START.md', 'ADOPTION.md');
    next = next.replaceAll('docs/ADOPTION.md ; docs/ADOPTION.md', 'docs/ADOPTION.md');
    next = next.replaceAll(
      '](docs/ADOPTION.md) ; [docs/ADOPTION.md](docs/ADOPTION.md)',
      '](docs/ADOPTION.md)'
    );
    if (next !== text) fs.writeFileSync(abs, next);
  }
}

function forbidPlaceholders(scriptsDest) {
  const rel = path.join(scriptsDest, 'documentation', 'documentation-ownership.json');
  if (!fs.existsSync(rel)) return;
  const cfg = JSON.parse(fs.readFileSync(rel, 'utf8'));
  cfg.forbidPlaceholders = true;
  fs.writeFileSync(rel, `${JSON.stringify(cfg, null, 2)}\n`);
}

function installAgentsMd(host) {
  const dest = path.join(host, 'AGENTS.md');
  const src = fs.readFileSync(path.join(kitRoot, 'AGENTS.md'), 'utf8');
  const marker = /<!-- BEGIN:nextjs-agent-rules -->[\s\S]*?<!-- END:nextjs-agent-rules -->/;
  if (!fs.existsSync(dest)) {
    fs.writeFileSync(dest, src);
    return;
  }
  const cur = fs.readFileSync(dest, 'utf8');
  const block = cur.match(marker);
  if (block && !cur.includes('# Code work entry')) {
    const base = src.replace(/\s*$/, '');
    const kept = block[0].endsWith('\n') ? block[0] : `${block[0]}\n`;
    fs.writeFileSync(dest, `${base}\n\n${kept}`);
    return;
  }
  if (!installState.force) {
    installState.kept.push('AGENTS.md');
    return;
  }
  let next = src;
  if (block && !src.includes('BEGIN:nextjs-agent-rules')) {
    next = `${src.replace(/\s*$/, '')}\n\n${block[0]}\n`;
  }
  fs.writeFileSync(dest, next);
}

function readJsonIfExists(file) {
  if (!fs.existsSync(file)) return null;
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}
function ratchetIsDefault(ratchet) {
  return (
    ratchet.maxFilesOverWarn === RATCHET_DEFAULT.maxFilesOverWarn &&
    ratchet.maxLargestFileLines === RATCHET_DEFAULT.maxLargestFileLines
  );
}

function baselineRatchet(host, scriptsDest, previous) {
  const ratchetPath = path.join(scriptsDest, 'architecture', 'architecture-ratchet.json');
  const budgetsPath = path.join(scriptsDest, 'architecture', 'architecture-budgets.json');
  if (!fs.existsSync(ratchetPath) || !fs.existsSync(budgetsPath)) return;
  const ratchet = JSON.parse(fs.readFileSync(ratchetPath, 'utf8'));
  if (previous && !ratchetIsDefault(previous)) {
    ratchet.maxFilesOverWarn = previous.maxFilesOverWarn;
    ratchet.maxLargestFileLines = previous.maxLargestFileLines;
    if (previous.policy) ratchet.policy = previous.policy;
    fs.writeFileSync(ratchetPath, `${JSON.stringify(ratchet, null, 2)}\n`);
    return;
  }
  if (!ratchetIsDefault(ratchet)) return;
  const budgets = JSON.parse(fs.readFileSync(budgetsPath, 'utf8'));
  const measured = measureArchitecture(host, budgets);
  if (measured.fileCount === 0) return;
  ratchet.maxFilesOverWarn = measured.filesOverWarn;
  ratchet.maxLargestFileLines = measured.largestFileLines;
  ratchet.policy =
    'Ceilings only tighten. Extract and fix; do not raise to unblock CI. Baseline is the count at install.';
  fs.writeFileSync(ratchetPath, `${JSON.stringify(ratchet, null, 2)}\n`);
}

function writeKitVersion(host) {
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
  const dest = path.join(host, 'docs', 'ops', 'kit-version.json');
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  const stamp = { commit, installedAt: new Date().toISOString().slice(0, 10) };
  fs.writeFileSync(dest, `${JSON.stringify(stamp, null, 2)}\n`);
}

function dropAbsentHostingLink(host, packs) {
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


function writeRepoProfile(host, packs, profile) {
  writeRepoProfileFile(host, packs, profile, {
    kitRoot,
    installState,
    force: installState.force,
  });
}

  return {
    prunePacks,
    rewriteTree,
    patchArchitectureRoots,
    patchOwnership,
    patchDocumentationBudgets,
    patchScriptsReadme,
    copyPrChecks,
    trimAdopt,
    installAgentsMd,
    readJsonIfExists,
    baselineRatchet,
    writeKitVersion,
    dropAbsentHostingLink,
    writeRepoProfile,
  };
}

module.exports = { createInstaller };
