'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { freshHost, run } = require('./copy-kit-host-fixture');

test('default copy keeps product name only in the attribution note', () => {
  const host = freshHost();
  run(host);
  const hits = [];
  const walk = (dir) => {
    for (const name of fs.readdirSync(dir)) {
      const abs = path.join(dir, name);
      if (fs.statSync(abs).isDirectory()) {
        walk(abs);
        continue;
      }
      const rel = path.relative(host, abs).split(path.sep).join('/');
      if (rel === 'docs/ops/working-agreements-note.md') continue;
      const text = fs.readFileSync(abs, 'utf8');
      if (text.includes('Railkit') || text.includes('check:railkit')) hits.push(rel);
    }
  };
  walk(host);
  assert.deepEqual(hits, []);
});

test('normalize cutover leaves a native host', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'src'));
  run(host, ['--scripts-nested']);
  fs.writeFileSync(
    path.join(host, 'package.json'),
    `${JSON.stringify(
      {
        name: 'sample-host',
        scripts: {
          'check:documentation':
            'node scripts/railkit/documentation/check-documentation.js',
          'check:railkit': 'node scripts/railkit/check-umbrella.js',
        },
      },
      null,
      2
    )}\n`
  );
  fs.writeFileSync(path.join(host, 'docs/ops/rank7-dated-queue.md'), '# legacy queue\n');
  run(host, ['--exit']);

  assert.equal(fs.existsSync(path.join(host, 'docs/ADOPTION.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'docs/00-QUICK-START.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'scripts/railkit')), false);
  assert.equal(fs.existsSync(path.join(host, 'agents/skills/adopt.md')), false);
  assert.equal(
    fs.existsSync(path.join(host, 'scripts/documentation/check-documentation.js')),
    true
  );
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/deferred-checks.md')), true);
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/rank7-dated-queue.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/working-agreements-note.md')), true);

  const pkg = JSON.parse(fs.readFileSync(path.join(host, 'package.json'), 'utf8'));
  assert.equal(pkg.scripts['check:railkit'], undefined);
  assert.match(pkg.scripts['check:quality'], /check-umbrella\.js/);
  assert.match(pkg.scripts['check:documentation'], /scripts\/documentation\//);

  const ownership = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/documentation/documentation-ownership.json'),
      'utf8'
    )
  );
  assert.equal(ownership.decidingHomes.includes('docs/ADOPTION.md'), false);
  assert.equal(ownership.decidingHomes.includes('docs/00-QUICK-START.md'), false);
  assert.equal(ownership.forbidPlaceholders, true);
});

test('default copy drops the hosting owner link and records attribution', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'src'));
  run(host);
  const canonical = fs.readFileSync(path.join(host, 'docs/CANONICAL-SOURCES.md'), 'utf8');
  assert.doesNotMatch(canonical, /infra\/contracts/);
  const agents = fs.readFileSync(path.join(host, 'AGENTS.md'), 'utf8');
  assert.doesNotMatch(agents, /MAP\.md/);
  const stamp = JSON.parse(
    fs.readFileSync(path.join(host, 'docs/ops/working-agreements.json'), 'utf8')
  );
  assert.equal(typeof stamp.commit, 'string');
  assert.match(stamp.installedAt, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/kit-version.json')), false);
  const pr = fs.readFileSync(path.join(host, '.github/workflows/pr-checks.yml'), 'utf8');
  assert.match(pr, /npm run test --if-present/);
  assert.match(pr, /check:quality/);
});
