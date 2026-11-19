#!/usr/bin/env node
'use strict';

/**
 * Rebuild examples/first-host from the framework + host-only fixture.
 * Preserves src/ and host-only/test-catalog.js; force-installs product profile (scripts merge).
 */

const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '../..');
const host = path.join(root, 'examples', 'first-host');
const hostOnly = path.join(host, 'host-only');
const installScript = path.join(root, 'scripts', 'install', 'copy-kit-to-host.js');

function rmGenerated() {
  for (const rel of [
    'docs',
    'agents',
    'adapters',
    '.cursor',
    'infra',
    'llm.txt',
    'AGENTS.md',
    'README.md',
    '.cursorrules',
    'DEPLOY.md',
  ]) {
    fs.rmSync(path.join(host, rel), { recursive: true, force: true });
  }
  const scripts = path.join(host, 'scripts');
  if (fs.existsSync(scripts)) {
    for (const name of fs.readdirSync(scripts)) {
      if (name === 'test-catalog.js') continue;
      fs.rmSync(path.join(scripts, name), { recursive: true, force: true });
    }
  }
}

function dropPackTests(hostDir) {
  const hit = path.join(
    hostDir,
    'scripts',
    'unused-export',
    'check-unused-export.test.js'
  );
  fs.rmSync(hit, { force: true });
}

function writePackageJson() {
  const pkg = {
    name: 'demo-catalog',
    version: '0.1.0',
    private: true,
    description: 'Demo Catalog dogfood host (product profile, scripts merge)',
    engines: { node: '>=20' },
    scripts: {
      'check:documentation': 'node scripts/documentation/check-documentation.js',
      'check:documentation:ownership':
        'node scripts/documentation/check-documentation-ownership.js',
      'check:architecture': 'node scripts/architecture/check-architecture.js',
      'check:architecture:ratchet': 'node scripts/architecture/check-architecture-ratchet.js',
      'check:unused-export': 'node scripts/unused-export/check-unused-export.js',
      'check:editor-rules': 'node scripts/editor/check-always-on-rules.js',
      'check:quality': 'node scripts/check-umbrella.js && npm run check:editor-rules',
      'test:catalog': 'node scripts/test-catalog.js',
    },
  };
  fs.writeFileSync(path.join(host, 'package.json'), `${JSON.stringify(pkg, null, 2)}\n`);
}

function restoreHostOnly() {
  const testSrc = path.join(hostOnly, 'test-catalog.js');
  const receiptSrc = path.join(hostOnly, 'adopt-receipt.md');
  fs.mkdirSync(path.join(host, 'scripts'), { recursive: true });
  if (fs.existsSync(testSrc)) {
    fs.copyFileSync(testSrc, path.join(host, 'scripts', 'test-catalog.js'));
  }
  if (fs.existsSync(receiptSrc)) {
    fs.mkdirSync(path.join(host, 'docs', 'ops'), { recursive: true });
    fs.copyFileSync(receiptSrc, path.join(host, 'docs', 'ops', 'adopt-receipt.md'));
  }
}

function main() {
  if (!fs.existsSync(path.join(host, 'src'))) {
    console.error('dogfood: missing examples/first-host/src');
    process.exit(1);
  }
  rmGenerated();
  execFileSync(
    process.execPath,
    [
      installScript,
      '--target',
      host,
      '--profile',
      'product',
      '--scripts-merge',
      '--force',
    ],
    { cwd: root, stdio: 'inherit' }
  );
  writePackageJson();
  restoreHostOnly();
  dropPackTests(host);
  console.log('dogfood:first-host OK');
}

if (require.main === module) main();
