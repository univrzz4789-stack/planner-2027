import { useEffect } from 'react';
import { create } from 'zustand';
import { isTauri } from '@/lib/platform';

/**
 * Lifetime license activation via Gumroad's public license API.
 *
 * - The key is verified once on activation, then quietly re-checked when the app
 *   has been offline for a while or on launch once the last check is a day old.
 * - A buyer can stay offline for up to 14 days without being locked out.
 * - Refunded, disputed, or chargebacked purchases are deactivated on the next check.
 * - Everything is stored on this device only; the key is never written into planner
 *   data, backups, or sync rows.
 */
export const OFFLINE_GRACE_DAYS = 14;
const RECHECK_AFTER_MS = 24 * 60 * 60 * 1000;
const GRACE_MS = OFFLINE_GRACE_DAYS * 24 * 60 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 12000;
const STORAGE_KEY = 'planner-license-v1';
const VERIFY_ENDPOINT = 'https://api.gumroad.com/v2/licenses/verify';
const GUMROAD_LIBRARY_URL = 'https://gumroad.com/library';

export interface LicenseActivation {
  key: string;
  email: string;
  purchaseId: string;
  verifiedAt: string;
}

export type LicenseStatus = 'unconfigured' | 'inactive' | 'active' | 'expired';

export function licenseProductId(): string {
  return (import.meta.env.VITE_GUMROAD_PRODUCT_ID ?? '').trim();
}

export function licenseProductPermalink(): string {
  return (import.meta.env.VITE_GUMROAD_PRODUCT_PERMALINK ?? '').trim();
}

export function licenseConfigured(): boolean {
  return Boolean(licenseProductId() || licenseProductPermalink());
}

/** Optional storefront link for "Buy a license" on the activation screen. */
export function gumroadProductUrl(): string {
  return (import.meta.env.VITE_GUMROAD_PRODUCT_URL ?? '').trim();
}

export function gumroadLibraryUrl(): string {
  return GUMROAD_LIBRARY_URL;
}

/** Packaged apps must be activated; the hosted web demo stays open so people can try it. */
export function isLicenseGateRequired(): boolean {
  return licenseConfigured() && isTauri();
}

function readStoredActivation(): LicenseActivation | null {
  if (typeof localStorage === 'undefined') return null;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LicenseActivation> | null;
    if (typeof parsed?.key !== 'string' || !parsed.key.trim()) return null;
    if (typeof parsed.verifiedAt !== 'string' || Number.isNaN(Date.parse(parsed.verifiedAt))) return null;
    return {
      key: parsed.key.trim(),
      email: typeof parsed.email === 'string' ? parsed.email : '',
      purchaseId: typeof parsed.purchaseId === 'string' ? parsed.purchaseId : '',
      verifiedAt: parsed.verifiedAt,
    };
  } catch {
    return null;
  }
}

function writeStoredActivation(activation: LicenseActivation): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(activation));
  } catch {
    /* storage blocked: the activation still lasts for this session */
  }
}

function clearStoredActivation(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* nothing to clean up */
  }
}

function withinGrace(activation: LicenseActivation, now = Date.now()): boolean {
  const verified = Date.parse(activation.verifiedAt);
  return !Number.isNaN(verified) && now - verified <= GRACE_MS;
}

function statusForActivation(activation: LicenseActivation | null): LicenseStatus {
  if (!licenseConfigured()) return 'unconfigured';
  if (!activation) return 'inactive';
  return withinGrace(activation) ? 'active' : 'expired';
}

interface GumroadPurchase {
  id?: string;
  email?: string;
  purchase_email?: string;
  refunded?: boolean;
  chargebacked?: boolean;
  disputed?: boolean;
}

interface GumroadVerifyPayload {
  success?: boolean;
  message?: string;
  uses?: number;
  purchase?: GumroadPurchase;
}

type VerifyOutcome =
  | { kind: 'active'; activation: LicenseActivation }
  | { kind: 'invalid'; refunded: boolean; serverMessage: string }
  | { kind: 'network'; message: string };

async function verifyWithGumroad(key: string, opts: { increment: boolean }): Promise<VerifyOutcome> {
  const params = new URLSearchParams();
  const productId = licenseProductId();
  if (productId) params.set('product_id', productId);
  else params.set('product_permalink', licenseProductPermalink());
  params.set('license_key', key);
  params.set('increment_uses_count', opts.increment ? 'true' : 'false');

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  let response: Response;
  try {
    response = await fetch(VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
      signal: controller.signal,
    });
  } catch {
    return {
      kind: 'network',
      message: "Couldn't reach the license server. Check your connection and try again.",
    };
  } finally {
    window.clearTimeout(timer);
  }

  let payload: GumroadVerifyPayload | null = null;
  try {
    payload = (await response.json()) as GumroadVerifyPayload;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    if (response.status === 429) {
      return { kind: 'network', message: 'Gumroad is limiting license checks right now. Wait a minute and try again.' };
    }
    if (response.status >= 500) {
      return { kind: 'network', message: "Gumroad's license service is having a moment. Try again shortly." };
    }
    return { kind: 'invalid', refunded: false, serverMessage: payload?.message ?? '' };
  }

  if (!payload?.success) {
    return { kind: 'invalid', refunded: false, serverMessage: payload?.message ?? '' };
  }

  const purchase = payload.purchase ?? {};
  if (purchase.refunded || purchase.chargebacked || purchase.disputed) {
    return { kind: 'invalid', refunded: true, serverMessage: '' };
  }

  return {
    kind: 'active',
    activation: {
      key,
      email: purchase.email ?? purchase.purchase_email ?? '',
      purchaseId: purchase.id ?? '',
      verifiedAt: new Date().toISOString(),
    },
  };
}

