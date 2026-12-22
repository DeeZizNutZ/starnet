'use strict';

/* Specialist definitions are portable markdown; StarNet owns lifecycle and dispatch. */
const fs = require('node:fs');
const path = require('node:path');

function frontmatter(source) {
  const match = String(source).match(/^---\s*\n([\s\S]*?)\n---\s*\n/);
  const fields = {};
  if (!match) return { fields, body: String(source) };
  for (const line of match[1].split(/\r?\n/)) {
    const m = line.match(/^([A-Za-z][\w-]*):\s*(.*?)\s*$/);
    if (m) fields[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
  return { fields, body: String(source).slice(match[0].length) };
}

function idFor(relative) {
  return relative.replace(/\.md$/i, '').split(path.sep).join(':').toLowerCase();
}

function walk(root, dir = root, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(root, full, out);
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function loadSpecialists(root) {
  return walk(root).map(file => {
    const relative = path.relative(root, file);
    const raw = fs.readFileSync(file, 'utf8');
    const parsed = frontmatter(raw);
    const title = parsed.body.match(/^#\s+(.+)$/m);
    return {
      id: idFor(relative),
      source: 'agency-agents',
      path: relative.split(path.sep).join('/'),
      name: parsed.fields.name || (title && title[1].trim()) || path.basename(file, '.md'),
      description: parsed.fields.description || '',
      domain: relative.split(path.sep)[0],
      definition: raw,
      status: 'available'
    };
  });
}

function discoverCatalog({ roots = [], repositoryRoots = [] } = {}) {
  const candidates = [...roots];
  for (const root of repositoryRoots) {
    const manifest = path.join(root, 'specialist-source.json');
    if (fs.existsSync(manifest)) {
      const spec = JSON.parse(fs.readFileSync(manifest, 'utf8'));
      for (const relative of spec.definitionDirs || []) candidates.push(path.join(root, relative));
    }
  }
  return candidates.flatMap(loadSpecialists);
}

module.exports = { discoverCatalog, loadSpecialists, frontmatter };
