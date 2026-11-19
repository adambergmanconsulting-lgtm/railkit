#!/usr/bin/env node
'use strict';

/**
 * Copy the framework into a host tree per docs/00-QUICK-START.md.
 * Usage: node scripts/install/copy-kit-to-host.js --target <hostDir>
 */

const fs = require('fs');
const path = require('path');
const { exitHost } = require('./exit-host');
const { measureArchitecture } = require('../../packs/js/architecture/check-architecture');
const { createInstaller } = require('./host-install');
const {
  DEFAULT_UPSTREAM,
  RATCHET_DEFAULT,
  parseArgs,
  printHelp,
} = require('./install-args');

const kitRoot = path.resolve(__dirname, '../..');
const KIT_ROOTS = ['packs', 'scripts', 'agents', 'adapters'];
const UMBRELLA_AFTER_EXIT = 'check:quality';
const installState = { force: false, host: null, kept: [] };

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
  fs.rmSync(path.join(host, rel), { recursive: true, force: true });
}

function walkFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    if (fs.statSync(p).isDirectory()) walkFiles(p, acc);
    else acc.push(p);
  }
  return acc;
}

function main() {
  const args = parseArgs(process.argv);
  if (args.help || !args.target) {
    printHelp();
    process.exit(args.help ? 0 : 1);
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
    rewriteHostNativeNames,
    writeWorkingAgreementsNote,
    dropAbsentHostingLink,
    writeRepoProfile,
  } = createInstaller({
    kitRoot,
    GITHUB: args.upstreamUrl || DEFAULT_UPSTREAM,
    KIT_ROOTS,
    RATCHET_DEFAULT,
    installState,
    measureArchitecture,
    copyFile,
    rm,
    walkFiles,
  });

  const host = path.resolve(process.cwd(), args.target);
  installState.force = Boolean(args.force);
  installState.host = host;
  installState.kept = [];
  if (args.exit) {
    if (!fs.existsSync(host)) {
      console.error(`normalize: target does not exist: ${host}`);
      process.exit(1);
    }
    exitHost(host, {
      walkFiles,
      rm,
      patchOwnership,
      patchDocumentationBudgets,
      umbrellaName: UMBRELLA_AFTER_EXIT,
    });
    console.log(`normalize OK -> ${host}`);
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
  copyDir(path.join(kitRoot, 'packs', 'js'), scriptsDest, {
    skip: ['check-unused-export.test.js'],
  });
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
  copyFile(path.join(kitRoot, 'adapters', 'README.md'), path.join(host, 'adapters', 'README.md'));
  if (!fs.existsSync(path.join(host, 'README.md'))) {
    copyFile(path.join(kitRoot, 'templates', 'host-readme-stub.md'), path.join(host, 'README.md'));
  }

  const skipped = prunePacks(host, args.packs);
  rewriteTree(host, args.scriptsLayout, skipped);
  rewriteHostNativeNames(host, args.scriptsLayout);
  dropAbsentHostingLink(host, args.packs);
  writeRepoProfile(host, args.packs, args.profile);
  patchScriptsReadme(scriptsDest);
  copyPrChecks(host);
  const roots = patchArchitectureRoots(host, scriptsDest);
  baselineRatchet(host, scriptsDest, previousRatchet);
  patchOwnership(host, scriptsDest);
  if (args.trimAdopt) trimAdopt(host, scriptsDest);
  patchDocumentationBudgets(host, scriptsDest);
  writeWorkingAgreementsNote(host);

  console.log(`copy-kit-to-host OK -> ${host}`);
  console.log(`profile: ${args.profile}`);
  console.log(`packs: ${[...args.packs].join(', ')}`);
  console.log(
    `scripts layout: ${args.scriptsLayout === 'merge' ? 'scripts/<area>' : 'scripts/railkit/<area>'}`
  );
  console.log('umbrella: check:quality');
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
