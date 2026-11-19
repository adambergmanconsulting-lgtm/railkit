'use strict';

const DEFAULT_UPSTREAM = 'https://github.com/adambergmanconsulting-lgtm/railkit';
const PROFILES = {
  core: ['core'],
  product: ['core', 'ui', 'fit'],
};
const DEFAULT_PACKS = PROFILES.core;
const RATCHET_DEFAULT = { maxFilesOverWarn: 0, maxLargestFileLines: 255 };

function parseArgs(argv) {
  const out = {
    target: null,
    scriptsLayout: 'merge',
    packs: new Set(DEFAULT_PACKS),
    trimAdopt: false,
    exit: false,
    force: false,
    upstreamUrl: DEFAULT_UPSTREAM,
    profile: 'core',
  };
  for (let i = 2; i < argv.length; i++) {
    if (argv[i] === '--target') out.target = argv[++i];
    else if (argv[i] === '--scripts-merge') out.scriptsLayout = 'merge';
    else if (argv[i] === '--scripts-nested') out.scriptsLayout = 'railkit';
    else if (argv[i] === '--profile') {
      const name = String(argv[++i] || '').trim();
      const packs = PROFILES[name];
      if (!packs) {
        console.error(`Unknown profile: ${name}. Use: ${Object.keys(PROFILES).join(', ')}`);
        process.exit(1);
      }
      out.profile = name;
      out.packs = new Set(packs);
    } else if (argv[i] === '--packs') {
      out.packs = new Set(
        String(argv[++i] || '')
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean)
      );
      out.packs.add('core');
      out.profile = 'custom';
    } else if (argv[i] === '--upstream-url') {
      out.upstreamUrl = String(argv[++i] || '')
        .trim()
        .replace(/\/$/, '');
    } else if (argv[i] === '--trim-adopt') out.trimAdopt = true;
    else if (argv[i] === '--exit' || argv[i] === '--normalize') out.exit = true;
    else if (argv[i] === '--force') out.force = true;
    else if (argv[i] === '--help' || argv[i] === '-h') out.help = true;
  }
  return out;
}

function printHelp() {
  console.log(`Usage: node copy-kit-to-host.js --target <hostDir> [--profile core|product] [--packs core,ui,fit,hosting] [--upstream-url <url>] [--scripts-nested] [--trim-adopt] [--force]
       node copy-kit-to-host.js --target <hostDir> --normalize
Copies the framework into the host with host-native names (scripts/…, check:quality).
Default profile: core. Product profile: core, ui, fit. Hosting is opt-in via --packs.
Default scripts layout is merge (scripts/<area>). Pass --scripts-nested for a temporary nested folder under scripts/.
--packs replaces the profile pack list (core is always included). --upstream-url rewrites outside-framework links (default: ${DEFAULT_UPSTREAM}).
Existing files are kept. Pass --force to overwrite them. A Next.js AGENTS.md block is kept and the code-work entry is added when that file has no code-work entry yet.
Omits docs/MAP.md and the rank-chain teaching story. Links to omitted files are dropped. Links outside the framework are rewritten to the upstream URL.
Without ui/fit packs, matching intent lines and CANONICAL rows are stripped.
Host text is rewritten to check:quality (not check:railkit). Writes docs/ops/working-agreements-note.md (sole attribution) and docs/ops/repo-profile.md.
When architecture-ratchet.json is still the default, ceilings are set from the current counts. A ceiling the host already changed is not raised.
When the host has src/ (or apps/ and packages/), architecture roots leave the framework default.
--trim-adopt removes docs/00-QUICK-START.md, retargets links to ADOPTION.md, and fails later checks on leftover TODO / placeholder cells.
--normalize (alias --exit) does not recopy. It flattens any nested scripts folder, removes the install manual and adopt playbook, keeps the working-agreements note, and fails if product branding or branded install paths remain elsewhere.`);
}

module.exports = {
  DEFAULT_UPSTREAM,
  PROFILES,
  DEFAULT_PACKS,
  RATCHET_DEFAULT,
  parseArgs,
  printHelp,
};
