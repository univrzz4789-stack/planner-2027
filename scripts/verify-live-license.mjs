#!/usr/bin/env node
/**
 * Live Gumroad license-flow check for a configured LifeStudio web build.
 *
 * This drives the real frontend (using a simulated Tauri flag so the activation
 * gate appears) against the live Gumroad license API. It does NOT replace the
 * packaged-app GUI gate on Windows/macOS; it verifies the live key flow, the
 * 14-day offline grace boundary, recovery, deactivation, and planner-data
 * preservation in a browser.
 *
 * 1. Build a configured preview (the product ID/permalink/URL are public and
 *    already embedded in the released installers):
 *
 *    VITE_GUMROAD_PRODUCT_ID='<product id>' \
 *    VITE_GUMROAD_PRODUCT_PERMALINK='lifestudio' \
 *    VITE_GUMROAD_PRODUCT_URL='https://builtbyjo.gumroad.com/l/lifestudio' \
 *    VITE_UPDATE_FEED_URL='https://raw.githubusercontent.com/<owner>/<repo>/update-feed/latest.json' \
 *      ./node_modules/.bin/vite build --outDir /tmp/opencode/live-test-dist
 *
 * 2. Preview it:
 *
 *    ./node_modules/.bin/vite preview --outDir /tmp/opencode/live-test-dist \
 *      --port 5177 --host 127.0.0.1 --strictPort --bypass-lock
 *
 * 3. Run without a key first to check the live invalid-key path and confirm the
 *    live-key portion skips cleanly:
 *
 *    PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
 *      node scripts/verify-live-license.mjs
 *
 * 4. Run with a real Gumroad test-purchase license key (never commit or paste it
 *    into the repo; use the logged-in creator test purchase or a 100%-off code):
 *
 *    LIFESTUDIO_LICENSE_KEY='<real key>' \
 *    PLAYWRIGHT_MODULE=/path/to/playwright/index.mjs \
 *      node scripts/verify-live-license.mjs
 *
 * Optional env:
 *   LIFESTUDIO_PREVIEW_URL   default http://127.0.0.1:5177/
 *   LIFESTUDIO_REFUNDED_KEY  a refunded/revoked test-purchase key; when set, the
 *                            script also checks that activation is rejected.
 *   PLAYWRIGHT_MODULE        absolute path to Playwright's index.mjs when
 *                            Playwright is installed outside this repo.
 *
 * The script only prints a masked key and never prints the buyer email or the
 * full license key in its output.
 */
import { pathToFileURL } from 'node:url';

const PREVIEW = process.env.LIFESTUDIO_PREVIEW_URL || 'http://127.0.0.1:5177/';
const LICENSE_KEY = (process.env.LIFESTUDIO_LICENSE_KEY || '').trim();
const REFUNDED_KEY = (process.env.LIFESTUDIO_REFUNDED_KEY || '').trim();
const INVALID_KEY = 'LIFESTUDIO-NOT-A-REAL-KEY-0000';
const STORAGE_LICENSE = 'lifestudio-license-v1';
const STORAGE_PLANNER = 'lifestudio-v1';

async function loadPlaywright() {
  const candidates = [];
  if (process.env.PLAYWRIGHT_MODULE) {
    const raw = process.env.PLAYWRIGHT_MODULE;
    candidates.push(raw.startsWith('.') || raw.startsWith('/') ? pathToFileURL(raw).href : raw);
  }
  candidates.push('playwright');
  let lastError;
  for (const spec of candidates) {
    try {
      const mod = await import(spec);
      if (mod.chromium) return mod;
    } catch (error) {
      lastError = error;
    }
  }
  throw new Error(
    `Could not load Playwright. Install it or set PLAYWRIGHT_MODULE to its index.mjs. ${lastError ? `(${lastError.message})` : ''}`,
  );
}

const { chromium } = await loadPlaywright();
const browser = await chromium.launch();
const failures = [];
const label = (name, ok, extra = '') => {
  if (ok) console.log(`  ok  ${name}`);
  else {
    console.log(`FAIL  ${name}${extra ? ` ${extra}` : ''}`);
    failures.push(name);
  }
};
const maskKey = (key) => (key.length <= 8 ? '••••••••' : `${key.slice(0, 4)}…${key.slice(-4)}`);
const daysAgoISO = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

