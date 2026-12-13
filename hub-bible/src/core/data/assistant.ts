import { db, now, uid } from '../db/db';
import type { AssistantMessage } from '../ai/assistant';
import type { AssistantDocument, AssistantGoal } from '../ai/assistantDocument';

/**
 * Conversas do assistente bíblico, guardadas no aparelho.
 *
 * Ficam na tabela `assistantConversations`, sem limite de quantidade (até a
 * v9 ficavam numa chave de `settings` com teto de 40, e as antigas sumiam).
 * Não entram no backup: o que o pregador quer guardar de vez ele salva como
 * anotação, e a anotação vai no backup.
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
