import { useEffect, useState } from 'react';
import { bookName } from '../../core/bible/canon';
import { parseReference } from '../../core/bible/reference';
import {
  chapterWords, findGuidesForPassage, getDoctrinalPack, parseOsisText, type GuideMatch,
} from '../../core/bible/doctrinalPack';
import { t as tr } from '../../core/i18n';

/** "Rom.5.1-2" → "Romanos 5:1-2", no nome da tradução aberta. */
function osisLabel(key: string): string {
  const r = parseOsisText(key);
  if (!r) return key;
  return `${bookName(r.book)} ${r.chapter}:${r.verse}${r.verseEnd !== r.verse ? `-${r.verseEnd}` : ''}`;
}

/**
 * Os guias da base do pregador que usam esta passagem, lidos do aparelho, sem
 * IA. Antes, sem chave, a aba Análise só pedia a chave; a base dele já diz
 * como ele lê o texto, então ela aparece aqui de imediato — com ou sem IA.
 */
export function BaseLine({ reference, chapterMode }: { reference: string; chapterMode?: boolean }) {
  const [matches, setMatches] = useState<GuideMatch[]>([]);

  useEffect(() => {
    let alive = true;
    const parsed = parseReference(reference);
    if (!parsed) return;
    const whole = !!chapterMode || !parsed.verse;
    Promise.all([getDoctrinalPack(), whole ? chapterWords(parsed.book, parsed.chapter) : undefined])
      .then(([pack, words]) => {
        if (alive && pack) setMatches(findGuidesForPassage(pack, parsed, whole, 2, words));
      })
      .catch(() => { /* sem base: nada a mostrar */ });
    return () => { alive = false; };
  }, [reference, chapterMode]);

  if (!matches.length) return null;
  return (
    <details className="card base-line" open>
      <summary>
        <strong>{tr('Na sua linha doutrinária')}</strong>
        <span className="small dim"> — {tr('da sua base, sem IA')}</span>
      </summary>
      <div className="stack" style={{ gap: 'var(--sp-3)', marginTop: 'var(--sp-2)' }}>
        {matches.flatMap((m) => m.steps.map((s) => (
          <div key={`${m.guide.id}-${s.conceito}`} className="stack" style={{ gap: 'var(--sp-1)' }}>
            <span className="small dim">{m.guide.titulo}</span>
            <strong>{s.conceito}</strong>
            <p className="small" style={{ margin: 0, fontWeight: 600 }}>{s.resumo}</p>
            {s.explicacao.split(/\n\s*\n/).slice(0, 2).map((p, i) => (
              <p key={i} className="small" style={{ margin: 0, lineHeight: 1.6 }}>{p}</p>
            ))}
            {!!s.original?.length && (
              <p className="small" style={{ margin: 0 }}>
                {s.original.map((o, i) => (
                  <span key={o.termo}>
                    {i > 0 && '; '}
                    <strong>{o.transliteracao || o.termo}</strong> — {o.significado}
                  </span>
                ))}
              </p>
            )}
            {!!s.textos.length && (
              <p className="small dim" style={{ margin: 0 }}>
                {tr('Textos:')} {s.textos.slice(0, 6).map(osisLabel).join(', ')}
              </p>
            )}
          </div>
        )))}
      </div>
    </details>
  );
}
