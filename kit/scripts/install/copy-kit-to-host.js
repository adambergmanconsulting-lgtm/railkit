#!/usr/bin/env node
'use strict';

/**
 * Copy kit/ into a host tree per docs/00-QUICK-START.md.
 * Usage: node scripts/install/copy-kit-to-host.js --target <hostDir>
 * From monorepo: node kit/scripts/install/copy-kit-to-host.js --target examples/first-host
 *
 * Default packs: core, ui, fit.
 * Opt in: --packs hosting (infra contract), --packs seller (engagement-review; monorepo only).
 * After adopt: --trim-adopt drops the install manual from the host deciding homes.
 * Engagement end: --exit (no recopy) moves scripts into the host tree, renames the
 * umbrella, deletes the install manual and adopt playbook, and fails if the brand remains.
 */

const fs = require('fs');
const path = require('path');
const { exitHost } = require('./exit-host');
const { measureArchitecture } = require('../../packs/js/architecture/check-architecture');
const { createInstaller } = require('./host-install');

const kitRoot = path.resolve(__dirname, '../..');
const GITHUB = 'https://github.com/adambergmanconsulting-lgtm/railkit';
const DEFAULT_PACKS = ['core', 'ui', 'fit'];
const KIT_ROOTS = ['packs', 'scripts', 'agents', 'adapters'];
const UMBRELLA_AFTER_EXIT = 'check:quality';
const RATCHET_DEFAULT = { maxFilesOverWarn: 0, maxLargestFileLines: 390 };
const installState = { force: false, host: null, kept: [] };

function parseArgs(argv) {
  const out = {
    target: null,
    scriptsLayout: 'railkit',
    packs: new Set(DEFAULT_PACKS),
    trimAdopt: false,
    exit: false,
    force: false,
  };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--target') out.target = argv[++i];
    else if (argv[i] === '--scripts-merge') out.scriptsLayout = 'merge';
    else if (argv[i] === '--packs') {
      out.packs = new Set(
        String(argv[++i] || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      out.packs.add('core');
    }     else if (argv[i] === '--trim-adopt') out.trimAdopt = true;
    else if (argv[i] === '--exit') out.exit = true;
    else if (argv[i] === '--force') out.force = true;
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true;
  }
  return out;
}

function copyFile(src, dest) {
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!installState.force && installState.host && fs.existsSync(dest)) {
    installState.kept.push(path.relative(installState.host, dest).split(path.sep).join('/'));
    return false;
  }
  fs.copyFileSync(src, dest);
  return true;
}

function copyDir(src, dest, { skip = [] } = {}) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const name of fs.readdirSync(src)) {
    if (skip.includes(name)) continue;
    const from = path.join(src, name);
    const to = path.join(dest, name);
    const st = fs.statSync(from);
    if (st.isDirectory()) copyDir(from, to, { skip });
    else copyFile(from, to);
  }
}

function rm(host, rel) {
  const abs = path.join(host, rel);
  fs.rmSync(abs, { recursive: true, force: true });
}

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walkFiles(p, acc);
    else acc.push(p);
  }
  return acc;
}

const {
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
} = createInstaller({
  kitRoot,
  GITHUB,
  KIT_ROOTS,
  RATCHET_DEFAULT,
  installState,
  measureArchitecture,
  copyFile,
  rm,
  walkFiles,
});

