import { bookName } from '../../core/bible/canon';
import { bookIntro } from '../../core/bible/bookIntros';
import { parseReference } from '../../core/bible/reference';
import { t as tr } from '../../core/i18n';

/**
 * A ficha do livro da passagem, do aparelho, sem IA: autor, destinatários,
 * data, gênero e propósito. Pedido do pregador (regra-mestra): a leitura
 * começa por quem escreveu, para quem e por quê.
 */
export function BookCard({ reference }: { reference: string }) {
  const book = parseReference(reference)?.book;
  const b = book ? bookIntro(book) : null;
  if (!book || !b) return null;
  const rows: Array<[string, string]> = [
    [tr('Autor'), b.author],
    [tr('Destinatários'), b.audience],
    [tr('Data'), b.date],
    [tr('Gênero'), b.genre],
    [tr('Propósito'), b.purpose],
  ];
  return (
    <details className="card base-line">
      <summary>
        <strong>{tr('O livro de {name}', { name: bookName(book) })}</strong>
        <span className="small dim"> — {tr('autor, destinatários e propósito')}</span>
      </summary>
      <div className="stack" style={{ gap: 'var(--sp-1)', marginTop: 'var(--sp-2)' }}>
        {rows.map(([label, value]) => (
          <p key={label} className="small" style={{ margin: 0, lineHeight: 1.55 }}>
            <strong>{label}:</strong> {value}
          </p>
        ))}
      </div>
    </details>
  );
}
