/**
 * Conversa com o servidor da sincronização (Supabase), direto pela API REST —
 * sem a biblioteca deles, que pesaria no app para meia dúzia de chamadas.
 *
 * A chave abaixo é a publicável: ela só identifica o projeto e vale para
 * qualquer visitante. Quem protege os dados são as regras do banco: cada
 * conta lê e grava somente as próprias linhas e a própria pasta de arquivos.
 */

export const SYNC_URL = 'https://tklvhvbucoqaakellwln.supabase.co';
const PUBLIC_KEY = 'sb_publishable_lsOL9L5onfogCbXMBV3SDg_MmwHFcTM';
const BUCKET = 'farol-arquivos';
const SESSION_KEY = 'hub-bible:sync:session';

export interface SyncSession {
  accessToken: string;
  refreshToken: string;
  /** Em milissegundos. */
  expiresAt: number;
  userId: string;
  email: string;
}

export class SyncError extends Error {
  constructor(message: string, readonly status = 0) {
    super(message);
  }
}

/* ------------------------------- sessão ------------------------------- */

export function loadSession(): SyncSession | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const s = raw ? (JSON.parse(raw) as SyncSession) : null;
    return s?.accessToken && s.userId ? s : null;
  } catch {
    return null;
  }
}

function saveSession(s: SyncSession | null) {
  try {
    if (s) localStorage.setItem(SESSION_KEY, JSON.stringify(s));
    else localStorage.removeItem(SESSION_KEY);
  } catch {
    /* sem armazenamento: a sessão dura só esta aba */
  }
}

/** Mensagens do servidor em português, do jeito que o usuário entende. */
function explain(status: number, body: Record<string, unknown>): string {
  const code = String(body.error_code ?? body.code ?? body.error ?? '');
  const msg = String(body.msg ?? body.message ?? body.error_description ?? '');
  if (code === 'invalid_credentials' || /invalid login/i.test(msg)) return 'E-mail ou senha incorretos.';
  if (code === 'email_not_confirmed' || /not confirmed/i.test(msg))
    return 'Este e-mail ainda não foi confirmado. Abra a mensagem de confirmação que chegou no seu e-mail e depois entre de novo.';
  if (code === 'user_already_exists' || /already registered/i.test(msg)) return 'Já existe uma conta com este e-mail. Use “Entrar”.';
  if (code === 'weak_password' || /password should be/i.test(msg)) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (code === 'email_address_invalid' || /invalid.*email|email.*invalid/i.test(msg)) return 'Este e-mail não parece válido.';
  if (code === 'over_email_send_rate_limit' || code === 'over_request_rate_limit' || status === 429)
    return 'Muitas tentativas em pouco tempo. Espere alguns minutos e tente de novo.';
  if (code === 'signup_disabled') return 'A criação de contas está desligada no servidor.';
  if (status === 401 || status === 403) return 'A sessão expirou. Entre de novo.';
  return msg || `O servidor respondeu com erro (${status}).`;
}

async function call(path: string, init: RequestInit & { token?: string } = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  headers.set('apikey', PUBLIC_KEY);
  if (init.token) headers.set('Authorization', `Bearer ${init.token}`);
  if (init.body && typeof init.body === 'string' && !headers.has('Content-Type')) headers.set('Content-Type', 'application/json');
  try {
    return await fetch(`${SYNC_URL}${path}`, { ...init, headers });
  } catch {
    throw new SyncError('Sem conexão com a internet. A sincronização tenta de novo quando a rede voltar.');
  }
}

async function json<T>(res: Response): Promise<T> {
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    /* corpo que não é JSON */
  }
  if (!res.ok) throw new SyncError(explain(res.status, body), res.status);
  return body as T;
}

interface AuthReply {
  access_token?: string;
  refresh_token?: string;
  expires_in?: number;
  user?: { id: string; email?: string };
  id?: string;
}

function toSession(r: AuthReply, fallbackEmail: string): SyncSession | null {
  if (!r.access_token || !r.refresh_token || !r.user) return null;
  return {
    accessToken: r.access_token,
    refreshToken: r.refresh_token,
    expiresAt: Date.now() + (r.expires_in ?? 3600) * 1000,
    userId: r.user.id,
    email: r.user.email ?? fallbackEmail,
  };
}

