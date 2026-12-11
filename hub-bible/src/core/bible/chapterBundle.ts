import { getChapter, getChapterPericopes, getChapterSuperscription } from './repository';
import { getChapterCrossRefs } from './reference-data';
import { listChapterHighlights } from '../data/highlights';

/**
 * Tudo o que a leitura contínua precisa para desenhar um capítulo vizinho
 * igual ao capítulo aberto: texto, títulos, cruzes de referência e marcações.
 * Precisa ficar igual — inclusive na altura —, senão a tela pula na hora em
 * que o vizinho vira o capítulo aberto.
 */
export interface ChapterBundle {
  key: string;
  book: string;
  chapter: number;
  verses: string[];
  pericopes: Map<number, string>;
  superscription: string | null;
  crossRefs: Map<number, string[]>;
  /** versículo → categoria da marcação */
  highlights: Map<number, string>;
}

export const chapterKey = (translation: string, book: string, chapter: number) =>
  `${translation}|${book}|${chapter}`;

export async function loadChapterBundle(translation: string, book: string, chapter: number): Promise<ChapterBundle> {
  const [verses, pericopes, superscription, crossRefs, highlights] = await Promise.all([
    getChapter(translation, book, chapter),
    getChapterPericopes(translation, book, chapter),
    getChapterSuperscription(translation, book, chapter).catch(() => null),
    getChapterCrossRefs(book, chapter).catch(() => new Map<number, string[]>()),
    listChapterHighlights(translation, book, chapter).catch(() => []),
  ]);
  return {
    key: chapterKey(translation, book, chapter),
    book,
    chapter,
    verses,
    pericopes,
    superscription,
    crossRefs,
    highlights: new Map(highlights.map((h) => [h.verse, h.category])),
  };
}

/** Capítulo vizinho, atravessando a divisa entre livros. `null` no começo de Gênesis e no fim do Apocalipse. */
export function neighborChapter(
  books: Array<{ osis: string; chapters: number }>,
  book: string,
  chapter: number,
  step: 1 | -1,
): { book: string; chapter: number } | null {
  const i = books.findIndex((b) => b.osis === book);
  if (i < 0) return null;
  const target = chapter + step;
  if (target >= 1 && target <= books[i].chapters) return { book, chapter: target };
  const other = books[i + step];
  if (!other) return null;
  return { book: other.osis, chapter: step > 0 ? 1 : other.chapters };
}
