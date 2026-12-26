/**
 * Sincronização entre os aparelhos do mesmo usuário (pedido do dono: a Bíblia
 * do tablet com os mesmos arquivos no notebook e no celular).
 *
 * É opcional: sem entrar na conta, nada sai do aparelho, como sempre foi. Com
 * a conta, cada mudança local entra numa fila (as "pendências", guardadas no
 * localStorage) pelos ganchos do Dexie; a fila sobe para o servidor e, na
 * volta, desce o que os outros aparelhos mudaram. Em conflito, vale a versão
 * mudada por último. Apagar também sincroniza: o servidor guarda a marca de
 * apagado no lugar do registro.
 *
 * O texto bíblico (`books`) nunca sobe: as traduções protegidas são
 * importadas pelo próprio usuário e não podem ir para servidor nenhum. As
 * chaves de IA e os ajustes do aparelho também ficam só nele. Da tabela de
 * ajustes, só a base doutrinária sincroniza (pedido do dono: os livros
 * transformados em guias chegam sozinhos aos outros aparelhos). As apostilas do
 * Rhema e da Escola sincronizam (decisão do dono), na área privada da conta.
 */

import { db } from '../db/db';
import * as api from './supabase';
import { DOCTRINAL_PACK_KEY } from '../bible/doctrinalPack';

export const SYNCABLE_TABLES = [
  'favorites',
  'highlights',
  'notes',
  'sermons',
  'studies',
  'devotionals',
  'libraryDocs',
  'plans',
  'attachments',
  'docMarks',
] as const;

/** Das chaves de `settings`, as que sincronizam; o resto é do aparelho (chaves de IA, tema). */
const SYNCABLE_SETTINGS = new Set<string>([DOCTRINAL_PACK_KEY]);

export type SyncTable = (typeof SYNCABLE_TABLES)[number] | 'settings';
const isSyncTable = (t: string): t is SyncTable => t === 'settings' || (SYNCABLE_TABLES as readonly string[]).includes(t);

/* ------------------------------ estado ------------------------------ */

export interface SyncStatus {
  /** E-mail da conta conectada; `null` quando a sincronização está desligada. */
  email: string | null;
  state: 'off' | 'idle' | 'syncing' | 'error';
  lastAt: number | null;
  error: string | null;
  pending: number;
}

const LAST_KEY = 'hub-bible:sync:last';
const OUTBOX_KEY = 'hub-bible:sync:outbox';
const seqKey = (userId: string) => `hub-bible:sync:seq:${userId}`;

const readLs = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const writeLs = (key: string, value: string | null) => {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {
    /* armazenamento cheio ou bloqueado: a fila fica só na memória */
  }
};

type Outbox = Record<string, number>;
let outbox: Outbox = (() => {
  try {
    return JSON.parse(readLs(OUTBOX_KEY) ?? '{}') as Outbox;
  } catch {
    return {};
  }
})();
const saveOutbox = () => writeLs(OUTBOX_KEY, JSON.stringify(outbox));

let session = api.loadSession();
let status: SyncStatus = {
  email: session?.email ?? null,
  state: session ? 'idle' : 'off',
  lastAt: Number(readLs(LAST_KEY)) || null,
  error: null,
  pending: Object.keys(outbox).length,
};
const listeners = new Set<() => void>();

function setStatus(patch: Partial<SyncStatus>) {
  status = { ...status, pending: Object.keys(outbox).length, ...patch };
  listeners.forEach((l) => l());
}

