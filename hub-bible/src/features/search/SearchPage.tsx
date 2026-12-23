import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { Sheet } from '../../components/Sheet';
import { SidePanel } from '../../components/SidePanel';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { EmptyState, PageHeader, ProgressBar } from '../../components/ui';
import { useSettings } from '../../core/settings/SettingsContext';
import { CANON, bookName } from '../../core/bible/canon';
import { formatReference, parseReference } from '../../core/bible/reference';
import { getMeta, getChapter } from '../../core/bible/repository';
import { ensureSearchable, searchScripture, splitHighlights, type SearchHit } from '../../core/bible/search';
import { addFavorite } from '../../core/data/favorites';
import { createNote } from '../../core/data/notes';
import { useAsync, useDebounced, useIsWide } from '../../hooks';
import { useToast } from '../../components/Toast';
import { copyToClipboard, formatShareText, shareText } from '../../core/share/share';
import { studyRoute } from '../../core/data/documents';
import {
  addToSermon,
  addToStudy,
  pickedReference,
  pickedText,
  recentTargets,
  type PickedVerses,
} from '../../core/data/collectVerses';
import { t } from '../../core/i18n';

type Scope = 'all' | 'AT' | 'NT' | string;

/** Busca por palavra, expressão, referência ou livro (seção 10). */
export default function SearchPage() {
  const navigate = useNavigate();
  const { settings } = useSettings();
  const { notify } = useToast();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get('q') ?? '');
  const [scope, setScope] = useState<Scope>('all');
  const [phrase, setPhrase] = useState(false);
  const [wholeWord, setWholeWord] = useState(false);
  const [hits, setHits] = useState<SearchHit[]>([]);
  const [total, setTotal] = useState(0);
  const [tookMs, setTookMs] = useState(0);
  const [searching, setSearching] = useState(false);
  const [preparing, setPreparing] = useState<{ done: number; total: number } | null>(null);
  const abortRef = useRef<{ aborted: boolean }>({ aborted: false });
  const isWide = useIsWide();

  const [previewHit, setPreviewHit] = useState<SearchHit | null>(null);
  const [previewContext, setPreviewContext] = useState<string[]>([]);
  const [previewLoading, setPreviewLoading] = useState(false);
  // versículos escolhidos na prévia: o encontrado e os que o usuário tocar
  const [picked, setPicked] = useState<number[]>([]);
  const [takeOpen, setTakeOpen] = useState(false);
  const targets = useAsync(() => (takeOpen ? recentTargets() : Promise.resolve(null)), [takeOpen]);

  const translation = settings.defaultTranslation;
  const meta = useAsync(() => getMeta(translation), [translation]);
  const debounced = useDebounced(query, 320);

  const reference = useMemo(() => parseReference(query), [query]);

  const run = useCallback(
    async (text: string) => {
      abortRef.current.aborted = true;
      const signal = { aborted: false };
      abortRef.current = signal;

      if (text.trim().length < 2) {
        setHits([]);
        setTotal(0);
        return;
      }
      setSearching(true);
      try {
        await ensureSearchable(translation, (p) => setPreparing({ done: p.done, total: p.total }));
        setPreparing(null);
        if (signal.aborted) return;
        const outcome = await searchScripture(text, { translation, scope, phrase, wholeWord, signal });
        if (signal.aborted) return;
        setHits(outcome.hits);
        setTotal(outcome.total);
        setTookMs(outcome.tookMs);
      } finally {
        if (!signal.aborted) setSearching(false);
        setPreparing(null);
      }
    },
    [translation, scope, phrase, wholeWord],
  );

  useEffect(() => {
    run(debounced);
    if (debounced) setParams({ q: debounced }, { replace: true });
  }, [debounced, run, setParams]);

  const openPreview = useCallback(async (hit: SearchHit) => {
    setPreviewHit(hit);
    setPicked([hit.verse]);
    setPreviewLoading(true);
    try {
      const verses = await getChapter(translation, hit.book, hit.chapter);
      setPreviewContext(verses);
    } catch {
      setPreviewContext([]);
    } finally {
      setPreviewLoading(false);
    }
  }, [translation]);

  const closePreview = useCallback(() => {
    setPreviewHit(null);
    setPreviewContext([]);
  }, []);

  const grouped = useMemo(() => {
    const map = new Map<string, SearchHit[]>();
    for (const hit of hits) {
      const list = map.get(hit.book) ?? [];
      list.push(hit);
      map.set(hit.book, list);
    }
    return [...map.entries()];
  }, [hits]);

  const bookOptions = meta.data?.books ?? [];

  const previewRef = previewHit
    ? `${previewHit.bookName} ${previewHit.chapter}:${previewHit.verse}`
    : '';

  const togglePick = (v: number) =>
    setPicked((cur) => (cur.includes(v) ? (cur.length > 1 ? cur.filter((x) => x !== v) : cur) : [...cur, v].sort((a, b) => a - b)));

  const pickedVerses = (): PickedVerses | null =>
    previewHit && previewContext.length
      ? {
          book: previewHit.book,
          chapter: previewHit.chapter,
          verses: picked,
          texts: picked.map((v) => previewContext[v - 1] ?? ''),
          translationLabel: meta.data?.shortName ?? translation,
        }
      : null;

  const copyPicked = async () => {
    const p = pickedVerses();
    if (!p) return;
    const ok = await copyToClipboard(formatShareText(pickedText(p), pickedReference(p), p.translationLabel));
    notify(ok ? t('Versículo copiado.') : t('Não foi possível copiar.'));
  };

  const sharePicked = async () => {
    const p = pickedVerses();
    if (!p) return;
    const result = await shareText({ title: pickedReference(p), text: formatShareText(pickedText(p), pickedReference(p), p.translationLabel) });
    if (result === 'copied') notify(t("Copiado — cole onde quiser enviar."));
    else if (result === 'failed') notify(t("Não foi possível enviar."));
  };

  const takeTo = async (kind: 'sermon' | 'study', id?: string) => {
    const p = pickedVerses();
    if (!p) return;
    if (kind === 'sermon') {
      const sid = await addToSermon(p, id);
      notify(id ? t('Versículo acrescentado à mensagem.') : t('Mensagem nova criada em Sermões.'));
      navigate(`/sermoes/${sid}`);
    } else {
      const st = await addToStudy(p, id);
      notify(id ? t('Versículo acrescentado ao estudo.') : t('Estudo novo criado no Centro de Estudos.'));
      navigate(`${studyRoute(st)}/${st.id}`);
    }
    setTakeOpen(false);
  };

  const previewBody = previewHit && (
    <div className="stack" style={{ gap: 'var(--sp-3)' }}>
      {previewLoading ? (
        <p className="small dim">{t("Carregando…")}</p>
      ) : (
        <>
          <div className="verse-preview-context">
            {previewContext.map((text, i) => {
              const v = i + 1;
              const isCurrent = picked.includes(v);
              return (
                <p
                  key={v}
                  className={`verse-preview-line${isCurrent ? ' current' : ''}`}
                  id={`preview-v-${v}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={isCurrent}
                  style={{ cursor: 'pointer' }}
                  onClick={() => togglePick(v)}
                  onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), togglePick(v))}
                >
                  <sup className="verse-num">{v}</sup> {text}
                </p>
              );
            })}
          </div>
        </>
      )}
      {!previewLoading && previewContext.length > 0 && (
        <>
          <p className="small dim" style={{ margin: 0 }}>
            {picked.length === 1
              ? t('Toque em outros versículos para juntar a este.')
              : t('{n} versículos escolhidos — toque de novo para tirar.', { n: picked.length })}
          </p>
          <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
            <button className="btn btn-sm" onClick={copyPicked}>
              <Icon name="copy" size={16} />
              {t("Copiar")}
            </button>
            <button className="btn btn-sm" onClick={sharePicked}>
              <Icon name="share" size={16} />
              {t("Enviar")}
            </button>
            <button className="btn btn-sm btn-primary" onClick={() => setTakeOpen(true)}>
              <Icon name="plus" size={16} />
              {t("Levar para mensagem ou estudo")}
            </button>
          </div>
        </>
      )}
      <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
        <button
          className="btn btn-sm"
          onClick={() => navigate(`/biblia/${previewHit.book}/${previewHit.chapter}?v=${previewHit.verse}`)}
        >
          <Icon name="book" size={16} />
          {t("Abrir no leitor")}
        </button>
        <button
          className="btn btn-sm"
          onClick={async () => {
            await addFavorite({
              ref: {
                translation,
                book: previewHit.book,
                chapter: previewHit.chapter,
                verse: previewHit.verse,
              },
              reference: previewRef,
              text: previewHit.text,
              category: 'promessas',
            });
            notify(t("Adicionado aos favoritos."));
          }}
        >
          {t("Favoritar")}
        </button>
        <button
          className="btn btn-sm"
          onClick={async () => {
            await createNote({
              targetType: 'verse',
              reference: previewRef,
              content: '',
              ref: {
                translation,
                book: previewHit.book,
                chapter: previewHit.chapter,
                verse: previewHit.verse,
              },
            });
            navigate('/anotacoes');
          }}
        >
          {t("Anotar")}
        </button>
      </div>
    </div>
  );

  useEffect(() => {
    if (!previewHit || previewLoading) return;
    const el = document.getElementById(`preview-v-${previewHit.verse}`);
    el?.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }, [previewHit, previewLoading]);

  const resultsList = (
    <div className="stack">
      {grouped.map(([osis, list]) => (
        <section key={osis}>
          <div className="section-head">
            <h2 className="section-title">
              {bookName(osis)} · {list.length}
            </h2>
          </div>
          <div className="stack" style={{ gap: 'var(--sp-2)' }}>
            {list.map((hit) => (
              <button
                key={`${hit.book}-${hit.chapter}-${hit.verse}`}
                className={`hit${previewHit && previewHit.book === hit.book && previewHit.chapter === hit.chapter && previewHit.verse === hit.verse ? ' active' : ''}`}
                onClick={() => openPreview(hit)}
              >
                <div className="hit-ref">
                  {hit.bookName} {hit.chapter}:{hit.verse}
                </div>
                <div className="hit-text">
                  {splitHighlights(hit.text, hit.ranges).map((part, i) =>
                    part.match ? <mark key={i}>{part.text}</mark> : <span key={i}>{part.text}</span>,
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );

  return (
    <div className="page">
      <PageHeader
        title={t("Buscar")}
        lead={t("Pesquise por palavra, expressão entre aspas, referência ou livro.")}
      />

      <div className="search-field" style={{ marginBottom: 'var(--sp-3)' }}>
        <Icon name="search" size={18} className="dim" />
        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("Ex.: fé · \"não temas\" · João 3:16 · Romanos")}
          aria-label={t("Termo de busca")}
          inputMode="search"
        />
        {query && (
          <button className="icon-btn" style={{ width: 32, height: 32 }} onClick={() => setQuery('')} aria-label={t("Limpar")}>
            <Icon name="close" size={16} />
          </button>
        )}
      </div>

      {reference && (
        <button
          className="card card-link row"
          style={{ marginBottom: 'var(--sp-3)' }}
          onClick={() =>
            navigate(
              `/biblia/${reference.book}/${reference.chapter}${reference.verse ? `?v=${reference.verse}` : ''}`,
            )
          }
        >
          <span aria-hidden="true" style={{ fontSize: '1.3rem' }}>
            📖
          </span>
          <span style={{ flex: 1, textAlign: 'left' }}>
            <strong>{t("Ir para")} {formatReference(reference)}</strong>
            <span className="small dim" style={{ display: 'block' }}>
              {t("abrir a passagem no leitor")}
            </span>
          </span>
          <Icon name="chevron-right" size={18} className="dim" />
        </button>
      )}

      <div className="chip-row" style={{ marginBottom: 'var(--sp-3)' }}>
        <button className={`chip${scope === 'all' ? ' active' : ''}`} onClick={() => setScope('all')}>
          {t("Toda a Bíblia")}
        </button>
        <button className={`chip${scope === 'AT' ? ' active' : ''}`} onClick={() => setScope('AT')}>
          {t("Antigo Testamento")}
        </button>
        <button className={`chip${scope === 'NT' ? ' active' : ''}`} onClick={() => setScope('NT')}>
          {t("Novo Testamento")}
        </button>
        <button className={`chip${phrase ? ' active' : ''}`} onClick={() => setPhrase((v) => !v)}>
          {t("Frase exata")}
        </button>
        <button className={`chip${wholeWord ? ' active' : ''}`} onClick={() => setWholeWord((v) => !v)}>
          {t("Palavra inteira")}
        </button>
      </div>

      <div className="field" style={{ marginBottom: 'var(--sp-4)' }}>
        <select
          className="select"
          value={CANON.some((b) => b.osis === scope) ? scope : ''}
          onChange={(e) => setScope(e.target.value || 'all')}
          aria-label={t("Filtrar por livro")}
        >
          <option value="">{t("Filtrar por livro específico…")}</option>
          {bookOptions.map((b) => (
            <option key={b.osis} value={b.osis}>
              {bookName(b.osis)}
            </option>
          ))}
        </select>
      </div>

      {preparing && (
        <div className="card stack" style={{ marginBottom: 'var(--sp-4)' }}>
          <p className="small">
            {t("Preparando a busca offline — baixando o texto de")} {meta.data?.name ?? translation}.
          </p>
          <ProgressBar value={(preparing.done / preparing.total) * 100} label={t("Baixando livros")} />
        </div>
      )}

      {searching && !preparing && <p className="small dim">{t("Buscando…")}</p>}

      {!searching && query.trim().length >= 2 && (
        <p className="small dim" style={{ marginBottom: 'var(--sp-3)' }}>
          {total === 0
            ? t('Nenhuma ocorrência encontrada.')
            : `${t('{n} ocorrência(s) em {l} livro(s)', { n: total, l: grouped.length })} · ${tookMs} ms${
                total > hits.length ? ` · ${t('exibindo as {n} primeiras', { n: hits.length })}` : ''
              }`}
        </p>
      )}

      {!query.trim() && (
        <EmptyState
          icon="search"
          title={t("O que você quer encontrar hoje?")}
          description={t("Digite uma palavra (\"graça\"), uma expressão entre aspas (\"não temas\") ou uma referência (João 3:16).")}
        />
      )}

      <Sheet open={takeOpen} title={t("Levar para…")} onClose={() => setTakeOpen(false)}>
        <div className="stack" style={{ gap: 'var(--sp-3)' }}>
          {(() => { const p = pickedVerses(); return p ? <p className="small dim" style={{ margin: 0 }}>{pickedReference(p)}</p> : null; })()}
          <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
            <button className="btn btn-primary" onClick={() => takeTo('sermon')}>
              <Icon name="sermon" size={16} />
              {t("Nova mensagem em Sermões")}
            </button>
            <button className="btn btn-primary" onClick={() => takeTo('study')}>
              <Icon name="folder" size={16} />
              {t("Novo estudo no Centro de Estudos")}
            </button>
          </div>
          {targets.data && targets.data.sermons.length > 0 && (
            <div className="stack" style={{ gap: 'var(--sp-1)' }}>
              <strong className="small">{t("Acrescentar a uma mensagem")}</strong>
              {targets.data.sermons.map((s) => (
                <button key={s.id} className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => takeTo('sermon', s.id)}>
                  <Icon name="sermon" size={16} />
                  <span className="truncate">{s.title || t('Mensagem sem título')}</span>
                </button>
              ))}
            </div>
          )}
          {targets.data && targets.data.studies.length > 0 && (
            <div className="stack" style={{ gap: 'var(--sp-1)' }}>
              <strong className="small">{t("Acrescentar a um estudo")}</strong>
              {targets.data.studies.map((s) => (
                <button key={s.id} className="btn btn-ghost" style={{ justifyContent: 'flex-start' }} onClick={() => takeTo('study', s.id)}>
                  <Icon name="folder" size={16} />
                  <span className="truncate">{s.title || t('Estudo sem título')}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </Sheet>

      {isWide && previewHit ? (
        <div className="search-layout has-panel">
          <div className="search-results">{resultsList}</div>
          <SidePanel open title={previewRef} onClose={closePreview}>
            {previewBody}
          </SidePanel>
        </div>
      ) : (
        <>
          {resultsList}
          {!isWide && previewHit && (
            <Sheet open title={previewRef} onClose={closePreview} size="lg">
              {previewBody}
            </Sheet>
          )}
        </>
      )}
    </div>
  );
}
