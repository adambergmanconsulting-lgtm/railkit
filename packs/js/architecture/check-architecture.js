#!/usr/bin/env node
'use strict';

const fs = require('fs');
const path = require('path');
const { findRepoRoot } = require('../lib/repo-root');

function globToRegExp(glob) {
  const norm = String(glob).split('\\').join('/');
  let re = '^';
  for (let i = 0; i < norm.length; i++) {
    const ch = norm[i];
    if (ch === '*' && norm[i + 1] === '*') {
      re += '.*';
      i += 1;
      if (norm[i + 1] === '/') i += 1;
      continue;
    }
    if (ch === '*') {
      re += '[^/]*';
      continue;
    }
    re += ch.replace(/[.+?^${}()|[\]\\]/g, '\\$&');
  }
  re += '$';
  return new RegExp(re);
}

function ignored(rel, patterns) {
  const norm = String(rel).split('\\').join('/');
  return (patterns || []).some((raw) => {
    const glob = String(raw).split('\\').join('/');
    if (globToRegExp(glob).test(norm)) return true;
    if (glob.endsWith('/**')) {
      const prefix = glob.slice(0, -3);
      return norm === prefix || norm.startsWith(`${prefix}/`);
    }
    return false;
  });
}

function measureArchitecture(root, budgets) {
  const exts = new Set(budgets.extensions || ['.js', '.ts']);
  const ignore = budgets.ignore || [];
  const files = [];

  function walk(dir) {
    if (!fs.existsSync(dir)) return;
    for (const name of fs.readdirSync(dir)) {
      if (name === 'node_modules' || name === '.git') continue;
      const abs = path.join(dir, name);
      const rel = path.relative(root, abs).split(path.sep).join('/');
      if (ignored(rel, ignore)) continue;
      const st = fs.statSync(abs);
      if (st.isDirectory()) walk(abs);
      else if (exts.has(path.extname(abs))) files.push(abs);
    }
  }

  for (const r of budgets.roots || ['src']) walk(path.join(root, r));

  const warn = budgets.warnLines || 400;
  const max = budgets.maxLines || 800;
  const overWarn = [];
  const errors = [];
  let largest = 0;

  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    const lines = text.replace(/\r\n/g, '\n').split('\n').length;
    largest = Math.max(largest, lines);
    const rel = path.relative(root, file).split(path.sep).join('/');
    if (lines > max) errors.push(`${rel}: ${lines} > maxLines ${max}`);
    else if (lines > warn) overWarn.push({ rel, lines });
  }

  return {
    fileCount: files.length,
    filesOverWarn: overWarn.length,
    largestFileLines: largest,
    overWarn,
    errors,
    warn,
  };
}

function main() {
  const root = findRepoRoot(__dirname);
  const budgets = JSON.parse(
    fs.readFileSync(path.join(__dirname, 'architecture-budgets.json'), 'utf8')
  );
  const measured = measureArchitecture(root, budgets);

  if (measured.overWarn.length) {
    console.warn(`WARN ${measured.overWarn.length} file(s) over warnLines ${measured.warn}`);
    for (const x of measured.overWarn.slice(0, 20)) console.warn(`  ${x.rel}: ${x.lines}`);
  }

  const ratchetPath = path.join(__dirname, 'architecture-ratchet-state.json');
  fs.writeFileSync(
    ratchetPath,
    `${JSON.stringify(
      {
        filesOverWarn: measured.filesOverWarn,
        largestFileLines: measured.largestFileLines,
      },
      null,
      2
    )}\n`
  );

  if (measured.errors.length) {
    for (const e of measured.errors) console.error('ERROR', e);
    process.exit(1);
  }
  console.log(
    `check:architecture OK (${measured.fileCount} files, largest ${measured.largestFileLines}, overWarn ${measured.filesOverWarn})`
  );
}

module.exports = { measureArchitecture, ignored };

if (require.main === module) main();
