import { getChapter } from './repository';
import { formatReference, type ParsedReference } from './reference';

/** Capítulos maiores que isso (Sl 119, por exemplo) vão só com um trecho em volta. */
const WHOLE_LIMIT = 60;
const AROUND = 20;

/**
 * O capítulo do versículo estudado, com o trecho pedido marcado por "»".
 * Pedido do pregador: a interpretação lê o contexto do capítulo, não o
 * versículo solto. O texto é o da tradução em uso, nunca o da IA.
 */
export async function chapterContext(translation: string, ref: ParsedReference): Promise<string> {
  if (!ref.verse) return '';
  const verses = await getChapter(translation, ref.book, ref.chapter).catch(() => [] as string[]);
  if (!verses.length) return '';
  const start = ref.verse;
  const end = Math.min(ref.verseEnd ?? ref.verse, verses.length);
  const from = verses.length <= WHOLE_LIMIT ? 1 : Math.max(1, start - AROUND);
  const to = verses.length <= WHOLE_LIMIT ? verses.length : Math.min(verses.length, end + AROUND);
  const rows: string[] = [];
  for (let v = from; v <= to; v++) {
    if (!verses[v - 1]) continue;
    rows.push(`${v >= start && v <= end ? '» ' : ''}${v} ${verses[v - 1]}`);
  }
  const chapterLabel = formatReference({ book: ref.book, chapter: ref.chapter });
  const span = from === 1 && to === verses.length ? 'capítulo inteiro' : `versículos ${from} a ${to} de ${verses.length}`;
  return `CONTEXTO DO CAPÍTULO — ${chapterLabel} (${span}; o trecho estudado, ${formatReference(ref)}, está marcado com »):\n${rows.join('\n')}\n` +
    'Leia o trecho dentro deste contexto: quem fala, com quem, o assunto do bloco em que ele está e o que vem antes e depois. A interpretação nasce daí, não do versículo solto.';
}
