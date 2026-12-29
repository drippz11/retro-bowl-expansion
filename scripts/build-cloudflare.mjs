import { cp, lstat, mkdir, readdir, rename, rm } from 'node:fs/promises';
import { resolve, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../', import.meta.url));
const LIMIT = 25 * 1024 * 1024;
const MAX_FILES = 20000;
const OUTPUT = resolve(ROOT, 'site');
const SOURCE = resolve(ROOT, process.env.AUTHORIZED_SITE_DIR || 'authorized-site');
const TEMP = resolve(ROOT, '.cloudflare-build-' + process.pid);
const forbidden = new Set(['.git', '.github', 'node_modules']);

function inside(base, path) {
  const rel = relative(base, path);
  return rel === '' || (!isAbsolute(rel) && rel !== '..' && !rel.startsWith('..' + sep));
}
async function validate(dir) {
  let count = 0;
  async function scan(path) {
    for (const entry of await readdir(path, { withFileTypes: true })) {
      if (forbidden.has(entry.name)) continue;
      const child = resolve(path, entry.name);
      const stat = await lstat(child);
      if (stat.isSymbolicLink()) throw new Error('Symbolic links are not supported: ' + relative(dir, child));
      if (stat.isDirectory()) await scan(child);
      else if (stat.isFile()) {
        count++;
        if (stat.size > LIMIT) throw new Error('Asset exceeds 25 MiB: ' + relative(dir, child));
        if (count > MAX_FILES) throw new Error('Site exceeds the 20,000-file limit.');
      } else throw new Error('Unsupported file type: ' + relative(dir, child));
    }
  }
  const index = await lstat(resolve(dir, 'index.html')).catch(() => null);
  if (!index || !index.isFile() || index.size === 0) throw new Error('Authorized build input must contain a nonempty index.html.');
  await scan(dir);
  return count;
}
async function main() {
  if (!inside(ROOT, SOURCE) || inside(SOURCE, OUTPUT) || inside(OUTPUT, SOURCE) || inside(SOURCE, TEMP) || inside(TEMP, SOURCE)) {
    throw new Error('AUTHORIZED_SITE_DIR must be a separate directory inside the project.');
  }
  const source = await lstat(SOURCE).catch(() => null);
  if (!source || !source.isDirectory() || source.isSymbolicLink()) {
    throw new Error('No authorized build input found. Supply an already-built website with verified redistribution rights in authorized-site/ (or set AUTHORIZED_SITE_DIR). This build does not download or recreate third-party game code or assets.');
  }
  const count = await validate(SOURCE);
  await mkdir(TEMP, { recursive: false });
  try {
    await cp(SOURCE, TEMP, { recursive: true, force: false, filter: path => !forbidden.has(path.split(sep).at(-1)) });
    await validate(TEMP);
    await rm(OUTPUT, { recursive: true, force: true });
    await rename(TEMP, OUTPUT);
  } finally {
    await rm(TEMP, { recursive: true, force: true });
  }
  console.log('Cloudflare-ready output: site/ (' + count + ' files).');
}
main().catch(err => { console.error('Build failed: ' + err.message); process.exitCode = 1; });