function activationErrorMessage(outcome: Extract<VerifyOutcome, { kind: 'invalid' }>): string {
  if (outcome.refunded) {
    return "That license was refunded, so it can't be activated. If you think that's a mistake, reply to your Gumroad receipt.";
  }
  return "That key doesn't match this product. Copy the key exactly as it appears in your Gumroad receipt.";
}

function recheckErrorMessage(outcome: Extract<VerifyOutcome, { kind: 'invalid' }>): string {
  if (outcome.refunded) {
    return "This license was refunded, so it is no longer active on this device. If you think that's a mistake, reply to your Gumroad receipt.";
  }
  return 'Your license is no longer valid for this product. Enter your key again, or reply to your Gumroad receipt if you think this is a mistake.';
}

interface LicenseStore {
  configured: boolean;
  activation: LicenseActivation | null;
  status: LicenseStatus;
  checking: boolean;
  error: string;
  notice: string;
  activate: (key: string) => Promise<boolean>;
  recheck: (manual?: boolean) => Promise<void>;
  deactivate: () => void;
  clearError: () => void;
}

const configuredAtLoad = licenseConfigured();
const activationAtLoad = configuredAtLoad ? readStoredActivation() : null;

export const useLicenseStore = create<LicenseStore>()((set, get) => ({
  configured: configuredAtLoad,
  activation: activationAtLoad,
  status: statusForActivation(activationAtLoad),
  checking: false,
  error: '',
  notice: '',

  activate: async (rawKey) => {
    const key = rawKey.trim();
    if (!licenseConfigured()) {
      set({ error: 'License activation is not configured in this build.' });
      return false;
    }
    if (!key) {
      set({ error: 'Enter the license key from your Gumroad receipt.' });
      return false;
    }
    if (get().checking) return false;
    set({ checking: true, error: '', notice: '' });
    const outcome = await verifyWithGumroad(key, { increment: true });
    if (outcome.kind === 'active') {
      writeStoredActivation(outcome.activation);
      set({
        activation: outcome.activation,
        status: 'active',
        checking: false,
        error: '',
        notice: 'License activated. Thank you for supporting the planner.',
      });
      return true;
    }
    set({
      checking: false,
      error: outcome.kind === 'invalid' ? activationErrorMessage(outcome) : outcome.message,
    });
    return false;
  },

  recheck: async (manual = false) => {
    const { activation, checking } = get();
    if (!licenseConfigured() || !activation || checking) return;
    set(manual ? { checking: true, error: '', notice: '' } : { checking: true });
    const outcome = await verifyWithGumroad(activation.key, { increment: false });
    if (outcome.kind === 'active') {
      writeStoredActivation(outcome.activation);
      set({
        activation: outcome.activation,
        status: 'active',
        checking: false,
        error: '',
        notice: manual ? 'License checked. Everything is in order.' : get().notice,
      });
      return;
    }
    if (outcome.kind === 'invalid') {
      clearStoredActivation();
      set({
        activation: null,
        status: 'inactive',
        checking: false,
        notice: '',
        error: recheckErrorMessage(outcome),
      });
      return;
    }
    const stillValid = withinGrace(activation);
    set({
      checking: false,
      status: stillValid ? 'active' : 'expired',
      error: stillValid
        ? "Couldn't reach the license server just now. You're still licensed on this device — we'll try again later."
        : "Couldn't reach the license server. Connect to the internet and try again.",
    });
  },

  deactivate: () => {
    clearStoredActivation();
    set({
      activation: null,
      status: licenseConfigured() ? 'inactive' : 'unconfigured',
      checking: false,
      error: '',
      notice: 'License removed from this device. Your planner data is untouched.',
    });
  },

  clearError: () => {
    if (get().error) set({ error: '' });
  },
}));

/** Kick off a quiet re-check on launch, on reconnect, and when returning to the app. */
export function useLicenseAutoCheck(): void {
  const configured = useLicenseStore((state) => state.configured);
  useEffect(() => {
    if (!configured) return;
    const maybeCheck = () => {
      const state = useLicenseStore.getState();
      if (!state.activation || state.checking) return;
      const age = Date.now() - Date.parse(state.activation.verifiedAt);
      if (age >= RECHECK_AFTER_MS) void state.recheck(false);
    };
    maybeCheck();
    window.addEventListener('focus', maybeCheck);
    window.addEventListener('online', maybeCheck);
    return () => {
      window.removeEventListener('focus', maybeCheck);
      window.removeEventListener('online', maybeCheck);
    };
  }, [configured]);
}