async function getLicense(page) {
  return page.evaluate((key) => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null');
    } catch {
      return 'unreadable';
    }
  }, STORAGE_LICENSE);
}

async function setLicenseVerifiedAt(page, iso) {
  return page.evaluate(({ key, verifiedAt }) => {
    const current = JSON.parse(localStorage.getItem(key) || 'null');
    if (!current) return false;
    localStorage.setItem(key, JSON.stringify({ ...current, verifiedAt }));
    return true;
  }, { key: STORAGE_LICENSE, verifiedAt: iso });
}

async function openSettings(page) {
  await page.locator('.sidebar .nav-item', { hasText: /^Settings/ }).click();
  const card = page.locator('.card', { hasText: 'One key unlocks every platform' });
  await card.waitFor({ state: 'visible', timeout: 10000 });
  return card;
}

async function waitForVerifyResponse(page, action) {
  const responsePromise = page.waitForResponse(
    (response) =>
      response.url().startsWith('https://api.gumroad.com/v2/licenses/verify') &&
      response.request().method() === 'POST',
    { timeout: 25000 },
  );
  await action();
  const response = await responsePromise;
  let body = null;
  try {
    body = await response.json();
  } catch {
    body = null;
  }
  let increment = null;
  try {
    increment = new URLSearchParams(response.request().postData() || '').get('increment_uses_count');
  } catch {
    increment = null;
  }
  return { status: response.status(), body, increment };
}

const context = await browser.newContext({ viewport: { width: 1440, height: 950 } });
const page = await context.newPage();
const pageErrors = [];
page.on('pageerror', (error) => pageErrors.push(String(error)));

