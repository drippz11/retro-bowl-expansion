import { readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';

const root = new URL('..', import.meta.url);
const expansionDir = join(root.pathname, 'expansion');
const sources = readdirSync(expansionDir).filter((name) => name.endsWith('.js')).sort();

function listFiles(dir, pattern, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) listFiles(path, pattern, out);
    else if (pattern.test(entry.name)) out.push(path);
  }
  return out;
}

const corpusFiles = [
  ...sources.map((name) => join(expansionDir, name)),
  ...listFiles(expansionDir, /\.mjs$/),
  ...listFiles(join(root.pathname, 'tools'), /\.mjs$/),
  join(expansionDir, 'host.html'),
  ...readdirSync(expansionDir).filter((name) => name.endsWith('.css')).map((name) => join(expansionDir, name)),
];
const selfPath = new URL(import.meta.url).pathname;
const corpus = corpusFiles
  .filter((path) => path !== selfPath)
  .map((path) => ({ path, text: readFileSync(path, 'utf8') }));

const deadShells = [];
let shellCount = 0;
for (const name of sources) {
  const path = join(expansionDir, name);
  const source = readFileSync(path, 'utf8');
  if (!source.includes('Data only; no engine mutation')) continue;
  shellCount++;
  const exports = new Set([...source.matchAll(/\b(?:root|window)\.(R(?:BC|BU|BE)[A-Za-z0-9_]+)\s*=/g)].map((match) => match[1]));
  const stem = name.slice(0, -3);
  const escaped = [...exports].map((id) => id.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const exportPattern = escaped.length ? new RegExp(`\\b(?:${escaped.join('|')})\\b`) : null;
  const referenced = corpus.some((entry) => {
    if (entry.path === path) return false;
    if (entry.text.includes(name) || entry.text.includes(stem)) return true;
    return !!exportPattern && exportPattern.test(entry.text);
  });
  if (!referenced) deadShells.push(relative(root.pathname, path));
}

if (deadShells.length) {
  console.error(`Expansion runtime guard failed: ${deadShells.length} unreferenced data-only shell(s) found.`);
  for (const file of deadShells) console.error(`- ${file}`);
  console.error('Remove these from the repo and build, or connect them to real runtime code with tests.');
  process.exit(1);
}
console.log(`Expansion runtime guard: ${sources.length} JS files scanned; ${shellCount} data-only modules, 0 unreferenced shells.`);
