import { db, now, uid } from '../db/db';
import type { AssistantMessage } from '../ai/assistant';
import type { AssistantDocument, AssistantGoal } from '../ai/assistantDocument';

/**
 * Conversas do assistente bíblico, guardadas no aparelho.
 *
 * Ficam na tabela `assistantConversations`, sem limite de quantidade (até a
 * v9 ficavam numa chave de `settings` com teto de 40, e as antigas sumiam).
 * Vão no backup, na parte "Assistente bíblico".
 */

export interface AssistantConversation {
  id: string;
  title: string;
  messages: AssistantMessage[];
  /** Ausente nas conversas anteriores ao documento: valem como pergunta livre. */
  goal?: AssistantGoal;
  /** O estudo, a mensagem ou o resumo montado a partir da conversa. */
  document?: AssistantDocument;
  createdAt: number;
  updatedAt: number;
}

export async function listConversations(): Promise<AssistantConversation[]> {
  return db.assistantConversations.orderBy('updatedAt').reverse().toArray();
}

/**
 * Junta conversas vindas de um backup às do aparelho, sem apagar nenhuma.
 * Quando a mesma conversa existe dos dois lados, fica a mais recente.
 * Devolve quantas foram gravadas.
 */
export async function mergeConversations(rows: unknown[]): Promise<number> {
  const incoming = rows.filter((r): r is AssistantConversation =>
    !!r && typeof r === 'object' && typeof (r as AssistantConversation).id === 'string'
    && Array.isArray((r as AssistantConversation).messages));
  if (!incoming.length) return 0;
  const local = await db.assistantConversations.bulkGet(incoming.map((c) => c.id));
  const take = incoming.filter((c, i) => !local[i] || (c.updatedAt ?? 0) > (local[i]!.updatedAt ?? 0));
  if (take.length) await db.assistantConversations.bulkPut(take);
  return take.length;
}

export function newConversation(): AssistantConversation {
  const t = now();
  return { id: uid(), title: '', messages: [], createdAt: t, updatedAt: t };
}

/** Título curto a partir do primeiro pedido. */
export function conversationTitle(text: string): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > 70 ? `${clean.slice(0, 67)}…` : clean;
}

export async function saveConversation(conv: AssistantConversation): Promise<void> {
  await db.assistantConversations.put({ ...conv, updatedAt: now() });
}

export async function removeConversation(id: string): Promise<void> {
  await db.assistantConversations.delete(id);
}
