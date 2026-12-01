'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { freshHost, run } = require('./copy-kit-host-fixture');

test('default copy is core profile: governing docs without ui/fit, map, rank-chain, hosting', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'src'));
  run(host);

  assert.equal(fs.existsSync(path.join(host, 'docs/ADOPTION.md')), true);
  assert.equal(fs.existsSync(path.join(host, 'docs/CANONICAL-SOURCES.md')), true);
  assert.equal(fs.existsSync(path.join(host, 'docs/MAP.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/rank-chain-example.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'infra')), false);
  assert.equal(fs.existsSync(path.join(host, 'docs/product/heuristics/ui-principles.md')), false);
  assert.equal(
    fs.existsSync(path.join(host, 'docs/product/heuristics/customer-targets.md')),
    false
  );
  assert.equal(fs.existsSync(path.join(host, 'agents/skills/ui-review.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'agents/skills/fit-review.md')), false);

  const adoption = fs.readFileSync(path.join(host, 'docs/ADOPTION.md'), 'utf8');
  assert.match(
    adoption,
    /https:\/\/github.com\/adambergmanconsulting-lgtm\/railkit\/tree\/main\/examples\/first-host/
  );
  assert.doesNotMatch(adoption, /\]\(\.\.\/\.\.\/examples\//);
  assert.match(adoption, /Repo profile/);

  const layer = fs.readFileSync(
    path.join(host, 'docs/engineering/architecture/application-layering.md'),
    'utf8'
  );
  assert.match(layer, /Delete if absent/);

  const budgets = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/architecture/architecture-budgets.json'),
      'utf8'
    )
  );
  assert.deepEqual(budgets.roots, ['src']);

  const llm = fs.readFileSync(path.join(host, 'llm.txt'), 'utf8');
  assert.equal(llm.includes('docs/MAP.md'), false);
  assert.doesNotMatch(llm, /ui-review|fit-review|UI \/ design|fit \/ who/i);

  const rules = fs.readFileSync(path.join(host, '.cursorrules'), 'utf8');
  assert.doesNotMatch(rules, /UI review|fit ->/i);

  const canonical = fs.readFileSync(path.join(host, 'docs/CANONICAL-SOURCES.md'), 'utf8');
  assert.doesNotMatch(canonical, /ui-principles|customer-fit|customer-targets/);

  const niches = fs.readFileSync(path.join(host, 'docs/DOCUMENTATION-PRINCIPLES.md'), 'utf8');
  assert.match(niches, /Default coding \/ implement/);
  assert.match(niches, /Model niches/);

  const profile = fs.readFileSync(path.join(host, 'docs/ops/repo-profile.md'), 'utf8');
  assert.match(profile, /Profile \/ packs/);
  assert.match(profile, /core:/);
  assert.match(profile, /Has UI\? \| no/);

  const note = fs.readFileSync(path.join(host, 'docs/ops/working-agreements-note.md'), 'utf8');
  assert.match(note, /Working agreements/);
  assert.match(note, /check:quality/);
  assert.match(note, /Railkit/);

  const quick = fs.readFileSync(path.join(host, 'docs/00-QUICK-START.md'), 'utf8');
  assert.doesNotMatch(quick, /check:railkit/);
  assert.match(quick, /check:quality/);

  const integrations = fs.readFileSync(
    path.join(host, 'docs/ops/integrations-as-code.md'),
    'utf8'
  );
  assert.match(integrations, /--packs hosting/);
  assert.doesNotMatch(integrations, /example-hosting-contract\.json/);

  const ciFlow = fs.readFileSync(path.join(host, 'docs/ops/ci-flow.md'), 'utf8');
  assert.match(ciFlow, /scripts\/ci\/README\.md/);

  const scriptsReadme = fs.readFileSync(path.join(host, 'scripts/README.md'), 'utf8');
  assert.equal(scriptsReadme.includes('first-host-checks.yml'), false);

  const docBudgets = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/documentation/documentation-budgets.json'),
      'utf8'
    )
  );
  const globs = Object.values(docBudgets.areas).flatMap((area) => area.globs);
  assert.equal(globs.includes('docs/MAP.md'), false);

  const prChecks = fs.readFileSync(
    path.join(host, '.github/workflows/pr-checks.yml'),
    'utf8'
  );
  assert.match(prChecks, /pull_request/);
  assert.match(prChecks, /check:quality/);
  assert.doesNotMatch(prChecks, /^  push:/m);
});

test('product profile keeps ui and fit templates', () => {
  const host = freshHost();
  run(host, ['--profile', 'product']);
  assert.equal(fs.existsSync(path.join(host, 'docs/product/heuristics/ui-principles.md')), true);
  assert.equal(
    fs.existsSync(path.join(host, 'docs/product/heuristics/mutation-chrome.md')),
    true
  );
  assert.equal(
    fs.existsSync(path.join(host, 'docs/product/heuristics/customer-targets.md')),
    true
  );
  const targets = fs.readFileSync(
    path.join(host, 'docs/product/heuristics/customer-targets.md'),
    'utf8'
  );
  assert.doesNotMatch(targets, /Free \/ entry/);
  assert.match(targets, /Who uses this/);
  const llm = fs.readFileSync(path.join(host, 'llm.txt'), 'utf8');
  assert.match(llm, /ui-review/);
  assert.match(llm, /fit-review/);
});

test('hosting pack copies the example contract', () => {
  const host = freshHost();
  run(host, ['--packs', 'core,hosting']);
  assert.equal(
    fs.existsSync(path.join(host, 'infra/contracts/example-hosting-contract.json')),
    true
  );
  assert.equal(fs.existsSync(path.join(host, 'docs/product/heuristics/ui-principles.md')), false);
});

test('upstream-url rewrites outside-kit links', () => {
  const host = freshHost();
  run(host, ['--upstream-url', 'https://github.com/acme/kit']);
  const adoption = fs.readFileSync(path.join(host, 'docs/ADOPTION.md'), 'utf8');
  assert.match(adoption, /https:\/\/github.com\/acme\/kit\/tree\/main\/examples\/first-host/);
  assert.doesNotMatch(adoption, /adambergmanconsulting-lgtm\/railkit/);
});

test('trim-adopt removes the install manual from deciding homes', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'apps'));
  fs.mkdirSync(path.join(host, 'packages'));
  run(host, ['--trim-adopt']);

  assert.equal(fs.existsSync(path.join(host, 'docs/00-QUICK-START.md')), false);
  assert.equal(fs.existsSync(path.join(host, 'docs/ops/adopt-receipt.md')), true);
  const ownership = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/documentation/documentation-ownership.json'),
      'utf8'
    )
  );
  assert.equal(ownership.decidingHomes.includes('docs/00-QUICK-START.md'), false);
  assert.equal(ownership.decidingHomes.includes('docs/ADOPTION.md'), true);
  assert.equal(ownership.forbidPlaceholders, true);
  const rules = fs.readFileSync(path.join(host, '.cursorrules'), 'utf8');
  assert.doesNotMatch(rules, /00-QUICK-START/);
  assert.match(rules, /ADOPTION\.md/);

  const budgets = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/architecture/architecture-budgets.json'),
      'utf8'
    )
  );
  assert.deepEqual(budgets.roots, ['apps', 'packages']);
});

