import { Fragment, type Ref } from 'react';
import { Icon } from '../../components/Icon';
import { bookName } from '../../core/bible/canon';
import type { ChapterBundle } from '../../core/bible/chapterBundle';
import { highlightVars } from '../../core/categories';
import { t } from '../../core/i18n';

interface Props {
  ref: Ref<HTMLElement>;
  bundle: ChapterBundle;
  translationLabel: string;
  verseLayout: string;
  textAlign: string;
  dropCap: boolean;
  favorites: Set<number>;
  notes: Set<number>;
  /** Tocar num versículo do vizinho abre aquele capítulo com o versículo escolhido. */
  onVerseTap: (verse: number) => void;
}

/**
 * Capítulo vizinho na leitura contínua.
 *
 * Copia a marcação do capítulo aberto (`BiblePage`) — as mesmas classes, os
 * mesmos títulos, cruzes, estrelas e marcações — para ter a mesma altura: quando
 * ele vira o capítulo aberto, nada na tela se mexe.
 *
 * É uma função que devolve o `<article>`, e não um componente, de propósito: com
 * o mesmo tipo de elemento e a mesma chave do capítulo aberto, o React aproveita
 * o mesmo nó na troca. O navegador então segura a posição da leitura (a âncora
 * de rolagem) enquanto o capítulo que saiu lá em cima é retirado. Não leva `id` nos
 * versículos, que ficam só no capítulo aberto (a âncora `?v=` procura por eles).
 */
export function chapterPreview({ ref, bundle, translationLabel, verseLayout, textAlign, dropCap, favorites, notes, onVerseTap }: Props) {
  const { book, chapter, verses, pericopes, superscription, crossRefs, highlights } = bundle;
  const withDropCap = dropCap && verseLayout === 'paragraph';
  return (
    <article key={bundle.key} className="reader reader-neighbor" ref={ref} data-chapter={`${book} ${chapter}`}>
      <header className="reader-head">
        <h1 className="reader-book">{bookName(book)}</h1>
        <p className="reader-chapter-label">
          {t("Capítulo")} {chapter} · {translationLabel}
        </p>
      </header>
      <div
        className={['reader-verses', verseLayout, `align-${textAlign}`, withDropCap ? 'has-drop-cap' : '']
          .filter(Boolean)
          .join(' ')}
      >
        {pericopes.get(1) && <h3 className="pericope">{pericopes.get(1)}</h3>}
        {superscription && <span className="psalm-title">{superscription}</span>}
        {withDropCap && verses.length > 0 && (
          <span className="chapter-drop-cap" aria-hidden="true">
            {chapter}
          </span>
        )}
        {verses.map((text, index) => {
          const verse = index + 1;
          const category = highlights.get(verse);
          const heading = verse === 1 ? undefined : pericopes.get(verse);
          return (
            <Fragment key={verse}>
              {heading && <h3 className="pericope">{heading}</h3>}
              <span
                className={`verse${category ? ' highlighted' : ''}`}
                style={category ? (highlightVars(category) as React.CSSProperties) : undefined}
                onClick={() => onVerseTap(verse)}
                role="button"
                tabIndex={0}
                aria-label={t('Versículo {n}', { n: verse })}
              >
                <span className="verse-num">{verse}</span>
                {text}
                {crossRefs.has(verse) && (
                  <span className="verse-crossref-btn" aria-hidden="true">
                    <Icon name="cross" size={13} />
                  </span>
                )}
                {favorites.has(verse) && (
                  <span className="verse-mark" aria-hidden="true">
                    <Icon name="star" size={11} filled style={{ display: 'inline', color: 'var(--accent)' }} />
                  </span>
                )}
                {notes.has(verse) && (
                  <span className="verse-mark" aria-hidden="true">
                    <Icon name="note" size={11} style={{ display: 'inline', color: 'var(--text-3)' }} />
                  </span>
                )}{' '}
              </span>
            </Fragment>
          );
        })}
      </div>
    </article>
  );
}
