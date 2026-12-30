import { useEffect } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { PlannerData } from '@/types';
import { usePlannerStore } from '@/store';
import { isPlannerShape } from '@/lib/validate';

/**
 * Phone + laptop sync via Supabase.
 * One private JSON row per account in `planner2027_states`.
 * No calendar sync and no third-party calendar access anywhere in this app.
 */
const TABLE = 'planner2027_states';

export const SYNC_SQL = `-- Planner 2027 · phone + laptop sync
-- Run once in Supabase -> SQL Editor -> New query.

create table if not exists public.${TABLE} (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.${TABLE} enable row level security;

grant select, insert, update, delete on public.${TABLE} to authenticated;
grant select, insert, update, delete on public.${TABLE} to service_role;
revoke all on public.${TABLE} from anon;

drop policy if exists "own row read" on public.${TABLE};
create policy "own row read" on public.${TABLE} for select
  using ((select auth.uid()) = user_id);
drop policy if exists "own row insert" on public.${TABLE};
create policy "own row insert" on public.${TABLE} for insert
  with check ((select auth.uid()) = user_id);
drop policy if exists "own row update" on public.${TABLE};
create policy "own row update" on public.${TABLE} for update
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
drop policy if exists "own row delete" on public.${TABLE};
create policy "own row delete" on public.${TABLE} for delete
  using ((select auth.uid()) = user_id);

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = '${TABLE}'
  ) then
    alter publication supabase_realtime add table public.${TABLE};
  end if;
end $$;`;

let cachedClient: SupabaseClient | null = null;

export function syncConfig(): { url: string; anonKey: string } | null {
  const url = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
  const anonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();
  if (!url || !anonKey) return null;
  return { url, anonKey };
}

function getClient(): SupabaseClient | null {
  const cfg = syncConfig();
  if (!cfg) return null;
  if (!cachedClient) {
    cachedClient = createClient(cfg.url, cfg.anonKey, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      realtime: { params: { eventsPerSecond: 4 } },
    });
  }
  return cachedClient;
}

function normalizeEmail(email: string): string {
  const trimmed = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) throw new Error('Enter a valid email address.');
  return trimmed;
}

/** Send a one-time sign-in code (6–10 digits, per Supabase OTP length). Works in browsers and packaged apps. */
export async function sendEmailCode(email: string): Promise<void> {
  const client = getClient();
  if (!client) throw new Error('Sync is not configured in this build yet.');
  const { error } = await client.auth.signInWithOtp({
    email: normalizeEmail(email),
    options: { shouldCreateUser: true },
  });
  if (error) throw new Error(error.message);
}

/** Finish sign-in with the emailed code. A successful verify starts the sync session. */
export async function verifyEmailCode(email: string, code: string): Promise<void> {
  const client = getClient();
  if (!client) throw new Error('Sync is not configured in this build yet.');
  const token = code.replace(/\s+/g, '');
  if (!/^\d{6,10}$/.test(token)) throw new Error('Enter the numeric code from the email.');
  const { error } = await client.auth.verifyOtp({
    email: normalizeEmail(email),
    token,
    type: 'email',
  });
  if (error) throw new Error(error.message);
}

/** Web-only convenience: email a one-tap sign-in link instead of a code. */
export async function sendMagicLink(email: string): Promise<void> {
  const client = getClient();
  if (!client) throw new Error('Sync is not configured in this build yet.');
  const { error } = await client.auth.signInWithOtp({
    email: normalizeEmail(email),
    options: {
      emailRedirectTo: `${window.location.origin}${window.location.pathname}`,
      shouldCreateUser: true,
    },
  });
  if (error) throw new Error(error.message);
}

let signOutHandler: (() => Promise<void>) | null = null;
let syncNowHandler: (() => Promise<void>) | null = null;

export async function signOutSync(): Promise<void> {
  await signOutHandler?.();
}

export async function syncNow(): Promise<void> {
  await syncNowHandler?.();
}

function remoteWins(local: PlannerData, remote: PlannerData): boolean {
  return remote.meta.updatedAt > local.meta.updatedAt;
}