function main() {
  const args = parseArgs(process.argv);
  if (args.help || !args.target) {
    console.log(`Usage: node copy-kit-to-host.js --target <hostDir> [--scripts-merge] [--packs core,ui,fit,hosting,seller] [--trim-adopt] [--force]
       node copy-kit-to-host.js --target <hostDir> --exit
Copies the framework into the host. Does not copy the seller project/ tree.
Default packs: core, ui, fit. Hosting and seller are opt-in.
Existing files are kept. Pass --force to overwrite them. A Next.js AGENTS.md block is kept and the code-work entry is added when that file has no code-work entry yet.
Omits docs/MAP.md and the rank-chain teaching story. Links to omitted files are dropped. Links outside the framework are rewritten to GitHub.
When architecture-ratchet.json is still the default (0 files over the warn line, largest 390), ceilings are set from the current counts. A ceiling the host already changed is not raised.
Writes docs/ops/kit-version.json with the framework commit.
When the host has src/ (or apps/ and packages/), architecture roots leave the framework default.
--trim-adopt removes docs/00-QUICK-START.md, retargets links to ADOPTION.md, and fails later checks on leftover TODO / placeholder cells.
--exit does not recopy. It moves scripts/railkit into scripts/, renames check:railkit to check:quality, deletes the install manual and adopt playbook, and fails if Railkit, check:railkit, or scripts/railkit remain.`);
    process.exit(args.help ? 0 : 1);
  }

  const host = path.resolve(process.cwd(), args.target);
  installState.force = Boolean(args.force);
  installState.host = host;
  installState.kept = [];
  if (args.exit) {
    if (!fs.existsSync(host)) {
      console.error(`exit: target does not exist: ${host}`);
      process.exit(1);
    }
    exitHost(host, {
      walkFiles,
      rm,
      patchOwnership,
      patchDocumentationBudgets,
      umbrellaName: UMBRELLA_AFTER_EXIT,
    });
    console.log(`exit OK -> ${host}`);
    console.log(`umbrella: ${UMBRELLA_AFTER_EXIT}`);
    return;
  }
  fs.mkdirSync(host, { recursive: true });

  const scriptsDest =
    args.scriptsLayout === 'merge'
      ? path.join(host, 'scripts')
      : path.join(host, 'scripts', 'railkit');
  const previousRatchet = readJsonIfExists(
    path.join(scriptsDest, 'architecture', 'architecture-ratchet.json')
  );

  copyDir(path.join(kitRoot, 'docs'), path.join(host, 'docs'));
  copyDir(path.join(kitRoot, 'agents'), path.join(host, 'agents'));
  copyDir(path.join(kitRoot, 'adapters', 'cursor', 'rules'), path.join(host, '.cursor', 'rules'));
  copyDir(path.join(kitRoot, 'adapters', 'cursor', 'skills'), path.join(host, '.cursor', 'skills'));

  copyDir(path.join(kitRoot, 'packs', 'js'), scriptsDest);
  copyFile(
    path.join(kitRoot, 'adapters', 'cursor', 'check-always-on-rules.js'),
    path.join(scriptsDest, 'editor', 'check-always-on-rules.js')
  );

  if (args.packs.has('hosting')) {
    copyDir(path.join(kitRoot, 'infra'), path.join(host, 'infra'));
  }

  installAgentsMd(host);
  copyFile(path.join(kitRoot, 'llm.txt'), path.join(host, 'llm.txt'));
  copyFile(
    path.join(kitRoot, 'templates', 'agent-session-rules.md'),
    path.join(host, '.cursorrules')
  );
  copyFile(
    path.join(kitRoot, 'adapters', 'README.md'),
    path.join(host, 'adapters', 'README.md')
  );

  if (!fs.existsSync(path.join(host, 'README.md'))) {
    copyFile(
      path.join(kitRoot, 'templates', 'host-readme-stub.md'),
      path.join(host, 'README.md')
    );
  }

  const skipped = prunePacks(host, args.packs);
  rewriteTree(host, args.scriptsLayout, skipped);
  dropAbsentHostingLink(host, args.packs);
  patchScriptsReadme(scriptsDest);
  copyPrChecks(host);
  const roots = patchArchitectureRoots(host, scriptsDest);
  baselineRatchet(host, scriptsDest, previousRatchet);
  patchOwnership(host, scriptsDest);
  if (args.trimAdopt) trimAdopt(host, scriptsDest);
  patchDocumentationBudgets(host, scriptsDest);
  writeKitVersion(host);

  console.log(`copy-kit-to-host OK -> ${host}`);
  console.log(`packs: ${[...args.packs].join(', ')}`);
  console.log(
    `scripts layout: ${args.scriptsLayout === 'merge' ? 'scripts/<area>' : 'scripts/railkit/<area>'}`
  );
  console.log(`architecture roots: ${roots}`);
  if (installState.kept.length) {
    console.log(
      `kept ${installState.kept.length} existing file(s); pass --force to overwrite`
    );
  }
  console.log(
    'Next: wire package.json check scripts; fill host tables; run ADOPTION.md. After adopt, re-run with --trim-adopt.'
  );
}

if (require.main === module) main();