export const getSyncStatus = (): SyncStatus => status;
export function subscribeSync(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
export const isSyncEnabled = (): boolean => !!session;

/* ------------------------- fila de pendências ------------------------- */

/** Marca posta na transação que aplica o que veio do servidor: não volta para a fila. */
const REMOTE = '__farolRemote';
const outboxKey = (tbl: string, id: string) => `${tbl}:${id}`;

function mark(tbl: string, id: unknown, at = Date.now()) {
  if (!session || typeof id !== 'string' || !id) return;
  outbox[outboxKey(tbl, id)] = at;
  saveOutbox();
  scheduleSync();
}

let hooksInstalled = false;
function installHooks() {
  if (hooksInstalled) return;
  hooksInstalled = true;
  for (const name of SYNCABLE_TABLES) {
    const table = db.table(name);
    const remote = (tx: unknown) => !!(tx as Record<string, unknown> | undefined)?.[REMOTE];
    table.hook('creating', (key, obj, tx) => {
      if (!remote(tx)) mark(name, key ?? (obj as { id?: string }).id);
    });
    table.hook('updating', (_mods, key, _obj, tx) => {
      if (!remote(tx)) mark(name, key);
    });
    table.hook('deleting', (key, _obj, tx) => {
      if (!remote(tx)) mark(name, key);
    });
  }
  const settings = db.table('settings');
  const remote = (tx: unknown) => !!(tx as Record<string, unknown> | undefined)?.[REMOTE];
  const markSetting = (key: unknown, tx: unknown) => {
    if (!remote(tx) && typeof key === 'string' && SYNCABLE_SETTINGS.has(key)) mark('settings', key);
  };
  settings.hook('creating', (key, obj, tx) => markSetting(key ?? (obj as { key?: string }).key, tx));
  settings.hook('updating', (_mods, key, _obj, tx) => markSetting(key, tx));
  settings.hook('deleting', (key, _obj, tx) => markSetting(key, tx));
}

/** Ao entrar na conta: tudo o que já existe no aparelho vai para a fila, com a data da última mudança de cada um. */
async function enqueueAll() {
  for (const name of SYNCABLE_TABLES) {
    const rows = (await db.table(name).toArray()) as Array<{ id: string; updatedAt?: number; createdAt?: number }>;
    for (const row of rows) {
      const key = outboxKey(name, row.id);
      outbox[key] = Math.max(outbox[key] ?? 0, row.updatedAt ?? row.createdAt ?? 1);
    }
  }
  for (const k of SYNCABLE_SETTINGS) {
    const row = (await db.settings.get(k)) as { updatedAt?: number } | undefined;
    if (row) outbox[outboxKey('settings', k)] = Math.max(outbox[outboxKey('settings', k)] ?? 0, row.updatedAt ?? 1);
  }
  saveOutbox();
}

/* ------------------------------ envio ------------------------------ */

/** Lotes de até ~1,5 MB e 100 registros, para não esbarrar no limite do servidor. */
const BATCH_BYTES = 1_500_000;
const BATCH_ROWS = 100;

async function pushPending(s: api.SyncSession) {
  const entries = Object.entries(outbox);
  let batch: api.PushRow[] = [];
  let batchKeys: Array<[string, number]> = [];
  let bytes = 0;

  const flush = async () => {
    if (!batch.length) return;
    await api.pushRows(s, batch);
    for (const [key, at] of batchKeys) if (outbox[key] === at) delete outbox[key];
    saveOutbox();
    setStatus({});
    batch = [];
    batchKeys = [];
    bytes = 0;
  };

  for (const [key, at] of entries) {
    const cut = key.indexOf(':');
    const tbl = key.slice(0, cut);
    const id = key.slice(cut + 1);
    if (!isSyncTable(tbl) || (tbl === 'settings' && !SYNCABLE_SETTINGS.has(id))) {
      delete outbox[key];
      continue;
    }
    const row = (await db.table(tbl).get(id)) as (Record<string, unknown> & { updatedAt?: number }) | undefined;
    let push: api.PushRow;
    if (!row) {
      push = { tbl, id, data: null, updated_at: at, deleted: true };
      if (tbl === 'attachments') await api.removeFile(s, id).catch(() => undefined);
    } else if (tbl === 'attachments') {
      // o arquivo vai para a pasta privada; a linha leva só os dados dele
      const { blob, ...meta } = row as Record<string, unknown> & { blob: Blob };
      await api.uploadFile(s, id, blob);
      push = { tbl, id, data: meta, updated_at: at, deleted: false };
    } else {
      push = { tbl, id, data: row, updated_at: Math.max(at, row.updatedAt ?? 0), deleted: false };
    }
    const size = JSON.stringify(push).length;
    if (batch.length && (bytes + size > BATCH_BYTES || batch.length >= BATCH_ROWS)) await flush();
    batch.push(push);
    batchKeys.push([key, at]);
    bytes += size;
  }
  await flush();
}

/* ----------------------------- recebimento ----------------------------- */

const APPLIED_EVENT = 'farol:sync-applied';

async function applyRows(s: api.SyncSession, rows: api.RemoteRow[]): Promise<number> {
  let applied = 0;
  const byTable = new Map<SyncTable, api.RemoteRow[]>();
  for (const r of rows) if (isSyncTable(r.tbl) && (r.tbl !== 'settings' || SYNCABLE_SETTINGS.has(r.id))) byTable.set(r.tbl, [...(byTable.get(r.tbl) ?? []), r]);

  for (const [tbl, list] of byTable) {
    const table = db.table(tbl);
    // o que vale aplicar, decidido antes (baixar arquivo não cabe dentro da transação)
    const puts: Record<string, unknown>[] = [];
    const deletes: string[] = [];
    for (const r of list) {
      const local = (await table.get(r.id)) as { updatedAt?: number; createdAt?: number } | undefined;
      const pendingAt = outbox[outboxKey(tbl, r.id)] ?? 0;
      const localAt = Math.max(pendingAt, local ? local.updatedAt ?? local.createdAt ?? 0 : 0);
      if ((local || pendingAt) && r.updated_at <= localAt) continue;
      if (r.deleted) {
        if (local) deletes.push(r.id);
      } else if (r.data) {
        if (tbl === 'attachments') {
          if (local) continue; // arquivo não muda depois de guardado
          try {
            puts.push({ ...r.data, blob: await api.downloadFile(s, r.id) });
          } catch (e) {
            // sem rede: para aqui e tenta de novo na próxima rodada, sem pular o arquivo
            if (e instanceof api.SyncError && e.status === 0) throw e;
            continue; // o arquivo sumiu do servidor: fica só a falta dele
          }
        } else puts.push(r.data);
      }
      delete outbox[outboxKey(tbl, r.id)];
    }
    if (!puts.length && !deletes.length) continue;
    await db.transaction('rw', table, async (tx) => {
      (tx as unknown as Record<string, unknown>)[REMOTE] = true;
      if (puts.length) await table.bulkPut(puts);
      if (deletes.length) await table.bulkDelete(deletes);
    });
    applied += puts.length + deletes.length;
  }
  saveOutbox();
  return applied;
}

async function pullAll(s: api.SyncSession): Promise<number> {
  let seq = Number(readLs(seqKey(s.userId))) || 0;
  let applied = 0;
  for (;;) {
    const rows = await api.pullRows(s, seq);
    if (!rows.length) break;
    applied += await applyRows(s, rows);
    seq = rows[rows.length - 1].server_seq;
    writeLs(seqKey(s.userId), String(seq));
    if (rows.length < 200) break;
  }
  return applied;
}

/* ------------------------------ ciclo ------------------------------ */

let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;

export function scheduleSync(delay = 3000) {
  if (!session) return;
  clearTimeout(timer);
  timer = setTimeout(() => void runSync(), delay);
}

/** Envia as pendências e recebe o que mudou nos outros aparelhos. */
export function runSync(): Promise<void> {
  if (running) {
    again = true;
    return running;
  }
  running = (async () => {
    try {
      const s = await api.activeSession();
      session = s;
      if (!s) {
        setStatus({ email: null, state: 'off' });
        return;
      }
      setStatus({ email: s.email, state: 'syncing', error: null });
      await pushPending(s);
      const applied = await pullAll(s);
      const lastAt = Date.now();
      writeLs(LAST_KEY, String(lastAt));
      setStatus({ state: 'idle', lastAt });
      if (applied) window.dispatchEvent(new CustomEvent(APPLIED_EVENT, { detail: applied }));
    } catch (e) {
      session = api.loadSession();
      setStatus({
        email: session?.email ?? null,
        state: session ? 'error' : 'off',
        error: e instanceof Error ? e.message : 'Falha na sincronização.',
      });
    }
  })().finally(() => {
    running = null;
    if (again) {
      again = false;
      scheduleSync(500);
    }
  });
  return running;
}

/* ------------------------------ conta ------------------------------ */

async function afterLogin(s: api.SyncSession) {
  session = s;
  // conta nova neste aparelho: recebe tudo do começo e manda tudo o que tem
  writeLs(seqKey(s.userId), '0');
  await enqueueAll();
  setStatus({ email: s.email, state: 'idle', error: null });
  await runSync();
}

export async function signInSync(email: string, password: string): Promise<void> {
  await afterLogin(await api.signIn(email.trim(), password));
}

/** Cria a conta. Devolve `false` quando o servidor pede a confirmação do e-mail antes de entrar. */
export async function signUpSync(email: string, password: string): Promise<boolean> {
  const s = await api.signUp(email.trim(), password);
  if (!s) return false;
  await afterLogin(s);
  return true;
}

/** Sai da conta. O que está no aparelho continua nele. */
export async function signOutSync(): Promise<void> {
  clearTimeout(timer);
  await api.signOut();
  session = null;
  outbox = {};
  saveOutbox();
  setStatus({ email: null, state: 'off', error: null });
}

/** Chamado uma vez na abertura do app. */
export function startSync() {
  installHooks();
  if (typeof window === 'undefined') return;
  window.addEventListener('online', () => scheduleSync(1000));
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && Date.now() - (status.lastAt ?? 0) > 60_000) scheduleSync(500);
  });
  // de tempos em tempos, com o app aberto, busca o que mudou nos outros aparelhos
  setInterval(() => {
    if (document.visibilityState === 'visible') scheduleSync(0);
  }, 5 * 60_000);
  if (session) {
    void queueSettingsOnce().finally(() => scheduleSync(1500));
  }
}

/**
 * Quem já estava na conta antes de a base sincronizar não passa de novo pelo
 * login: a base que já está no aparelho entra na fila uma vez, aqui.
 */
const SETTINGS_QUEUED_KEY = 'hub-bible:sync:settings-v1';
async function queueSettingsOnce() {
  if (readLs(SETTINGS_QUEUED_KEY)) return;
  for (const k of SYNCABLE_SETTINGS) {
    const row = (await db.settings.get(k).catch(() => undefined)) as { updatedAt?: number } | undefined;
    if (row) outbox[outboxKey('settings', k)] = Math.max(outbox[outboxKey('settings', k)] ?? 0, row.updatedAt ?? 1);
  }
  saveOutbox();
  writeLs(SETTINGS_QUEUED_KEY, '1');
}

export const SYNC_APPLIED_EVENT = APPLIED_EVENT;
