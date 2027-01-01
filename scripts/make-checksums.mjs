#!/usr/bin/env node
/**
 * Write a SHA-256 checksum file for the files in a directory.
 *
 * Usage:
 *   node scripts/make-checksums.mjs [directory] [--out path]
 *
 * Defaults to `release-assets` and `<directory>/SHA256SUMS.txt`. Existing checksum
 * files (names starting with `SHA256SUMS`) are ignored so the script can be run again.
 */
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

function arg(name, fallback = '') {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  return value && !value.startsWith('--') ? value : '';
}

const positional = process.argv.slice(2).find((value) => !value.startsWith('--') && value !== arg('out'));
const dir = positional || 'release-assets';
if (!existsSync(dir) || !statSync(dir).isDirectory()) {
  console.error(`Directory not found: ${dir}`);
  process.exit(1);
}

const out = arg('out', join(dir, 'SHA256SUMS.txt'));
const files = readdirSync(dir)
  .filter((name) => !name.startsWith('SHA256SUMS'))
  .filter((name) => statSync(join(dir, name)).isFile())
  .sort();

if (files.length === 0) {
  console.error(`No files to checksum in ${dir}.`);
  process.exit(1);
}

const lines = files.map((name) => {
  const digest = createHash('sha256').update(readFileSync(join(dir, name))).digest('hex');
  return `${digest}  ${name}`;
});
writeFileSync(out, `${lines.join('\n')}\n`);
console.log(`Wrote ${out} (${files.length} files)`);
