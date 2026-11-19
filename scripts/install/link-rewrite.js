'use strict';

const path = require('path');

function isFrameworkRel(resolved) {
  return (
    /^(docs|agents|adapters|packs|scripts|templates|infra)(\/|$)/.test(resolved) ||
    resolved === 'AGENTS.md' ||
    resolved === 'llm.txt' ||
    resolved === 'README.md'
  );
}

function hostRelToKitRel(hostRel, scriptsLayout) {
  const n = hostRel.split(path.sep).join('/');
  if (n.startsWith('docs/') || n.startsWith('agents/') || n.startsWith('infra/')) {
    return n;
  }
  if (n === 'AGENTS.md' || n === 'llm.txt') return n;
  if (n === 'adapters/README.md') return 'adapters/README.md';
  if (n === '.cursorrules') return 'templates/agent-session-rules.md';
  if (n.startsWith('.cursor/rules/')) {
    return `adapters/cursor/rules/${n.slice('.cursor/rules/'.length)}`;
  }
  if (n.startsWith('.cursor/skills/')) {
    return `adapters/cursor/skills/${n.slice('.cursor/skills/'.length)}`;
  }
  if (scriptsLayout === 'merge' && n.startsWith('scripts/')) {
    return `packs/js/${n.slice('scripts/'.length)}`;
  }
  if (n.startsWith('scripts/railkit/')) {
    return `packs/js/${n.slice('scripts/railkit/'.length)}`;
  }
  return null;
}

function githubUrl(github, repoRel) {
  const clean = repoRel.replace(/\\/g, '/').replace(/^\.\//, '');
  const isFile = /\.[a-z0-9]+$/i.test(clean.split('/').pop() || '');
  return `${github}/${isFile ? 'blob' : 'tree'}/main/${clean}`;
}

function isSkipped(resolved, skippedKitRels) {
  if (skippedKitRels.has(resolved)) return true;
  const trimmed = resolved.replace(/\/$/, '');
  if (skippedKitRels.has(trimmed)) return true;
  for (const skip of skippedKitRels) {
    const prefix = skip.endsWith('/') ? skip : `${skip}/`;
    if (resolved.startsWith(prefix)) return true;
  }
  return false;
}

function rewriteLinks(text, kitRel, skippedKitRels, scriptsLayout, github) {
  return text.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (full, label, href) => {
    if (/^(https?:|mailto:|#)/.test(href)) return full;
    const hashAt = href.indexOf('#');
    const pathPart = hashAt >= 0 ? href.slice(0, hashAt) : href;
    const hash = hashAt >= 0 ? href.slice(hashAt) : '';
    if (!pathPart) return full;
    const resolved = path.posix.normalize(
      path.posix.join(path.posix.dirname(kitRel), pathPart)
    );
    if (resolved.startsWith('packs/js/') && !kitRel.startsWith('packs/js/')) {
      const prefix = scriptsLayout === 'railkit' ? 'scripts/railkit/' : 'scripts/';
      const target = `${prefix}${resolved.slice('packs/js/'.length)}`;
      const rel = path.posix.relative(path.posix.dirname(kitRel), target);
      return `[${label}](${rel}${hash})`;
    }
    if (isSkipped(resolved, skippedKitRels)) return label;
    if (!isFrameworkRel(resolved)) return `[${label}](${githubUrl(github, resolved)}${hash})`;
    return full;
  });
}

module.exports = { hostRelToKitRel, rewriteLinks };
