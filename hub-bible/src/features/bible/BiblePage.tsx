import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { BookPicker } from './BookPicker';
import { TranslationPicker } from './TranslationPicker';
import { StrongSheet } from './StrongSheet';
import { CommentarySheet } from './CommentarySheet';
import { CrossRefSheet } from './CrossRefSheet';
import { AiSheet } from './AiSheet';
import { VersePanel, type VersePanelTab } from './VersePanel';
import { isAiEnabled } from '../../core/ai/provider';
import { ReaderSettingsSheet } from './ReaderSettingsSheet';
import { ReaderScrollbar, useReadingProgress } from './ReaderScrollbar';
import { useChapterSwipe } from './useChapterSwipe';
import { VerseActionBar } from './VerseActionBar';
import { ShareSheet } from '../share/ShareSheet';
import { useImmersiveScreen } from '../../app/Immersive';
import { Sheet } from '../../components/Sheet';
import { Spinner, TextArea } from '../../components/ui';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { useAsync, useIsWide } from '../../hooks';
import { useSettings } from '../../core/settings/SettingsContext';
import { db } from '../../core/db/db';
import { bookName } from '../../core/bible/canon';
import { formatSelection } from '../../core/bible/reference';
import { getBook, getChapter, getChapterPericopes,
  getChapterSuperscription, getMeta, loadCatalog } from '../../core/bible/repository';
import { getChapterCrossRefs } from '../../core/bible/reference-data';
import { verseWords } from '../../core/bible/mybible';
import type { StrongTag } from '../../core/db/types';
import { categoryColor, highlightVars } from '../../core/categories';
import { listChapterHighlights, setHighlight } from '../../core/data/highlights';
import { addFavorite, findFavoriteFor, removeFavorite } from '../../core/data/favorites';
import { createNote } from '../../core/data/notes';
import { registerReading } from '../../core/data/reading';
import { newSermon, newStudy, saveDoc } from '../../core/data/documents';
import { copyToClipboard } from '../../core/share/share';
import { HAS_RHEMA } from '../../core/edition';

const WORD_DOUBLE_TAP_MS = 400;
const wordTapState = { verse: 0, index: -1, time: 0 };

function renderVerseWords(
  text: string,
  tags: StrongTag[],
  verse: number,
  onVerseTap: (verse: number) => void,
  onWordDoubleTap: (verse: number, wordIndex: number) => void,
) {
  const words = verseWords(text);
  const strongIndices = new Set(tags.map(([idx]) => idx));
  return words.map((word, i) => {
    if (strongIndices.has(i)) {
      return (
        <Fragment key={i}>
          {i > 0 ? ' ' : ''}
          <span
            className="strong-tap"
            onClick={(e) => {
              e.stopPropagation();
              const now = Date.now();
              if (
                wordTapState.verse === verse &&
                wordTapState.index === i &&
                now - wordTapState.time < WORD_DOUBLE_TAP_MS
              ) {
                wordTapState.time = 0;
                onWordDoubleTap(verse, i);
              } else {
                wordTapState.verse = verse;
                wordTapState.index = i;
                wordTapState.time = now;
                onVerseTap(verse);
              }
            }}
            role="button"
            tabIndex={0}
          >
            {word}
          </span>
        </Fragment>
      );
    }
    return <Fragment key={i}>{i > 0 ? ' ' : ''}{word}</Fragment>;
  });
}

const DEFAULT_BOOK = 'JHN';
const DOUBLE_TAP_MS = 350;
const MAX_HISTORY = 10;

interface NavPosition {
  book: string;
  chapter: number;
  verse?: number;
  label: string;
}

/**
 * Leitor bíblico.
 *
 * Fluxo: tradução → livro → capítulo → versículo. A tela mantém o texto no
 * centro; toda ação ministerial acontece por seleção de versículo, sem poluir
 * a leitura.
 */
