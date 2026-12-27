/**
 * As apostilas do módulo Rhema como fonte do estudo.
 *
 * Ordem do pregador: 1º a Bíblia, 2º as apostilas, 3º os livros (a base
 * doutrinária). Antes, a apostila só entrava se fosse escolhida como material;
 * aqui o app procura sozinho, em todas as apostilas guardadas, os trechos que
 * tratam do pedido — pelas passagens citadas e pelo tema.
 *
 * O texto de cada apostila é lido uma vez (PDF ou Word) e guardado à parte no
 * aparelho; nada sai dele. O nome da apostila nunca vai no estudo nem para a
 * IA, e frase que cita a instituição é tirada antes.
 */

import { db } from '../db/db';
import { HAS_RHEMA } from '../edition';
import { LOCAL_USER, type Study } from '../db/types';
import { findInlineReferences, type ParsedReference } from '../bible/reference';
import { AROUND_MIN, chapterWords, hitsAround, themeStems, type ChapterWords } from '../bible/doctrinalPack';
import { withoutInstitution } from './assistantMaterials';
import { readMaterialFile, type MaterialPart } from './materialImport';

interface HandoutText {
  attachmentId: string;
  parts: MaterialPart[];
}

/** Um trecho de apostila que trata do pedido. */
export interface HandoutPassage {
  /** Título da parte (capítulo da apostila) — nunca o nome da apostila. */
  part: string;
  text: string;
  /** Referências citadas no trecho que coincidem com as do pedido. */
  refs: ParsedReference[];
}

const textKey = (attachmentId: string) => `handout:text:${attachmentId}`;
/** Apostila que não pôde ser lida (escaneada sem texto, protegida): não tenta de novo a cada estudo. */
const EMPTY: MaterialPart[] = [];

/** As apostilas do módulo Rhema (fora da Escola) que têm PDF ou Word. */
async function rhemaHandouts(): Promise<Array<{ attachmentId: string; name: string }>> {
  // só a edição completa tem o módulo Rhema
  if (!HAS_RHEMA) return [];
  const studies = (await db.studies.where('userId').equals(LOCAL_USER).toArray()) as Study[];
  return studies
    .filter((s) => !s.shelf && s.attachmentId && (s.attachmentFormat === 'pdf' || s.attachmentFormat === 'docx'))
    .map((s) => ({ attachmentId: s.attachmentId!, name: s.title }));
}

async function readHandout(attachmentId: string): Promise<MaterialPart[]> {
  const cached = await db.settings.get(textKey(attachmentId));
  if (cached) return (cached.value as HandoutText).parts;
  const att = await db.attachments.get(attachmentId);
  if (!att) return EMPTY;
  let parts = EMPTY;
  try {
    const ext = att.format === 'pdf' ? '.pdf' : '.docx';
    const name = att.name.toLowerCase().endsWith(ext) ? att.name : `${att.name}${ext}`;
    const read = await readMaterialFile(new File([att.blob], name, { type: att.mime }));
    parts = read.parts;
  } catch { /* fica vazia: o estudo segue com as outras fontes */ }
  await db.settings.put({ key: textKey(attachmentId), value: { attachmentId, parts } satisfies HandoutText });
  return parts;
}

const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** O título da parte, nunca o nome da apostila nem a instituição. */
function partTitle(title: string, handoutName: string): string {
  const clean = withoutInstitution(title).trim();
  return !clean || fold(clean) === fold(handoutName) || /rh[eē]ma/i.test(clean) ? '' : clean;
}

const sameVerse = (a: ParsedReference, b: ParsedReference) =>
  a.book === b.book && a.chapter === b.chapter &&
  (!b.verse || !a.verse || (a.verse <= (b.verseEnd ?? b.verse) && (a.verseEnd ?? a.verse) >= b.verse));

/**
 * Parágrafos de tamanho útil. O texto do PDF vem linha a linha: linha curta sem
 * pontuação no fim é título (fica de fora — pode ser o nome da apostila), e
 * linha que termina em ponto seguida de maiúscula fecha o parágrafo.
 */
