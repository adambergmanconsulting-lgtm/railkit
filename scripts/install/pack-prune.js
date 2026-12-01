'use strict';

const fs = require('fs');
const path = require('path');
const { stripPackIntents } = require('./pack-intents');

function fw(rel) {
  return rel;
}

function prunePacks(host, packs, deps) {
  const { rm, installState } = deps;
  const skipped = new Set([fw('docs/MAP.md'), fw('docs/ops/rank-chain-example.md')]);
  rm(host, 'docs/MAP.md');
  rm(host, 'docs/ops/rank-chain-example.md');

  if (!packs.has('ui')) {
    for (const rel of [
      'docs/product/heuristics/ui-principles.md',
      'docs/product/heuristics/ui-naming.md',
      'docs/product/heuristics/in-page-layout.md',
      'docs/product/heuristics/living-design-surface.md',
      'docs/product/heuristics/mutation-chrome.md',
      'agents/skills/ui-review.md',
      '.cursor/skills/ui-review',
    ]) {
      rm(host, rel);
      skipped.add(
        rel.startsWith('.cursor/')
          ? fw('adapters/cursor/skills/ui-review/SKILL.md')
          : fw(rel)
      );
    }
  }
  if (!packs.has('fit')) {
    for (const rel of [
      'docs/product/heuristics/customer-targets.md',
      'docs/product/heuristics/customer-fit.md',
      'agents/skills/fit-review.md',
      '.cursor/skills/fit-review',
    ]) {
      rm(host, rel);
    }
    skipped.add(fw('docs/product/heuristics/customer-targets.md'));
    skipped.add(fw('docs/product/heuristics/customer-fit.md'));
    skipped.add(fw('agents/skills/fit-review.md'));
    skipped.add(fw('adapters/cursor/skills/fit-review/SKILL.md'));
  }
  if (!packs.has('hosting')) {
    rm(host, 'infra');
    skipped.add(fw('infra'));
    skipped.add(fw('infra/contracts/example-hosting-contract.json'));
    skipped.add(fw('infra/README.md'));
    skipped.add(fw('infra/contracts/README.md'));
    const integrations = path.join(host, 'docs/ops/integrations-as-code.md');
    if (fs.existsSync(integrations)) {
      const text = fs.readFileSync(integrations, 'utf8').replace(
        /## Example\r?\n\r?\nSee \[`example-hosting-contract\.json`\]\([^)]+\)\. Replace with the host's cloud and DNS provider\. Keep the idea: machine-readable desired state \+ code that applies or checks it\./,
        '## Example\n\nNo hosting contract was copied. Record deploy in the CI host fill-in. Re-run install with `--packs hosting` when the host has DNS, edge, or a vendor portal.'
      );
      fs.writeFileSync(integrations, text);
    }
  }
  stripPackIntents(host, packs, installState.kept);
  return skipped;
}

module.exports = { prunePacks, fw };
