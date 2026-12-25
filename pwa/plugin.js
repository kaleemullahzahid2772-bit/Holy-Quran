import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));

const hashFiles = (root, files) => {
  const h = createHash('sha256');
  for (const f of files) h.update(f).update(readFileSync(join(root, f)));
  return h.digest('hex').slice(0, 12);
};

const list = (root) => walk(root).map((f) => relative(root, f).split(sep).join('/')).sort();
const isMushaf = (f) => /^(data\/pages|fonts\/madinah)\//.test(f);

/** Writes dist/sw.js with the exact list of files the app needs to start offline. */
export function pwa() {
  let outDir = 'dist';
  let build = false;
  let mushafCache = 'quran-mushaf-dev';
  return {
    name: 'quran-pwa',
    config(_, { command }) {
      build = command === 'build';
      if (build) mushafCache = `quran-mushaf-${hashFiles('public', list('public').filter(isMushaf))}`;
      return { define: { __MUSHAF_CACHE__: JSON.stringify(mushafCache) } };
    },
    configResolved(c) {
      outDir = c.build.outDir;
    },
    closeBundle() {
      if (!build) return;
      const shell = list(outDir).filter((f) => !isMushaf(f) && f !== 'sw.js' && !f.startsWith('.') && !f.endsWith('.map'));
      const template = readFileSync('pwa/sw-template.js', 'utf8');
      const version = createHash('sha256').update(hashFiles(outDir, shell)).update(template).digest('hex').slice(0, 12);
      writeFileSync(
        join(outDir, 'sw.js'),
        template
          .replace('__SHELL_VERSION__', version)
          .replace('__MUSHAF_CACHE__', mushafCache)
          .replace('__SHELL_FILES__', JSON.stringify(shell))
      );
    },
  };
}
