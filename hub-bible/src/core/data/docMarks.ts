import { db, now, uid } from '../db/db';
import type { DocMark, DocMarkColor } from '../db/types';

/** Marca-texto das mensagens em HTML: as marcas ficam fora do arquivo. */

export const DOC_MARK_COLORS: DocMarkColor[] = ['amarelo', 'verde', 'azul', 'rosa'];

const isColor = (c: unknown): c is DocMarkColor => DOC_MARK_COLORS.includes(c as DocMarkColor);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export async function listDocMarks(attachmentId: string): Promise<DocMark[]> {
  const rows = await db.docMarks.where('attachmentId').equals(attachmentId).toArray();
  return rows.sort((a, b) => a.createdAt - b.createdAt);
}

/**
 * Guarda uma marca vinda da mensagem. Os dados chegam de dentro do quadro da
 * mensagem, então tudo é conferido e cortado antes de ir para o banco.
 */
export async function addDocMark(attachmentId: string, raw: Record<string, unknown>): Promise<DocMark | null> {
  const quote = text(raw.quote, 4000);
  if (!quote.trim() || !isColor(raw.color)) return null;
  const id = typeof raw.id === 'string' && /^[a-z0-9]{6,40}$/i.test(raw.id) ? raw.id : uid('mk');
  const t = now();
  const row: DocMark = {
    id,
    attachmentId,
    quote,
    prefix: text(raw.prefix, 64),
    suffix: text(raw.suffix, 64),
    start: typeof raw.start === 'number' && Number.isFinite(raw.start) ? Math.max(0, Math.floor(raw.start)) : 0,
    color: raw.color,
    createdAt: t,
    updatedAt: t,
  };
  await db.docMarks.put(row);
  return row;
}

export async function recolorDocMark(attachmentId: string, id: unknown, color: unknown): Promise<void> {
  if (typeof id !== 'string' || !isColor(color)) return;
  const row = await db.docMarks.get(id);
  if (!row || row.attachmentId !== attachmentId) return;
  await db.docMarks.update(id, { color, updatedAt: now() });
}

export async function removeDocMark(attachmentId: string, id: unknown): Promise<void> {
  if (typeof id !== 'string') return;
  const row = await db.docMarks.get(id);
  if (!row || row.attachmentId !== attachmentId) return;
  await db.docMarks.delete(id);
}

export async function removeDocMarksOf(attachmentIds: string[]): Promise<void> {
  if (attachmentIds.length) await db.docMarks.where('attachmentId').anyOf(attachmentIds).delete();
}