try {
  console.log(`\n# Live license preflight (${PREVIEW})`);
  await page.addInitScript(() => {
    window.__TAURI_INTERNALS__ = {};
    window.__TAURI__ = window.__TAURI__ || {};
    window.open = () => null;
  });
  await page.goto(PREVIEW, { waitUntil: 'load' });
  try {
    await page.locator('.license-screen').waitFor({ state: 'visible', timeout: 10000 });
  } catch {
    console.log('FAIL  activation gate appears in configured build');
    console.log(
      '      No gate found. Point LIFESTUDIO_PREVIEW_URL at a preview built with VITE_GUMROAD_PRODUCT_ID or VITE_GUMROAD_PRODUCT_PERMALINK.',
    );
    process.exitCode = 1;
    await browser.close();
    process.exit(1);
  }
  label('activation gate appears', true);
  label('empty submit disabled', await page.getByRole('button', { name: 'Activate license' }).isDisabled());
  label('gate input autofocused', await page.evaluate(() => document.activeElement?.id === 'gate-license-key'));

  await page.locator('#gate-license-key').fill(INVALID_KEY);
  const invalid = await waitForVerifyResponse(page, () =>
    page.getByRole('button', { name: 'Activate license' }).click(),
  );
  await page.locator('.note-box.error').waitFor({ state: 'visible', timeout: 10000 });
  const invalidText = await page.locator('.note-box.error').innerText();
  label('invalid key rejected by live Gumroad API', invalid.status === 404 && invalid.body?.success === false, `status=${invalid.status}`);
  label('invalid key shows mismatch error', invalidText.includes("That key doesn't match this product."));
  label('invalid key request increments uses', invalid.increment === 'true');
  label('invalid key is not persisted', (await getLicense(page)) === null);

  if (!LICENSE_KEY) {
    console.log('\nSKIP  live-key activation/offline-grace/deactivation checks');
    console.log('      Set LIFESTUDIO_LICENSE_KEY to a real Gumroad test-purchase key and re-run.');
    console.log(`\n${failures.length ? `${failures.length} FAILED` : 'Preflight checks passed, live-key portion skipped.'}`);
    if (pageErrors.length) console.log('Page errors:', pageErrors);
    process.exitCode = failures.length ? 1 : 0;
  } else {
    console.log(`\n# Live activation (${maskKey(LICENSE_KEY)})`);
    await page.locator('#gate-license-key').fill(LICENSE_KEY);
    const activation = await waitForVerifyResponse(page, () =>
      page.getByRole('button', { name: 'Activate license' }).click(),
    );
    await page.locator('.app-shell').waitFor({ state: 'visible', timeout: 15000 });
    label('real key activates against live Gumroad', activation.status === 200 && activation.body?.success === true, `status=${activation.status}`);
    label('activation sends increment_uses_count=true', activation.increment === 'true');
    const activationUses = activation.body?.uses;
    label('activation response includes uses count', typeof activationUses === 'number', `uses=${activationUses}`);
    label('gate disappears after activation', (await page.locator('.license-screen').count()) === 0);

    const stored = await getLicense(page);
    label('activation stored locally', stored && stored.key === LICENSE_KEY && typeof stored.email === 'string' && stored.email.length > 0 && typeof stored.purchaseId === 'string' && stored.purchaseId.length > 0 && !Number.isNaN(Date.parse(stored.verifiedAt)));

    // Make a real planner edit so the persisted planner payload exists, then use
    // that payload as the baseline for the offline/deactivation checks.
    const marker = `Live-license persistence check ${Date.now()}`;
    await page.locator('.sidebar .nav-item', { hasText: /^Today/ }).click();
    await page.locator('.add-title').fill(marker);
    await page.locator('button.add-submit').click();
    await page.waitForFunction(
      ({ storageKey, text }) => (localStorage.getItem(storageKey) || '').includes(text),
      { storageKey: STORAGE_PLANNER, text: marker },
      { timeout: 10000 },
    );
    const plannerBefore = await page.evaluate((key) => localStorage.getItem(key), STORAGE_PLANNER);
    label('planner edit persists', typeof plannerBefore === 'string' && plannerBefore.includes(marker));
    label('license key is not written into planner data', typeof plannerBefore === 'string' && plannerBefore.length > 0 && !plannerBefore.includes(LICENSE_KEY));

    let card = await openSettings(page);
    let cardText = await card.innerText();
    label('settings shows Licensed', cardText.includes('Licensed'));
    label('settings shows lifetime row', cardText.includes('Lifetime access · Windows, macOS, Android, iOS'));
    label('settings masks the key', cardText.includes(maskKey(LICENSE_KEY)) && !cardText.includes(LICENSE_KEY));
    label('settings shows buyer email', Boolean(stored?.email) && cardText.includes(stored.email));
    label('settings shows last check', cardText.includes('Last checked'));

    console.log('\n# Online re-check');
    const beforeCheck = stored?.verifiedAt;
    await page.waitForTimeout(25);
    const recheck = await waitForVerifyResponse(page, () => card.getByRole('button', { name: 'Check now' }).click());
    await card.locator('.note-box.success', { hasText: 'License checked. Everything is in order.' }).waitFor({ state: 'visible', timeout: 10000 });
    label('manual check succeeds', recheck.status === 200 && recheck.body?.success === true, `status=${recheck.status}`);
    label('re-check sends increment_uses_count=false', recheck.increment === 'false');
    label('re-check does not increment uses', typeof recheck.body?.uses === 'number' && recheck.body.uses === activationUses, `before=${activationUses} after=${recheck.body?.uses}`);
    const afterCheck = (await getLicense(page))?.verifiedAt;
    label('re-check refreshes verifiedAt', !Number.isNaN(Date.parse(afterCheck)) && Date.parse(afterCheck) >= Date.parse(beforeCheck));

    console.log('\n# Offline grace (Gumroad unreachable, local app still loading)');
    await page.route('https://api.gumroad.com/**', (route) => route.abort('failed'));

    await setLicenseVerifiedAt(page, daysAgoISO(13));
    await page.reload({ waitUntil: 'load' });
    await page.locator('.app-shell').waitFor({ state: 'visible', timeout: 10000 });
    label('13 days offline still opens the app', (await page.locator('.license-screen').count()) === 0);
    card = await openSettings(page);
    await card.locator('.note-box.error').waitFor({ state: 'visible', timeout: 15000 });
    const graceText = await card.locator('.note-box.error').innerText();
    label('13 days offline shows still-licensed notice', graceText.includes("You're still licensed on this device"));
    label('13 days offline still shows Licensed', (await card.innerText()).includes('Licensed'));

    await setLicenseVerifiedAt(page, daysAgoISO(15));
    await page.reload({ waitUntil: 'load' });
    await page.locator('.license-screen').waitFor({ state: 'visible', timeout: 10000 });
    await page.locator('.license-expired').waitFor({ state: 'visible', timeout: 10000 });
    const expiredText = await page.locator('.license-expired').innerText();
    label('15 days offline locks the app', (await page.locator('.app-shell').count()) === 0);
    label('15 days offline explains 14-day grace expiry', expiredText.includes('more than 14 days'));
    label('15 days offline keeps planner data', (await page.evaluate((key) => localStorage.getItem(key), STORAGE_PLANNER)) === plannerBefore);

    console.log('\n# Recovery online');
    await page.unroute('https://api.gumroad.com/**');
    const recovery = await waitForVerifyResponse(page, () =>
      page.getByRole('button', { name: 'Check again' }).click(),
    );
    await page.locator('.app-shell').waitFor({ state: 'visible', timeout: 15000 });
    label('online check unlocks after grace expiry', recovery.status === 200 && recovery.body?.success === true && (await page.locator('.license-screen').count()) === 0, `status=${recovery.status}`);
    label('recovery re-check does not increment uses', recovery.increment === 'false' && recovery.body?.uses === activationUses, `before=${activationUses} after=${recovery.body?.uses}`);
    const refreshed = await getLicense(page);
    label('recovery refreshes stored verifiedAt', frozenRecent(refreshed?.verifiedAt));

    console.log('\n# Deactivation');
    card = await openSettings(page);
    await card.getByRole('button', { name: 'Deactivate this device' }).click();
    await card.getByRole('button', { name: 'Tap again to remove from this device' }).click();
    await page.locator('.license-screen').waitFor({ state: 'visible', timeout: 10000 });
    label('deactivation returns to activation gate', (await page.locator('.app-shell').count()) === 0);
    label('deactivation clears stored activation', (await getLicense(page)) === null);
    const plannerAfter = await page.evaluate((key) => localStorage.getItem(key), STORAGE_PLANNER);
    label('deactivation leaves planner data untouched', typeof plannerAfter === 'string' && plannerAfter === plannerBefore);
    label('deactivation leaves key out of planner data', typeof plannerAfter === 'string' && plannerAfter.length > 0 && !plannerAfter.includes(LICENSE_KEY));

    if (REFUNDED_KEY) {
      console.log(`\n# Refunded/revoked key (${maskKey(REFUNDED_KEY)})`);
      await page.locator('#gate-license-key').fill(REFUNDED_KEY);
      const refunded = await waitForVerifyResponse(page, () =>
        page.getByRole('button', { name: 'Activate license' }).click(),
      );
      await page.locator('.note-box.error').waitFor({ state: 'visible', timeout: 10000 });
      const refundedText = await page.locator('.note-box.error').innerText();
      label('refunded/revoked key rejected', refundedText.includes('That license was refunded'), `status=${refunded.status}`);
      label('refunded/revoked key not persisted', (await getLicense(page)) === null);
    } else {
      console.log('\nSKIP  refunded/revoked key check (LIFESTUDIO_REFUNDED_KEY not set)');
    }

    if (pageErrors.length) {
      console.log('\nPage errors observed:');
      for (const error of pageErrors) console.log(`  ${error}`);
    }
    label('no uncaught page errors', pageErrors.length === 0);
    console.log(`\n${failures.length ? `${failures.length} FAILED` : 'ALL PASS'}`);
    process.exitCode = failures.length ? 1 : 0;
  }
} finally {
  await context.close();
  await browser.close();
}

function frozenRecent(iso) {
  const parsed = Date.parse(iso);
  return !Number.isNaN(parsed) && Date.now() - parsed < 5 * 60 * 1000;
}
