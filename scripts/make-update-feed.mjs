#!/usr/bin/env node
/**
 * Generate the latest.json update feed that packaged apps read via VITE_UPDATE_FEED_URL.
 *
 * Usage:
 *   node scripts/make-update-feed.mjs --version 0.1.0 --repo owner/repo \
 *     [--notes "What changed"] [--gumroad "https://..."] [--out release-assets/latest.json]
 *
 * The download URLs assume the desktop release asset names produced by
 * .github/workflows/release.yml:
 *   2027-Planner-<version>-windows-x64-setup.exe
 *   2027-Planner-<version>-macos-universal.dmg
 *
 * Mobile packaging is deferred until after the desktop launch; add android/ios URLs here
 * when those installers ship again.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

function arg(name, fallback = '') {
  const index = process.argv.indexOf(`--${name}`);
  if (index === -1) return fallback;
  const value = process.argv[index + 1];
  return value && !value.startsWith('--') ? value : '';
}

const version = arg('version').replace(/^v/, '');
if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(version)) {
  console.error(`Invalid or missing --version (got "${version}").`);
  process.exit(1);
}

const repo = arg('repo', process.env.GITHUB_REPOSITORY ?? '');
if (!/^[^/\s]+\/[^/\s]+$/.test(repo)) {
  console.error('Set --repo owner/name (or run in GitHub Actions with GITHUB_REPOSITORY).');
  process.exit(1);
}

const out = arg('out', 'latest.json');
const notes = arg('notes') || 'A new version of 2027 Planner is available.';
const gumroad = arg('gumroad');
const base = `https://github.com/${repo}/releases/download/v${version}`;

/** @type {Record<string, unknown>} */
const feed = {
  version,
  releasedAt: new Date().toISOString().slice(0, 10),
  notes,
  ...(gumroad ? { gumroad } : {}),
  downloads: {
    windows: `${base}/2027-Planner-${version}-windows-x64-setup.exe`,
    macos: `${base}/2027-Planner-${version}-macos-universal.dmg`,
  },
};

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `${JSON.stringify(feed, null, 2)}\n`);
console.log(`Wrote ${out} for v${version}`);
