import { findBook } from '../bible/canon';
import type { BookMeta, PlanDay } from '../db/types';

/**
 * Importa um plano de leitura de um texto: o que sai de um PDF de plano (o da
 * igreja, por exemplo), de um .txt ou de uma lista colada. Cada linha com
 * leituras vira um dia; as leituras são separadas por "•", ";" ou "|".
 *
 * Reconhece "Lucas 5:27–39", "Êxodo 6:28–8:32", "Gênesis 1–2", "Salmos 1" e
 * livros de um capítulo só ("Obadias"). Se o texto tiver o ano e os meses
 * ("Janeiro", "Fevereiro"…) com o dia no começo da linha ("01 sex"), cada dia
 * ganha a sua data. O plano fica só no aparelho (e na conta do próprio
 * usuário, se ele sincronizar): nada vai para o app público.
 */

type Passage = [string, number, number, number, number];

export interface ImportedPlan {
  days: PlanDay[];
  /** Linhas com cara de leitura que não foram entendidas. */
  skipped: string[];
}

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];
const MONTHS_EN = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
const SEPARATOR = /\s*[•;|·]\s*/;
const DAY_PREFIX = /^\s*(?:dia\s+)?(\d{1,3})[.)ºª]?\s+(?:(?:seg|ter|qua|qui|sex|s[áa]b|dom|mon|tue|wed|thu|fri|sat|sun)\w*\.?\s+)?/i;
const REF = /^((?:[1-3]\s*)?[\p{L}][\p{L}\s.]*?)\s*(?:(\d{1,3})(?:[:.](\d{1,3}))?(?:\s*[–—-]\s*(\d{1,3})(?:[:.](\d{1,3}))?)?)?$/u;


/** Uma leitura escrita por gente → [livro, c1, v1, c2, v2], ou null. */
export function parsePassage(text: string, meta: BookMeta[]): Passage | null {
  const chaptersOf = (osis: string) => meta.find((b) => b.osis === osis)?.chapters ?? 0;
  const m = text.trim().replace(/\s+/g, ' ').match(REF);
  if (!m) return null;
  const book = findBook(m[1]);
  if (!book || !chaptersOf(book.osis)) return null;
  if (!m[2]) return [book.osis, 1, 0, chaptersOf(book.osis), 0]; // "Obadias", "Judas"
  const c1 = Number(m[2]);
  const v1 = m[3] ? Number(m[3]) : 0;
  let c2 = c1;
  let v2 = 0;
  if (m[4] && m[5]) {
    c2 = Number(m[4]);
    v2 = Number(m[5]);
  } else if (m[4]) {
    if (v1) v2 = Number(m[4]); // "Lucas 5:27–39"
    else c2 = Number(m[4]); // "Gênesis 1–2"
  }
  const last = chaptersOf(book.osis);
  if (c1 < 1 || c1 > last || c2 < c1 || c2 > last) return null;
  return [book.osis, c1, v1, c2, v1 ? v2 || (c2 === c1 ? v1 : 0) : 0];
}

const iso = (y: number, m: number, d: number) =>
  `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;

export function parsePlanText(text: string, meta: BookMeta[], fallbackYear = new Date().getFullYear()): ImportedPlan {
  // o ano às vezes está só no desenho da capa; sem ele no texto, vale o ano informado
  const year = Number(text.match(/\b(20\d\d)\b/)?.[1]) || fallbackYear;
  let month = -1;
  const found: Array<{ passages: Passage[]; date?: string }> = [];
  const skipped: string[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const head = line.toLowerCase().split(/\s+/)[0];
    const mi = MONTHS.indexOf(head) >= 0 ? MONTHS.indexOf(head) : MONTHS_EN.indexOf(head);
    // "Janeiro" ou "Janeiro 01" (o número do mês ao lado)
    if (mi >= 0 && !SEPARATOR.test(line) && line.split(/\s+/).length <= 3) {
      month = mi;
      continue;
    }
    const prefix = line.match(DAY_PREFIX);
    const body = prefix ? line.slice(prefix[0].length) : line;
    const parts = body.split(SEPARATOR).filter(Boolean);
    const passages = parts.map((p) => parsePassage(p, meta));
    const ok = passages.filter((p): p is Passage => !!p);
    if (!ok.length) continue;
    // uma linha de leitura de verdade tem mais de uma parte ou começa pelo dia
    if (ok.length < passages.length || (parts.length < 2 && !prefix)) {
      if (parts.length >= 2 || prefix) skipped.push(line);
      if (ok.length < passages.length) continue;
      if (parts.length < 2 && !prefix) continue;
    }
    const dayOfMonth = prefix ? Number(prefix[1]) : 0;
    const date = year && month >= 0 && dayOfMonth >= 1 && dayOfMonth <= 31 ? iso(year, month, dayOfMonth) : undefined;
    found.push({ passages: ok, date });
  }
  const dated = found.length > 0 && found.every((f) => f.date);
  if (dated) found.sort((a, b) => (a.date! < b.date! ? -1 : a.date! > b.date! ? 1 : 0));
  const days: PlanDay[] = found.map((f, i) => ({
    day: i + 1,
    ranges: f.passages.map(([b, c1, , c2]) => [b, c1, c2] as [string, number, number]),
    passages: f.passages,
    ...(dated ? { date: f.date } : {}),
  }));
  return { days, skipped };
}