test('keeps an existing doc and merges a Next.js agents block', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'src'));
  fs.writeFileSync(
    path.join(host, 'AGENTS.md'),
    '<!-- BEGIN:nextjs-agent-rules -->\nnext-only\n<!-- END:nextjs-agent-rules -->\n'
  );
  run(host);
  const merged = fs.readFileSync(path.join(host, 'AGENTS.md'), 'utf8');
  assert.match(merged, /# Code work entry/);
  assert.match(merged, /next-only/);
  assert.doesNotMatch(merged, /MAP\.md/);

  fs.writeFileSync(path.join(host, 'docs/ADOPTION.md'), 'HOST SPECIALIZED\n');
  run(host);
  assert.equal(
    fs.readFileSync(path.join(host, 'docs/ADOPTION.md'), 'utf8'),
    'HOST SPECIALIZED\n'
  );
  assert.match(fs.readFileSync(path.join(host, 'AGENTS.md'), 'utf8'), /next-only/);
});

test('baselines ratchet ceilings from current source counts', () => {
  const host = freshHost();
  fs.mkdirSync(path.join(host, 'src'));
  const body = Array.from({ length: 401 }, () => 'x').join('\n');
  fs.writeFileSync(path.join(host, 'src', 'big.js'), body);
  run(host);
  const ratchet = JSON.parse(
    fs.readFileSync(
      path.join(host, 'scripts/architecture/architecture-ratchet.json'),
      'utf8'
    )
  );
  assert.equal(ratchet.maxFilesOverWarn, 1);
  assert.equal(ratchet.maxLargestFileLines, 401);
});
