/**
 * Pre-compresses static text assets with Brotli (.br, quality 11) and Gzip (.gz, level 9)
 * for GitLab Pages content negotiation (zero external dependencies).
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const COMPRESSIBLE_EXTS = new Set(['.html', '.css', '.js', '.json', '.svg']);

async function walk(dir) {
  const entries = await fs.readdir(dir, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...(await walk(full)));
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

export async function precompressDir(rootDir) {
  const files = await walk(rootDir);
  let count = 0;
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    if (!COMPRESSIBLE_EXTS.has(ext)) continue;

    const raw = await fs.readFile(file);
    if (raw.length === 0) continue;

    const gz = zlib.gzipSync(raw, { level: 9 });
    if (gz.length < raw.length) {
      await fs.writeFile(`${file}.gz`, gz);
    }

    const br = zlib.brotliCompressSync(raw, {
      params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 },
    });
    if (br.length < raw.length) {
      await fs.writeFile(`${file}.br`, br);
    }
    count += 1;
  }
  return count;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const target = process.argv[2] || 'public';
  precompressDir(path.resolve(target))
    .then((count) => {
      console.log(`Pre-compressed ${count} static asset(s) in ${target}`);
    })
    .catch((err) => {
      console.error('Pre-compression failed:', err);
      process.exit(1);
    });
}