export function useSyncEngine(): void {
  useEffect(() => {
    const client = getClient();
    const setSync = usePlannerStore.getState().setSync;
    if (!client) {
      setSync({ configured: false, status: 'local', error: '' });
      return;
    }

    let disposed = false;
    let userId = '';
    let generation = 0;
    let pushTimer: number | null = null;
    let pushing = false;
    let pendingPush = false;
    let channel: { unsubscribe: () => Promise<'ok'> } | null = null;
    let storeUnsub: (() => void) | null = null;
    let authUnsub: { unsubscribe: () => void } | null = null;

    setSync({ configured: true, status: 'signed-out', error: '' });

    const push = async (silent = false): Promise<boolean> => {
      if (!userId || disposed || pushing) {
        if (pushing) pendingPush = true;
        return false;
      }
      pushing = true;
      if (!silent) setSync({ status: 'syncing' });
      try {
        const data = usePlannerStore.getState().data;
        const { error } = await client
          .from(TABLE)
          .upsert({ user_id: userId, data, updated_at: data.meta.updatedAt }, { onConflict: 'user_id' });
        if (error) throw error;
        if (!disposed) setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: '' });
        return true;
      } catch (error) {
        if (!disposed) {
          setSync({
            status: 'error',
            error: error instanceof Error ? error.message : 'Sync failed.',
          });
        }
        return false;
      } finally {
        pushing = false;
        if (pendingPush && !disposed && userId) {
          pendingPush = false;
          window.setTimeout(() => { if (!disposed && userId) void push(true); }, 300);
        }
      }
    };

    /**
     * Pull the account's row. With `adoptFresh`, a browser whose planner has never been
     * edited (still sample or blank data) takes the remote copy regardless of timestamps,
     * so signing in on a new device never overwrites real work with starter data.
     */
    const pullOnce = async (adoptFresh = false): Promise<boolean> => {
      const { data: row, error } = await client
        .from(TABLE)
        .select('data, updated_at')
        .eq('user_id', userId)
        .maybeSingle();
      if (error) throw error;
      const remote = (row as { data?: unknown } | null)?.data;
      if (!isPlannerShape(remote)) return false;
      const local = usePlannerStore.getState();
      if ((adoptFresh && !local.touched) || remoteWins(local.data, remote)) {
        local.replaceData(remote);
        return true;
      }
      return false;
    };

    const stop = () => {
      if (pushTimer) window.clearTimeout(pushTimer);
      pushTimer = null;
      storeUnsub?.();
      storeUnsub = null;
      void channel?.unsubscribe();
      channel = null;
    };

    const startSession = async (uid: string, email: string, gen: number) => {
      stop();
      userId = uid;
      setSync({ configured: true, status: 'syncing', email, error: '' });

      signOutHandler = async () => { await client.auth.signOut(); };
      syncNowHandler = async () => {
        if (disposed || gen !== generation) return;
        const applied = await pullOnce();
        if (applied) {
          setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: '' });
          return;
        }
        await push(false);
      };

      try {
        const applied = await pullOnce(true);
        if (disposed || gen !== generation) return;
        if (!applied) await push(true);
      } catch (error) {
        if (!disposed && gen === generation) {
          setSync({ status: 'error', error: error instanceof Error ? error.message : 'Sync failed.' });
        }
        return;
      }
      if (disposed || gen !== generation) return;
      setSync({ status: 'synced', lastSyncedAt: new Date().toISOString() });

      const ch = client
        .channel(`planner2027-${uid}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: TABLE, filter: `user_id=eq.${uid}` },
          (payload) => {
            if (disposed || gen !== generation) return;
            const next = (payload.new as { data?: unknown } | null)?.data;
            if (!isPlannerShape(next)) return;
            const local = usePlannerStore.getState().data;
            if (remoteWins(local, next)) {
              usePlannerStore.getState().replaceData(next);
              setSync({ status: 'synced', lastSyncedAt: new Date().toISOString(), error: '' });
            }
          },
        );
      channel = ch.subscribe() as unknown as { unsubscribe: () => Promise<'ok'> };

      storeUnsub = usePlannerStore.subscribe((state, prev) => {
        if (state.data === prev.data) return;
        // Pulls and realtime applies keep the remote timestamp; only local edits bump it.
        if (state.data.meta.updatedAt === prev.data.meta.updatedAt) return;
        if (disposed || gen !== generation || !userId) return;
        if (pushTimer) window.clearTimeout(pushTimer);
        pushTimer = window.setTimeout(() => {
          pushTimer = null;
          if (!disposed && userId) void push(true);
        }, 900);
      });
    };

    const clearSession = () => {
      generation += 1;
      stop();
      userId = '';
      signOutHandler = null;
      syncNowHandler = null;
      setSync({ configured: true, status: 'signed-out', email: '', error: '' });
    };

    const boot = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (disposed) return;
        if (error) throw error;
        if (data.session?.user && userId !== data.session.user.id) {
          generation += 1;
          void startSession(data.session.user.id, data.session.user.email ?? '', generation);
        }
      } catch (error) {
        if (!disposed) setSync({ status: 'error', error: error instanceof Error ? error.message : 'Sync failed.' });
      }
      const { data: authData } = client.auth.onAuthStateChange((event, session) => {
        if (disposed) return;
        if (event === 'SIGNED_OUT' || !session?.user) {
          clearSession();
          return;
        }
        if (userId === session.user.id) return;
        generation += 1;
        void startSession(session.user.id, session.user.email ?? '', generation);
      });
      authUnsub = authData.subscription;
    };
    void boot();

    return () => {
      disposed = true;
      generation += 1;
      stop();
      authUnsub?.unsubscribe();
      signOutHandler = null;
      syncNowHandler = null;
    };
  }, []);
}
