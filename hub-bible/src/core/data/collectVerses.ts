/**
 * Versículos escolhidos na Busca levados para uma mensagem (Gerador) ou um
 * estudo (Estudos), novos ou já existentes (pedido do dono: "para montar
 * mensagem ou estudo"). O texto vem da Bíblia do aparelho, nunca digitado.
 */
import { db } from '../db/db';
import { escapeHtml } from '../backup';
import { bookName } from '../bible/canon';
import { getDoc, newSermon, newStudy, saveDoc } from './documents';
import { newBlock } from './sermonContent';
import { newSection, sectionsOf } from './studySections';
import type { Sermon, Study } from '../db/types';

export interface PickedVerses {
  book: string;
  chapter: number;
  /** Números dos versículos, em ordem. */
  verses: number[];
  /** Texto de cada versículo, na mesma ordem. */
  texts: string[];
  /** Sigla da tradução, para a referência ("ARA", "ALMEIDA"). */
  translationLabel: string;
}

/** "16-18, 21": os números seguidos viram intervalo. */
export function verseList(verses: number[]): string {
  const sorted = [...new Set(verses)].sort((a, b) => a - b);
  const parts: string[] = [];
  for (let i = 0; i < sorted.length; i++) {
    let j = i;
    while (j + 1 < sorted.length && sorted[j + 1] === sorted[j] + 1) j++;
    parts.push(i === j ? String(sorted[i]) : `${sorted[i]}-${sorted[j]}`);
    i = j;
  }
  return parts.join(', ');
}

export const pickedReference = (p: PickedVerses) => `${bookName(p.book)} ${p.chapter}:${verseList(p.verses)}`;

/** O texto, com o número de cada versículo quando há mais de um. */
export const pickedText = (p: PickedVerses) =>
  p.texts.length === 1 ? p.texts[0] : p.verses.map((v, i) => `${v} ${p.texts[i]}`).join(' ');

/** Mensagens e estudos escritos no app (sem arquivo), dos mais recentes. */
export async function recentTargets(): Promise<{ sermons: Sermon[]; studies: Study[] }> {
  const [sermons, studies] = await Promise.all([db.sermons.toArray(), db.studies.toArray()]);
  const byDate = <T extends { updatedAt: number }>(a: T, b: T) => b.updatedAt - a.updatedAt;
  return {
    sermons: sermons.filter((s) => !s.attachmentId).sort(byDate).slice(0, 8),
    studies: studies.filter((s) => !s.attachmentId).sort(byDate).slice(0, 8),
  };
}

/** Acrescenta como bloco "Texto bíblico" no fim da mensagem; sem id, cria uma nova. */
export async function addToSermon(p: PickedVerses, sermonId?: string): Promise<string> {
  const reference = pickedReference(p);
  const block = newBlock('scripture', `<p>${escapeHtml(pickedText(p))}</p>`);
  block.reference = `${reference} (${p.translationLabel})`;
  const existing = sermonId ? await getDoc<Sermon>('sermon', sermonId) : undefined;
  const doc: Sermon = existing ?? { ...newSermon(), title: reference, mainText: reference };
  await saveDoc('sermon', { ...doc, content: [...(doc.content ?? []), block] });
  return doc.id;
}

/**
 * Acrescenta como seção "Texto" no fim do estudo — a seção guarda a referência
 * e o estudo mostra o texto da Bíblia do aparelho. Sem id, cria um estudo novo
 * em Estudos.
 */
export async function addToStudy(p: PickedVerses, studyId?: string): Promise<{ id: string; shelf?: string }> {
  const reference = pickedReference(p);
  // o campo de texto do estudo entende um trecho contínuo ("João 3:16-18"):
  // versículos salteados viram uma seção para cada trecho
  const sections = verseList(p.verses)
    .split(', ')
    .map((run) => ({ ...newSection('texto'), text: `${bookName(p.book)} ${p.chapter}:${run}` }));
  const existing = studyId ? await getDoc<Study>('study', studyId) : undefined;
  const doc: Study = existing ?? { ...newStudy(), shelf: 'estudos', category: 'Estudos', title: reference };
  await saveDoc('study', { ...doc, sections: [...sectionsOf(doc), ...sections] });
  return { id: doc.id, shelf: doc.shelf };
}