export default function BiblePage() {
  const params = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { settings, update } = useSettings();

  const catalog = useAsync(() => loadCatalog(true), []);
  const availableIds = useMemo(
    () => (catalog.data ?? []).filter((t) => t.bundled || t.imported).map((t) => t.id),
    [catalog.data],
  );
  const translation =
    availableIds.includes(settings.defaultTranslation)
      ? settings.defaultTranslation
      : (availableIds[0] ?? settings.defaultTranslation);

  const meta = useAsync(() => getMeta(translation), [translation]);

  const book = params.book?.toUpperCase() || settings.lastPosition?.book || DEFAULT_BOOK;
  const chapter = Number(params.chapter) || settings.lastPosition?.chapter || 1;

  const chapterText = useAsync(() => getChapter(translation, book, chapter), [translation, book, chapter]);

  /* Títulos de perícope do capítulo. Só existem em traduções que os trazem —
     nas embutidas o mapa vem vazio e nada muda na tela. */
  const pericopes = useAsync(
    () => getChapterPericopes(translation, book, chapter),
    [translation, book, chapter],
  );
  // o título do salmo ("Salmo de Davi…"), separado do versículo 1
  const superscription = useAsync(
    () => getChapterSuperscription(translation, book, chapter),
    [translation, book, chapter],
  );

  const chapterStrongs = useAsync(
    async () => {
      if (!meta.data?.hasStrong) return null;
      try {
        const record = await getBook(translation, book);
        return record.strongs?.[chapter - 1] ?? null;
      } catch { return null; }
    },
    [translation, book, chapter, meta.data?.hasStrong],
  );

  /* Versículos que têm referências cruzadas — a cruz só aparece nestes. */
  const chapterCrossRefs = useAsync(
    () => getChapterCrossRefs(book, chapter),
    [book, chapter],
  );

  /* Textos de comparação: carrega todas as traduções selecionadas de uma vez. */
  const compareTexts = useAsync(
    async () => {
      const ids = settings.compareTranslations.filter((id) => id !== translation);
      if (!ids.length) return new Map<string, string[]>();
      const entries = await Promise.all(
        ids.map(async (id) => {
          try {
            return [id, await getChapter(id, book, chapter)] as const;
          } catch {
            return [id, [] as string[]] as const;
          }
        }),
      );
      return new Map(entries);
    },
    [settings.compareTranslations, translation, book, chapter],
  );

  const highlights = useLiveQuery(
    () => listChapterHighlights(translation, book, chapter),
    [translation, book, chapter],
    [],
  );
  const chapterFavorites = useLiveQuery(
    async () => {
      const rows = await db.favorites.toArray();
      return rows.filter((f) => f.ref.book === book && f.ref.chapter === chapter);
    },
    [book, chapter],
    [],
  );
  const chapterNotes = useLiveQuery(
    async () => {
      const rows = await db.notes.toArray();
      return rows.filter((n) => n.ref?.book === book && n.ref?.chapter === chapter);
    },
    [book, chapter],
    [],
  );

  const [selection, setSelection] = useState<number[]>([]);
  const [bookPicker, setBookPicker] = useState(false);
  const [translationPicker, setTranslationPicker] = useState(false);
  const [readerSettings, setReaderSettings] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [noteOpen, setNoteOpen] = useState(false);
  const [noteText, setNoteText] = useState('');
  const [strongOpen, setStrongOpen] = useState(false);
  const [crossRefOpen, setCrossRefOpen] = useState(false);
  const [commentaryOpen, setCommentaryOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiChapterOpen, setAiChapterOpen] = useState(false);
  const [panelTab, setPanelTab] = useState<VersePanelTab>('commentary');
  const [versePanelOpen, setVersePanelOpen] = useState(false);
  const [initialWord, setInitialWord] = useState<number | null>(null);
  const readerRef = useRef<HTMLDivElement>(null);
  const readingProgress = useReadingProgress();
  const lastTapRef = useRef<{ verse: number; time: number } | null>(null);
  const [navHistory, setNavHistory] = useState<NavPosition[]>([]);
  const isWide = useIsWide();

  useImmersiveScreen(settings.immersiveReading);

  const bookInfo = meta.data?.books.find((b) => b.osis === book);
  const totalChapters = bookInfo?.chapters ?? 1;
  const verses = chapterText.data ?? [];

  /* abreviação de cada tradução de comparação */
  const compareAbbrevs = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of catalog.data ?? []) map.set(t.id, t.abbrev);
    return map;
  }, [catalog.data]);

  const activeCompareIds = useMemo(
    () => settings.compareTranslations.filter((id) => id !== translation),
    [settings.compareTranslations, translation],
  );

  /* ------------------------- posição e histórico ------------------------- */

  useEffect(() => {
    if (!params.book && settings.lastPosition) {
      navigate(`/biblia/${settings.lastPosition.book}/${settings.lastPosition.chapter}`, {
        replace: true,
      });
    }
    // executa apenas na montagem
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Uma tradução importada pode trazer só parte do cânone — módulos só do Novo
     Testamento são comuns. Trocar para uma delas enquanto se lia em Êxodo não
     pode virar erro de capítulo: vai-se para o primeiro livro que ela tem. */
  useEffect(() => {
    const books = meta.data?.books;
    if (!books?.length || books.some((b) => b.osis === book)) return;
    const target = books[0];
    notify(`${meta.data?.shortName ?? 'Esta tradução'} não traz ${bookName(book)}. Abrindo ${target.name}.`);
    navigate(`/biblia/${target.osis}/1`, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meta.data, book]);

  useEffect(() => {
    if (!verses.length) return;
    update({ lastPosition: { translation, book, chapter, at: Date.now() } });
    registerReading(translation, book, chapter).catch(() => undefined);
    setSelection([]);
    setVersePanelOpen(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [translation, book, chapter, verses.length]);

  // âncora ?v=12 — abre o capítulo já no versículo pedido
  useEffect(() => {
    const target = Number(searchParams.get('v'));
    if (!target || !verses.length) return;
    const el = document.getElementById(`v-${target}`);
    if (el) {
      el.scrollIntoView({ block: 'center', behavior: 'smooth' });
      setSelection([target]);
    }
  }, [searchParams, verses.length]);

  const pushHistory = useCallback(() => {
    const label = `${bookName(book)} ${chapter}`;
    setNavHistory((prev) => [...prev.slice(-(MAX_HISTORY - 1)), { book, chapter, label }]);
  }, [book, chapter]);

  const goBack = useCallback(() => {
    setNavHistory((prev) => {
      if (!prev.length) return prev;
      const target = prev[prev.length - 1];
      const next = prev.slice(0, -1);
      if (target.verse) {
        navigate(`/biblia/${target.book}/${target.chapter}?v=${target.verse}`);
      } else {
        setSearchParams({}, { replace: true });
        navigate(`/biblia/${target.book}/${target.chapter}`);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return next;
    });
  }, [navigate, setSearchParams]);

  const goToChapter = useCallback(
    (nextBook: string, nextChapter: number, verse?: number) => {
      const samePlace = nextBook === book && nextChapter === chapter;
      if (!samePlace) pushHistory();

      if (verse) {
        navigate(`/biblia/${nextBook}/${nextChapter}?v=${verse}`);
        return;
      }
      setSearchParams({}, { replace: true });
      navigate(`/biblia/${nextBook}/${nextChapter}`);
      readerRef.current?.scrollIntoView({ block: 'start' });
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [navigate, setSearchParams, book, chapter, pushHistory],
  );

  const prev = useCallback(() => {
    if (chapter > 1) return goToChapter(book, chapter - 1);
    const books = meta.data?.books ?? [];
    const index = books.findIndex((b) => b.osis === book);
    if (index > 0) goToChapter(books[index - 1].osis, books[index - 1].chapters);
  }, [book, chapter, goToChapter, meta.data]);

  const next = useCallback(() => {
    if (chapter < totalChapters) return goToChapter(book, chapter + 1);
    const books = meta.data?.books ?? [];
    const index = books.findIndex((b) => b.osis === book);
    if (index >= 0 && index < books.length - 1) goToChapter(books[index + 1].osis, 1);
  }, [book, chapter, goToChapter, meta.data, totalChapters]);

  useChapterSwipe(readerRef, prev, next, settings.swipeChapters !== false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [prev, next]);

  /* ------------------------------- seleção ------------------------------- */

  const handleVerseTap = useCallback(
    (verse: number) => {
      const now = Date.now();
      const last = lastTapRef.current;

      if (last && last.verse === verse && now - last.time < DOUBLE_TAP_MS) {
        lastTapRef.current = null;
        setSelection([verse]);
        setInitialWord(null);
        if (isWide) {
          setVersePanelOpen(true);
          setPanelTab(meta.data?.hasStrong ? 'strong' : 'commentary');
        } else if (meta.data?.hasStrong) {
          setStrongOpen(true);
        }
        return;
      }

      lastTapRef.current = { verse, time: now };
      setSelection((prevSel) =>
        prevSel.includes(verse) ? prevSel.filter((v) => v !== verse) : [...prevSel, verse].sort((a, b) => a - b),
      );
    },
    [meta.data?.hasStrong, isWide],
  );

  const handleWordTap = useCallback(
    (verse: number, wordIndex: number) => {
      setSelection([verse]);
      setInitialWord(wordIndex);
      if (isWide) {
        setVersePanelOpen(true);
        setPanelTab('strong');
      } else {
        setStrongOpen(true);
      }
    },
    [isWide],
  );

  const selectionReference = formatSelection(book, chapter, selection);
  const selectionText = selection.map((v) => verses[v - 1]).filter(Boolean).join(' ');
  const translationLabel = meta.data?.abbrev ?? translation;

  const highlightByVerse = useMemo(() => {
    const map = new Map<number, string>();
    for (const h of highlights ?? []) map.set(h.verse, h.category);
    return map;
  }, [highlights]);

  const favoriteVerses = useMemo(
    () => new Set((chapterFavorites ?? []).map((f) => f.ref.verse)),
    [chapterFavorites],
  );
  const notedVerses = useMemo(
    () => new Set((chapterNotes ?? []).map((n) => n.ref?.verse).filter(Boolean) as number[]),
    [chapterNotes],
  );

  /* -------------------------------- ações -------------------------------- */

  const applyHighlight = async (categoryId: string | null) => {
    for (const verse of selection) {
      await setHighlight(translation, book, chapter, verse, categoryId);
    }
    setSelection([]);
    notify(categoryId ? 'Marcação aplicada.' : 'Marcação removida.');
  };

  const toggleFavorites = async () => {
    let added = 0;
    let removed = 0;
    for (const verse of selection) {
      const existing = await findFavoriteFor(book, chapter, verse);
      if (existing) {
        await removeFavorite(existing.id);
        removed += 1;
      } else {
        await addFavorite({
          ref: { translation, book, chapter, verse },
          reference: `${bookName(book)} ${chapter}:${verse}`,
          text: verses[verse - 1] ?? '',
          category: 'promessas',
        });
        added += 1;
      }
    }
    notify(added ? `${added} versículo(s) nos favoritos.` : `${removed} removido(s) dos favoritos.`);
  };

  const saveNote = async () => {
    if (!noteText.trim()) return;
    await createNote({
      targetType: 'verse',
      reference: selectionReference,
      content: noteText.trim(),
      ref: {
        translation,
        book,
        chapter,
        verse: selection[0] ?? 1,
        verseEnd: selection.length > 1 ? selection[selection.length - 1] : undefined,
      },
    });
    setNoteText('');
    setNoteOpen(false);
    notify('Anotação salva.');
  };

  const createFromSelection = async (kind: 'study' | 'sermon') => {
    if (kind === 'study') {
      const study = { ...newStudy(), title: selectionReference, mainText: selectionReference, introduction: selectionText };
      await saveDoc('study', study);
      navigate(`/rhema/${study.id}`);
    } else {
      const sermon = { ...newSermon(), title: selectionReference, mainText: selectionReference, mainTextContent: selectionText };
      await saveDoc('sermon', sermon);
      navigate(`/sermoes/${sermon.id}`);
    }
  };

  const openCrossRefForVerse = (verse: number) => {
    setSelection([verse]);
    if (isWide) {
      setVersePanelOpen(true);
      setPanelTab('crossref');
    } else {
      setCrossRefOpen(true);
    }
  };

  /* ------------------------------- render -------------------------------- */

  if (catalog.loading || meta.loading) return <Spinner label="Abrindo a Bíblia…" />;

  if (chapterText.error) {
    return (
      <div className="page">
        <div className="notice" style={{ borderColor: 'var(--danger)' }}>
          <span aria-hidden="true">⚠️</span>
          <div>
            <strong>Não foi possível abrir este capítulo.</strong>
            <p className="small" style={{ marginTop: 4 }}>
              {chapterText.error.message}
            </p>
            <button className="btn btn-sm" style={{ marginTop: 'var(--sp-3)' }} onClick={chapterText.reload}>
              Tentar novamente
            </button>
          </div>
        </div>
      </div>
    );
  }

  const showColumns = activeCompareIds.length > 0 && settings.compareLayout === 'columns';
  const colCount = activeCompareIds.length + 1;

  return (
    <>
      <div className={`bible-layout${isWide && versePanelOpen && selection.length === 1 ? ' has-panel' : ''}`}>
      <div className="bible-content">
      {/* a barra acompanha a rolagem: no meio de um capítulo longo, trocar de
          livro não pode exigir subir a página inteira */}
      <div className="row reader-bar">
        <button className="reader-pill" onClick={() => setBookPicker(true)}>
          {bookName(book)} {chapter}
          <span className="dim" style={{ fontWeight: 500 }}>
            {translationLabel}
          </span>
          <span className="reader-pill-caret" aria-hidden="true">
            ▾
          </span>
          <span
            className="reader-pill-progress"
            style={{ width: `${Math.round(readingProgress * 100)}%` }}
          />
        </button>
        <button className="chip icon-only" onClick={() => setTranslationPicker(true)} aria-label="Trocar tradução">
          <Icon name="swap" size={18} />
        </button>
        <div className="spacer" />
        <button className="icon-btn" onClick={() => setReaderSettings(true)} aria-label="Ajustes de leitura">
          <span style={{ fontWeight: 700, fontSize: '0.92rem', letterSpacing: '-0.02em' }}>Aa</span>
        </button>
        {isAiEnabled() && (
          <button
            className="icon-btn"
            onClick={() => setAiChapterOpen(true)}
            aria-label="Exegese do capítulo"
          >
            <Icon name="sparkle" />
          </button>
        )}
        <button
          className="icon-btn"
          onClick={() => navigate(`/pregacao?ref=${encodeURIComponent(`${book} ${chapter}`)}`)}
          aria-label="Modo pregação"
        >
          <Icon name="preach" />
        </button>
      </div>

      {navHistory.length > 0 && (
        <div className="reader-back-bar">
          <button className="reader-back-btn" onClick={goBack}>
            <Icon name="chevron-left" size={16} />
            <span>Voltar para {navHistory[navHistory.length - 1].label}</span>
          </button>
        </div>
      )}

      <article className="reader" ref={readerRef}>
        <header className="reader-head">
          <h1 className="reader-book">{bookName(book)}</h1>
          <p className="reader-chapter-label">
            Capítulo {chapter} · {translationLabel}
          </p>
        </header>

        {chapterText.loading ? (
          <Spinner label="Carregando capítulo…" />
        ) : showColumns ? (
          /* ===== modo colunas ===== */
          <div
            className="compare-columns"
            style={{ '--compare-cols': colCount } as React.CSSProperties}
          >
            <div className="compare-columns-header">
              <span className="compare-col-head">{translationLabel}</span>
              {activeCompareIds.map((id) => (
                <span key={id} className="compare-col-head">
                  {compareAbbrevs.get(id) ?? id}
                </span>
              ))}
            </div>
            {verses.map((text, index) => {
              const verse = index + 1;
              const category = highlightByVerse.get(verse);
              return (
                <div
                  key={verse}
                  className="compare-row"
                  style={category ? (highlightVars(category) as React.CSSProperties) : undefined}
                >
                  <div
                    className={`compare-cell${category ? ' highlighted' : ''}`}
                    onClick={() => handleVerseTap(verse)}
                    role="button"
                    tabIndex={0}
                    style={category ? { background: `color-mix(in srgb, ${categoryColor(category)} 18%, transparent)` } : undefined}
                  >
                    <span className="verse-num">{verse}</span>
                    {text}
                    {chapterCrossRefs.data?.has(verse) && (
                      <span
                        className="verse-crossref-btn"
                        onClick={(e) => { e.stopPropagation(); openCrossRefForVerse(verse); }}
                        title="Referências cruzadas"
                        aria-label="Referências cruzadas"
                        role="button"
                        tabIndex={0}
                      >
                        <Icon name="cross" size={13} />
                      </span>
                    )}
                  </div>
                  {activeCompareIds.map((id) => (
                    <div key={id} className="compare-cell compare-cell-alt">
                      {compareTexts.data?.get(id)?.[index] ?? ''}
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        ) : (
          /* ===== modo padrão (parágrafo/linhas, com comparação empilhada) ===== */
          <div
            className={[
              'reader-verses',
              settings.verseLayout,
              `align-${settings.textAlign}`,
              settings.dropCap && settings.verseLayout === 'paragraph' ? 'has-drop-cap' : '',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {/* o subtítulo do 1º trecho e o título do salmo vêm antes do número
                do capítulo: acima do texto, como na Bíblia impressa */}
            {pericopes.data?.get(1) && <h3 className="pericope">{pericopes.data.get(1)}</h3>}
            {superscription.data && <span className="psalm-title">{superscription.data}</span>}
            {settings.dropCap && settings.verseLayout === 'paragraph' && verses.length > 0 && (
              <span className="chapter-drop-cap" aria-hidden="true">
                {chapter}
              </span>
            )}
            {verses.map((text, index) => {
              const verse = index + 1;
              const category = highlightByVerse.get(verse);
              // o do versículo 1 já foi desenhado acima do número do capítulo
              const heading = verse === 1 ? undefined : pericopes.data?.get(verse);
              const verseTags: StrongTag[] | undefined = chapterStrongs.data?.[index];
              const classes = [
                'verse',
                selection.includes(verse) ? 'selected' : '',
                category ? 'highlighted' : '',
              ]
                .filter(Boolean)
                .join(' ');
              return (
                <Fragment key={verse}>
                {heading && (
                  <h3 className="pericope">{heading}</h3>
                )}
                <span
                  id={`v-${verse}`}
                  className={classes}
                  style={category ? (highlightVars(category) as React.CSSProperties) : undefined}
                  onClick={() => handleVerseTap(verse)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleVerseTap(verse);
                    }
                  }}
                  aria-label={`Versículo ${verse}`}
                >
                  <span className="verse-num">{verse}</span>
                  {verseTags && verseTags.length > 0
                    ? renderVerseWords(text, verseTags, verse, handleVerseTap, handleWordTap)
                    : text}
                  {chapterCrossRefs.data?.has(verse) && (
                    <span
                      className="verse-crossref-btn"
                      onClick={(e) => { e.stopPropagation(); openCrossRefForVerse(verse); }}
                      title="Referências cruzadas"
                      aria-label="Referências cruzadas"
                      role="button"
                      tabIndex={0}
                    >
                      <Icon name="cross" size={13} />
                    </span>
                  )}
                  {favoriteVerses.has(verse) && (
                    <span className="verse-mark" title="Favorito" aria-label="Favorito">
                      <Icon name="star" size={11} filled style={{ display: 'inline', color: 'var(--accent)' }} />
                    </span>
                  )}
                  {notedVerses.has(verse) && (
                    <span className="verse-mark" title="Com anotação" aria-label="Com anotação">
                      <Icon name="note" size={11} style={{ display: 'inline', color: 'var(--text-3)' }} />
                    </span>
                  )}{' '}
                  {activeCompareIds.length > 0 && (
                    <span className="compare-stacked">
                      {activeCompareIds.map((id) => {
                        const ct = compareTexts.data?.get(id)?.[index];
                        if (!ct) return null;
                        return (
                          <span key={id} className="compare-stacked-item">
                            <span className="compare-stacked-abbrev">
                              {compareAbbrevs.get(id) ?? id}
                            </span>
                            {ct}
                          </span>
                        );
                      })}
                    </span>
                  )}
                </span>
                </Fragment>
              );
            })}
          </div>
        )}
      </article>

      <nav className="reader-nav" aria-label="Navegação de capítulos">
        <button className="btn btn-ghost" onClick={prev}>
          ← Anterior
        </button>
        <button className="reader-pill" onClick={() => setBookPicker(true)}>
          {bookName(book)} {chapter}
          <span className="dim mono-num" style={{ fontWeight: 500 }}>
            de {totalChapters}
          </span>
          <span className="reader-pill-caret" aria-hidden="true">
            ▾
          </span>
        </button>
        <button className="btn btn-ghost" onClick={next}>
          Próximo →
        </button>
      </nav>
      </div>{/* .bible-content */}

      {isWide && versePanelOpen && selection.length === 1 && (
        <VersePanel
          verse={selection[0]}
          translation={translation}
          book={book}
          chapter={chapter}
          reference={selectionReference}
          passage={selectionText}
          hasStrong={!!meta.data?.hasStrong}
          tab={panelTab}
          onTabChange={setPanelTab}
          onClose={() => { setVersePanelOpen(false); setSelection([]); }}
          onNavigate={() => { setVersePanelOpen(false); setSelection([]); }}
          initialWord={initialWord}
        />
      )}
      </div>{/* .bible-layout */}

      {selection.length > 0 && (
        <VerseActionBar
          reference={selectionReference}
          onPickHighlight={applyHighlight}
          onClear={() => setSelection([])}
          actions={[
            { id: 'fav', icon: 'star', label: 'Favoritar', onClick: toggleFavorites },
            { id: 'note', icon: 'note', label: 'Anotar', onClick: () => setNoteOpen(true) },
            ...(meta.data?.hasStrong && selection.length === 1
              ? [{ id: 'strong', icon: 'search' as const, label: 'No original', onClick: () => { setInitialWord(null); if (isWide) { setVersePanelOpen(true); setPanelTab('strong'); } else setStrongOpen(true); } }]
              : []),
            ...(selection.length === 1
              ? [{ id: 'crossref', icon: 'link' as const, label: 'Referências', onClick: () => { if (isWide) { setVersePanelOpen(true); setPanelTab('crossref'); } else setCrossRefOpen(true); } }]
              : []),
            ...(selection.length === 1
              ? [{ id: 'commentary', icon: 'book' as const, label: 'Comentários', onClick: () => { if (isWide) { setVersePanelOpen(true); setPanelTab('commentary'); } else setCommentaryOpen(true); } }]
              : []),
            ...(selection.length === 1
              ? [{ id: 'ai', icon: 'sparkle' as const, label: 'Análise', onClick: () => { if (isWide) { setVersePanelOpen(true); setPanelTab('ai'); } else setAiOpen(true); } }]
              : []),
            { id: 'share', icon: 'share', label: 'Compartilhar', onClick: () => setShareOpen(true) },
            {
              id: 'copy',
              icon: 'copy',
              label: 'Copiar',
              onClick: async () => {
                const ok = await copyToClipboard(`${selectionText}\n— ${selectionReference} (${translationLabel})`);
                notify(ok ? 'Copiado.' : 'Não foi possível copiar.', ok ? 'default' : 'error');
              },
            },
            ...(HAS_RHEMA ? [{ id: 'study', icon: 'study' as const, label: 'Rhema', onClick: () => createFromSelection('study') }] : []),
            { id: 'sermon', icon: 'sermon', label: 'Sermão', onClick: () => createFromSelection('sermon') },
          ]}
        />
      )}

      <BookPicker
        open={bookPicker}
        books={meta.data?.books ?? []}
        book={book}
        chapter={chapter}
        onClose={() => setBookPicker(false)}
        onSelect={(b, c, v) => {
          setBookPicker(false);
          goToChapter(b, c, v);
        }}
      />

      <TranslationPicker
        open={translationPicker}
        translations={catalog.data ?? []}
        current={translation}
        compareTranslations={settings.compareTranslations}
        compareLayout={settings.compareLayout}
        onClose={() => setTranslationPicker(false)}
        onSelect={(id) => update({ defaultTranslation: id })}
        onCompareToggle={(id) => {
          const list = settings.compareTranslations;
          const next = list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
          update({ compareTranslations: next });
        }}
        onCompareLayout={(layout) => update({ compareLayout: layout })}
        onImported={() => catalog.reload()}
      />

      {!isWide && selection.length === 1 && (
        <>
          <StrongSheet
            open={strongOpen}
            onClose={() => setStrongOpen(false)}
            translation={translation}
            book={book}
            chapter={chapter}
            verse={selection[0]}
            reference={selectionReference}
            initialWord={initialWord}
          />
          <CrossRefSheet
            open={crossRefOpen}
            onClose={() => setCrossRefOpen(false)}
            book={book}
            chapter={chapter}
            verse={selection[0]}
            reference={selectionReference}
            translation={translation}
          />
          <CommentarySheet
            open={commentaryOpen}
            onClose={() => setCommentaryOpen(false)}
            book={book}
            chapter={chapter}
            verse={selection[0]}
            reference={selectionReference}
            translation={translation}
          />
          <AiSheet
            open={aiOpen}
            onClose={() => setAiOpen(false)}
            book={book}
            chapter={chapter}
            verse={selection[0]}
            reference={selectionReference}
            passage={selectionText}
            translation={translation}
            onNavigate={() => { setAiOpen(false); setSelection([]); }}
          />
        </>
      )}

      <ReaderScrollbar />

      <ReaderSettingsSheet open={readerSettings} onClose={() => setReaderSettings(false)} />

      <ShareSheet
        open={shareOpen}
        onClose={() => setShareOpen(false)}
        reference={selectionReference}
        text={selectionText}
        translationLabel={translationLabel}
      />

      <Sheet
        open={noteOpen}
        title={`Anotar — ${selectionReference}`}
        onClose={() => setNoteOpen(false)}
        footer={
          <>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setNoteOpen(false)}>
              Cancelar
            </button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={saveNote}>
              Salvar anotação
            </button>
          </>
        }
      >
        <blockquote
          style={{
            fontFamily: 'var(--font-reader)',
            borderLeft: '3px solid var(--accent)',
            paddingLeft: 'var(--sp-3)',
            color: 'var(--text-2)',
            lineHeight: 1.6,
          }}
        >
          {selectionText}
        </blockquote>
        <TextArea
          label="Sua anotação"
          value={noteText}
          onChange={setNoteText}
          rows={6}
          placeholder="O que Deus falou com você neste texto?"
        />
      </Sheet>

      <AiSheet
        open={aiChapterOpen}
        onClose={() => setAiChapterOpen(false)}
        book={book}
        chapter={chapter}
        reference={`${bookName(book)} ${chapter}`}
        passage={verses.map((v, i) => `${i + 1} ${v}`).join(' ')}
        translation={translation}
        onNavigate={() => setAiChapterOpen(false)}
        chapterMode
      />
    </>
  );
}