export async function signIn(email: string, password: string): Promise<SyncSession> {
  const r = await json<AuthReply>(
    await call('/auth/v1/token?grant_type=password', { method: 'POST', body: JSON.stringify({ email, password }) }),
  );
  const s = toSession(r, email);
  if (!s) throw new SyncError('O servidor não devolveu a sessão. Tente de novo.');
  saveSession(s);
  return s;
}

/** Cria a conta. Sem sessão na volta, o servidor pede a confirmação do e-mail. */
export async function signUp(email: string, password: string): Promise<SyncSession | null> {
  const r = await json<AuthReply>(await call('/auth/v1/signup', { method: 'POST', body: JSON.stringify({ email, password }) }));
  const s = toSession(r, email);
  if (s) saveSession(s);
  return s;
}

export async function signOut(): Promise<void> {
  const s = loadSession();
  saveSession(null);
  if (s) await call('/auth/v1/logout', { method: 'POST', token: s.accessToken }).catch(() => undefined);
}

/** Sessão válida, renovada quando falta pouco para vencer. */
export async function activeSession(): Promise<SyncSession | null> {
  const s = loadSession();
  if (!s) return null;
  if (s.expiresAt - Date.now() > 60_000) return s;
  const res = await call('/auth/v1/token?grant_type=refresh_token', {
    method: 'POST',
    body: JSON.stringify({ refresh_token: s.refreshToken }),
  });
  if (res.status === 400 || res.status === 401) {
    // renovação recusada (senha trocada, conta apagada): sai da conta
    saveSession(null);
    throw new SyncError('A sessão expirou. Entre de novo.', res.status);
  }
  const next = toSession(await json<AuthReply>(res), s.email);
  if (!next) throw new SyncError('Não foi possível renovar a sessão.');
  saveSession(next);
  return next;
}

/* ------------------------------- dados ------------------------------- */

export interface RemoteRow {
  tbl: string;
  id: string;
  data: Record<string, unknown> | null;
  updated_at: number;
  deleted: boolean;
  server_seq: number;
}

export interface PushRow {
  tbl: string;
  id: string;
  data: unknown;
  updated_at: number;
  deleted: boolean;
}

export async function pushRows(s: SyncSession, rows: PushRow[]): Promise<number> {
  return json<number>(
    await call('/rest/v1/rpc/farol_push', { method: 'POST', token: s.accessToken, body: JSON.stringify({ rows }) }),
  );
}

export async function pullRows(s: SyncSession, afterSeq: number, limit = 200): Promise<RemoteRow[]> {
  const q = `select=tbl,id,data,updated_at,deleted,server_seq&server_seq=gt.${afterSeq}&order=server_seq.asc&limit=${limit}`;
  return json<RemoteRow[]>(await call(`/rest/v1/farol_sync?${q}`, { token: s.accessToken }));
}

/* ------------------------------ arquivos ------------------------------ */

/** Nome do arquivo no servidor: a pasta da conta e o id (só letras, números, _ . -). */
const objectPath = (s: SyncSession, id: string) => `${s.userId}/${id.replace(/[^\w.-]/g, '_')}`;

export async function uploadFile(s: SyncSession, id: string, blob: Blob): Promise<void> {
  const res = await call(`/storage/v1/object/${BUCKET}/${objectPath(s, id)}`, {
    method: 'POST',
    token: s.accessToken,
    headers: { 'x-upsert': 'true', 'Content-Type': blob.type || 'application/octet-stream' },
    body: blob,
  });
  await json(res);
}

export async function downloadFile(s: SyncSession, id: string): Promise<Blob> {
  const res = await call(`/storage/v1/object/authenticated/${BUCKET}/${objectPath(s, id)}`, { token: s.accessToken });
  if (!res.ok) await json(res);
  return res.blob();
}

export async function removeFile(s: SyncSession, id: string): Promise<void> {
  const res = await call(`/storage/v1/object/${BUCKET}`, {
    method: 'DELETE',
    token: s.accessToken,
    body: JSON.stringify({ prefixes: [objectPath(s, id)] }),
  });
  await json(res);
}