function paragraphs(text: string): string[] {
  const out: string[] = [];
  let cur: string[] = [];
  const flush = () => {
    const p = cur.join(' ').replace(/\s+/g, ' ').trim();
    cur = [];
    if (p.length < 80) return;
    out.push(p.length > 700 ? `${p.slice(0, 700).replace(/\s+\S*$/, '')}…` : p);
  };
  const lines = text.split('\n').map((l) => l.trim());
  // largura típica de uma linha de texto corrido: título é bem mais curto
  const lens = lines.filter((l) => l.length >= 20).map((l) => l.length).sort((x, y) => x - y);
  const typical = lens[Math.floor(lens.length / 2)] ?? 80;
  const ends = /[.!?:;,…"”)]$/;
  for (const [i, line] of lines.entries()) {
    if (!line) { flush(); continue; }
    if (!ends.test(line) && line.length < typical * 0.6) { flush(); continue; }
    cur.push(line);
    if (/[.!?…"”]$/.test(line) && /^[\p{Lu}"“]/u.test(lines[i + 1] ?? '')) flush();
  }
  flush();
  return out;
}

/**
 * Os trechos das apostilas que tratam do pedido, os mais ligados primeiro.
 * Uma passagem citada vale mais que uma palavra do tema; sem nenhuma das duas,
 * o trecho não entra.
 */
export async function findInHandouts(
  request: string,
  refs: ParsedReference[],
  limit = 4,
): Promise<HandoutPassage[]> {
  const list = await rhemaHandouts().catch(() => []);
  if (!list.length) return [];
  // o nome da apostila não conta como tema: ele não pode puxar nem aparecer
  const stems = themeStems(request);
  if (!stems.length && !refs.length) return [];

  // capítulos pedidos inteiros: as palavras de cada versículo, para conferir o trecho
  const chapters = new Map<string, ChapterWords>();
  for (const r of refs) if (!r.verse) chapters.set(`${r.book}.${r.chapter}`, await chapterWords(r.book, r.chapter));

  const scored: Array<HandoutPassage & { score: number }> = [];
  for (const h of list) {
    const parts = await readHandout(h.attachmentId);
    for (const part of parts) {
      for (const p of paragraphs(withoutInstitution(part.text))) {
        const cited = findInlineReferences(p).map((m) => m.ref);
        let matching = cited.filter((c) => refs.some((r) => sameVerse(c, r)));
        const words = new Set(themeStems(p));
        const themeHits = stems.filter((s) => words.has(s)).length;
        // capítulo inteiro: citar um versículo dele de passagem não basta (uma lição
        // de cura que cita Hb 10.12 não trata de Hebreus 10). O trecho precisa citar
        // dois versículos do capítulo ou falar do que o texto em volta do citado fala.
        for (const [key, verses] of chapters) {
          const inChapter = matching.filter((c) => `${c.book}.${c.chapter}` === key && c.verse);
          if (!inChapter.length || new Set(inChapter.map((c) => c.verse)).size >= 2) continue;
          const asked = refs.some((r) => r.verse && inChapter.some((c) => sameVerse(c, r)));
          const around = inChapter.map((c) => ({ verse: c.verse!, verseEnd: c.verseEnd }));
          if (!asked && hitsAround(p, verses, around) < AROUND_MIN) matching = matching.filter((c) => !inChapter.includes(c));
        }
        // uma palavra só do tema, sem passagem, é fraca demais ("vida", "graça" soltas)
        if (!matching.length && themeHits < Math.min(2, stems.length)) continue;
        scored.push({ part: partTitle(part.title, h.name), text: p, refs: matching, score: matching.length * 4 + themeHits * 2 });
      }
    }
  }
  const seen = new Set<string>();
  return scored
    .sort((a, b) => b.score - a.score)
    .filter((s) => (seen.has(s.text) ? false : (seen.add(s.text), true)))
    .slice(0, limit)
    .map(({ part, text, refs: r }) => ({ part, text, refs: r }));
}

/** Bloco para a IA: trechos sem o nome da apostila. */
export function handoutsBlock(passages: HandoutPassage[]): string {
  if (!passages.length) return '';
  return [
    'APOSTILAS DE FORMAÇÃO DO PREGADOR (2º na ordem de consulta, depois da Bíblia e antes da base doutrinária; não é Escritura; nunca escreva o nome da apostila, da instituição nem do autor — diga "a apostila"):',
    ...passages.map((p, i) => `[Trecho ${i + 1}${p.part ? ` — ${p.part}` : ''}]\n${p.text}`),
  ].join('\n\n');
}

/**
 * Lê de antemão as apostilas ainda não lidas, uma por vez. Chamada ao abrir o
 * Rhema, para o primeiro estudo não esperar a leitura de todos os PDFs.
 */
export async function prepareHandouts(): Promise<void> {
  for (const h of await rhemaHandouts().catch(() => [])) await readHandout(h.attachmentId).catch(() => undefined);
}
