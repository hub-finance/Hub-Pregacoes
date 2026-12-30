import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { getAiProvider, type AiResponse, type AiTaskKind } from '../../core/ai/provider';
import { parseReference } from '../../core/bible/reference';
import { bookName } from '../../core/bible/canon';
import { getBookMeta, getChapter } from '../../core/bible/repository';
import { findAnalysis, saveAnalysis } from '../../core/data/aiAnalyses';
import { analysisText, analysisToDocument, combinedAnalysesDocument } from '../../core/ai/analysisExport';
import type { AssistantDocument } from '../../core/ai/assistantDocument';
import { bookIntroMarkdown } from '../../core/bible/bookIntros';
import { useSettings } from '../../core/settings/SettingsContext';
import { useToast } from '../../components/Toast';
import { SelectInput } from '../../components/ui';
import { Markdown } from '../assistant/Markdown';
import { previewLabel } from './VersePreview';
import { BaseLine } from './BaseLine';
import { BookCard } from './BookCard';
import { t as tr } from '../../core/i18n';

const TASKS: { id: AiTaskKind; label: string; icon: string }[] = [
  { id: 'exegese', label: 'Exegese', icon: '🔬' },
  { id: 'contexto-historico', label: 'Contexto histórico', icon: '📜' },
  // temas e referências cruzadas viraram uma só: a aba Referências já traz as do aparelho
  { id: 'ligacoes', label: 'Ligações na Bíblia', icon: '🔗' },
  { id: 'para-ensinar', label: 'Para ensinar', icon: '🎓' },
  { id: 'perguntas-de-estudo', label: 'Perguntas de estudo', icon: '❓' },
  { id: 'estrutura-de-estudo', label: 'Estrutura de estudo', icon: '📋' },
];

const CHAPTER_TASKS: { id: AiTaskKind; label: string; icon: string }[] = [
  { id: 'exegese-capitulo', label: 'Exegese do capítulo', icon: '📖' },
  { id: 'contexto-historico', label: 'Contexto histórico', icon: '📜' },
  { id: 'ligacoes', label: 'Ligações na Bíblia', icon: '🔗' },
  { id: 'estrutura-de-estudo', label: 'Estrutura de estudo', icon: '📋' },
];

/** Livro inteiro: a mesma sequência do capítulo, sobre o livro (pedido do pregador). */
const BOOK_TASKS: { id: AiTaskKind; label: string; icon: string }[] = [
  { id: 'exegese-livro', label: 'Exegese do livro', icon: '🗺️' },
  { id: 'contexto-historico', label: 'Contexto histórico', icon: '📜' },
  { id: 'ligacoes', label: 'Ligações na Bíblia', icon: '🔗' },
  { id: 'estrutura-de-estudo', label: 'Estrutura de estudo', icon: '📋' },
];

interface Props {
  book: string;
  chapter: number;
  verse?: number;
  reference: string;
  passage: string;
  translation: string;
  onNavigate: () => void;
  /** Modo capítulo: mostra tarefas de capítulo em vez de versículo. */
  chapterMode?: boolean;
}

/** As referências da análise já vêm sem colchetes: nenhuma vira botão no texto. */
const NO_REFS = new Set<string>();

interface VersePreview {
  ref: string;
  label: string;
  text: string;
}

/**
 * Leva a passagem para o Assistente bíblico, já preenchida, para um estudo em
 * seções. As análises daqui são rápidas e ficam salvas; o assistente é onde se
 * aprofunda (com IA ou sem ela, lendo materiais, montando o documento).
 */
/**
 * Depois da análise pronta: baixar em PDF ou mandar para Estudos em HTML
 * (pedido do dono). Mesmos formatos e cores do "Gerar em HTML" do assistente.
 */
function TakeStudy({ makeDoc, translation, onNavigate, heading = 'Levar este estudo' }: {
  makeDoc: () => AssistantDocument | Promise<AssistantDocument>; translation: string; onNavigate: () => void; heading?: string;
}) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const { settings } = useSettings();
  const [format, setFormat] = useState<'aula' | 'topicos' | 'a4' | 'painel' | 'analise'>('analise');
  const [palette, setPalette] = useState<'azul' | 'vermelho' | 'vinho' | 'escuro'>('azul');
  const [busy, setBusy] = useState<'' | 'estudos' | 'pdf'>('');
  const run = async (kind: 'estudos' | 'pdf') => {
    setBusy(kind);
    try {
      const doc = await makeDoc();
      if (kind === 'pdf') {
        const [{ exportDocument }, { deliverFile }] = await Promise.all([
          import('../../core/ai/assistantDocument'),
          import('../../core/export/deliver'),
        ]);
        const { blob, filename } = await exportDocument(doc, [], translation, 'pdf', settings.userName);
        notify(await deliverFile(blob, filename));
      } else {
        const { assistantHtmlFile, saveHtmlTo } = await import('../../core/ai/assistantHtml');
        const file = await assistantHtmlFile(doc, [], translation, format, palette);
        const path = await saveHtmlTo('estudos', doc.title, file);
        onNavigate();
        navigate(path);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : tr('Não foi possível levar o estudo.'));
    } finally {
      setBusy('');
    }
  };
  return (
    <div className="card stack ai-take" style={{ gap: 'var(--sp-3)' }}>
      <strong>{tr(heading)}</strong>
      <div className="grid grid-2" style={{ gap: 'var(--sp-2)' }}>
        <SelectInput
          label={tr("Formato")}
          value={format}
          onChange={(v) => setFormat(v as typeof format)}
          options={[
            { value: 'aula', label: 'Aula — folha de apostila' },
            { value: 'topicos', label: 'Mensagem por tópicos' },
            { value: 'a4', label: 'Apostila em página A4' },
            { value: 'analise', label: 'Estudo como na tela de análise (azul-claro, letra sem serifa)' },
            { value: 'painel', label: 'Estudo no estilo do app (azul-marinho e dourado)' },
          ]}
        />
        {format !== 'painel' && format !== 'analise' && <SelectInput
          label={tr("Cores")}
          value={palette}
          onChange={(v) => setPalette(v as typeof palette)}
          options={[
            { value: 'azul', label: 'Azul e dourado' },
            { value: 'vermelho', label: 'Vermelho e preto' },
            { value: 'vinho', label: 'Vinho e creme' },
            { value: 'escuro', label: 'Preto e dourado (escuro)' },
          ]}
        />}
      </div>
      <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
        <button className="btn btn-primary" disabled={!!busy} onClick={() => run('estudos')}>
          <Icon name="folder" size={18} />
          <span>{busy === 'estudos' ? tr('Gerando…') : tr('Mandar para o Centro de Estudos')}</span>
        </button>
        <button className="btn" disabled={!!busy} onClick={() => run('pdf')}>
          <Icon name="download" size={18} />
          <span>{busy === 'pdf' ? 'Gerando…' : 'Baixar PDF'}</span>
        </button>
      </div>
      <p className="small dim" style={{ margin: 0 }}>
        {tr("No Centro de Estudos ele abre no Modo Aula, com a Bíblia ao lado. Os versículos citados entram com o texto da sua Bíblia.")}
      </p>
    </div>
  );
}

/** Ordem de leitura no estudo junto: contexto, exegese, ligações, ensino, perguntas, estrutura. */
const COMBINE_ORDER: AiTaskKind[] = ['exegese-livro', 'contexto-historico', 'exegese-capitulo', 'exegese', 'ligacoes', 'para-ensinar', 'perguntas-de-estudo', 'estrutura-de-estudo'];

/**
 * Junta as análises já salvas da passagem num estudo só, em HTML ou PDF
 * (pedido do dono). Não chama a IA: usa o texto salvo no aparelho.
 */
function CombineAnalyses({ tasks, reference, translation, onNavigate }: {
  tasks: { id: AiTaskKind; label: string }[]; reference: string; translation: string; onNavigate: () => void;
}) {
  const ordered = [...tasks].sort((a, b) => COMBINE_ORDER.indexOf(a.id) - COMBINE_ORDER.indexOf(b.id));
  const [chosen, setChosen] = useState<Set<AiTaskKind>>(() => new Set(ordered.map((t) => t.id)));
  const [open, setOpen] = useState(false);
  const [withBook, setWithBook] = useState(true);
  const toggle = (id: AiTaskKind) => setChosen((prev) => {
    const next = new Set(prev);
    if (next.has(id)) next.delete(id); else next.add(id);
    return next;
  });
  const makeDoc = async () => {
    const parts: { label: string; result: AiResponse }[] = [];
    for (const t of ordered) {
      if (!chosen.has(t.id)) continue;
      const a = await findAnalysis(t.id, reference, translation);
      if (!a) continue;
      parts.push({
        label: tr(t.label),
        result: {
          segments: a.segments.map((s) => ({ kind: s.kind as 'scripture' | 'ai-comment', title: s.title, text: s.text, reference: s.reference })),
          suggestedReferences: a.suggestedReferences,
          provider: a.provider,
          disclaimer: a.disclaimer,
        },
      });
    }
    if (!parts.length) throw new Error(tr('Marque pelo menos uma análise.'));
    const book = parseReference(reference)?.book;
    const card = withBook && book ? bookIntroMarkdown(book) : '';
    return combinedAnalysesDocument(
      parts, reference, tr('Estudo'),
      card ? { label: tr('O livro de {name}', { name: bookName(book!) }), markdown: card } : undefined,
    );
  };
  if (!open) {
    return (
      <button type="button" className="btn ai-combine-btn" onClick={() => setOpen(true)}>
        <Icon name="list" size={18} />
        <span>{tr('Juntar as análises em um estudo')}</span>
      </button>
    );
  }
  return (
    <div className="card stack ai-combine" style={{ gap: 'var(--sp-2)' }}>
      <strong>{tr('Juntar as análises em um estudo')}</strong>
      <p className="small dim" style={{ margin: 0 }}>{tr('Um documento só, com as análises salvas desta passagem — sem gastar IA de novo.')}</p>
      <label className="row" style={{ gap: 'var(--sp-2)', minHeight: 44 }}>
        <input type="checkbox" checked={withBook} onChange={() => setWithBook((v) => !v)} />
        <span>{tr('Ficha do livro')}</span>
      </label>
      {ordered.map((t) => (
        <label key={t.id} className="row" style={{ gap: 'var(--sp-2)', minHeight: 44 }}>
          <input type="checkbox" checked={chosen.has(t.id)} onChange={() => toggle(t.id)} />
          <span>{tr(t.label)}</span>
        </label>
      ))}
      <TakeStudy makeDoc={makeDoc} translation={translation} onNavigate={onNavigate} heading="Levar o estudo junto" />
    </div>
  );
}

function DeepenInAssistant({ reference, onNavigate }: { reference: string; onNavigate: () => void }) {
  const navigate = useNavigate();
  const go = () => {
    onNavigate();
    const q = new URLSearchParams({ ref: reference, pedido: `Estude ${reference}.` });
    navigate(`/assistente?${q.toString()}`);
  };
  return (
    <button type="button" className="btn btn-sm btn-ghost ai-deepen" onClick={go}>
      <Icon name="bible-study" size={16} />
      <span>{tr("Aprofundar no assistente")}</span>
    </button>
  );
}

export function AiContent({
  book, reference: passageRef, passage: passageText, translation, onNavigate, chapterMode,
}: Props) {
  // no modo capítulo dá para trocar para o livro inteiro; a análise do livro
  // fica salva com o nome do livro, a mesma em qualquer capítulo dele
  const [bookMode, setBookMode] = useState(false);
  const [chapters, setChapters] = useState(0);
  useEffect(() => {
    if (!chapterMode) return;
    getBookMeta(translation, book).then((m) => setChapters(m?.chapters ?? 0)).catch(() => {});
  }, [chapterMode, translation, book]);
  const inBook = !!chapterMode && bookMode;
  const reference = inBook ? bookName(book) : passageRef;
  const passage = inBook ? '' : passageText;
  const taskList = inBook ? BOOK_TASKS : chapterMode ? CHAPTER_TASKS : TASKS;
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<AiResponse | null>(null);
  const [error, setError] = useState('');
  const [activeTask, setActiveTask] = useState<AiTaskKind | null>(null);
  const [preview, setPreview] = useState<VersePreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [fromCache, setFromCache] = useState(false);
  const abortRef = useRef(false);

  const openRef = useCallback(async (ref: string) => {
    const parsed = parseReference(ref);
    if (!parsed) return;
    setPreviewLoading(true);
    try {
      const verses = await getChapter(translation, parsed.book, parsed.chapter);
      const name = bookName(parsed.book);
      const label = parsed.verse ? `${name} ${parsed.chapter}:${parsed.verse}` : `${name} ${parsed.chapter}`;
      const text = parsed.verse ? (verses[parsed.verse - 1] ?? '') : verses.join(' ');
      setPreview({ ref, label, text });
    } catch {
      setPreview({ ref, label: ref, text: tr('Versículo não encontrado nesta tradução.') });
    } finally {
      setPreviewLoading(false);
    }
  }, [translation]);

  const loadCached = useCallback(async (task: AiTaskKind) => {
    try {
      const cached = await findAnalysis(task, reference, translation);
      if (cached && !abortRef.current) {
        setResult({
          segments: cached.segments.map((s) => ({
            kind: s.kind as 'scripture' | 'ai-comment',
            title: s.title,
            text: s.text,
            reference: s.reference,
          })),
          suggestedReferences: cached.suggestedReferences,
          provider: cached.provider,
          disclaimer: cached.disclaimer,
        });
        setFromCache(true);
        setLoading(false);
        return true;
      }
    } catch { /* sem cache — segue para a API */ }
    return false;
  }, [reference, translation]);

  // sem chave de IA a lista continua à vista (o usuário prefere assim); o toque
  // explica o que falta em vez de esconder as análises
  const [needsKey, setNeedsKey] = useState(false);

  const runTask = useCallback(async (task: AiTaskKind, forceRefresh = false) => {
    const provider = getAiProvider();
    if (!provider) {
      // a análise salva está no aparelho: abre mesmo sem chave
      abortRef.current = false;
      if (!forceRefresh && (await findAnalysis(task, reference, translation).catch(() => null))) {
        setActiveTask(task);
        setResult(null);
        setError('');
        setPreview(null);
        await loadCached(task);
        return;
      }
      setNeedsKey(true);
      return;
    }

    abortRef.current = false;
    setActiveTask(task);
    setLoading(true);
    setError('');
    setResult(null);
    setFromCache(false);
    setPreview(null);

    if (!forceRefresh) {
      const hadCache = await loadCached(task);
      if (hadCache) return;
    }

    try {
      const response = await provider.run({
        task,
        translation,
        reference,
        passage,
        bookScope: inBook ? { name: reference, chapters } : undefined,
      });
      if (!abortRef.current) {
        setResult(response);
        setFromCache(false);
        saveAnalysis({ task, reference, translation, response }).catch(() => {});
      }
    } catch (err) {
      if (!abortRef.current) {
        setError(err instanceof Error ? err.message : tr('Erro ao analisar a passagem.'));
      }
    } finally {
      if (!abortRef.current) setLoading(false);
    }
  }, [translation, reference, passage, loadCached, inBook, chapters]);

  const handleBack = () => {
    abortRef.current = true;
    setActiveTask(null);
    setResult(null);
    setError('');
    setLoading(false);
    setFromCache(false);
    setPreview(null);
  };

  // Marca nas tarefas quais já têm análise salva
  const [savedTasks, setSavedTasks] = useState<Set<AiTaskKind>>(new Set());

  useEffect(() => {
    let cancelled = false;
    async function check() {
      const found = new Set<AiTaskKind>();
      for (const t of taskList) {
        try {
          const cached = await findAnalysis(t.id, reference, translation);
          if (cached) found.add(t.id);
        } catch { /* ignora */ }
      }
      if (!cancelled) setSavedTasks(found);
    }
    check();
    return () => { cancelled = true; };
  }, [reference, translation, taskList]);

  if (activeTask) {
    return (
      <div className="stack" style={{ padding: 'var(--sp-3)', gap: 'var(--sp-3)' }}>
        <button className="btn btn-ghost btn-sm" onClick={handleBack} style={{ alignSelf: 'flex-start' }}>
          <Icon name="chevron-left" size={16} />
          <span>{tr("Voltar")}</span>
        </button>

        <p className="small dim" style={{ margin: 0 }}>
          {tr(taskList.find((t) => t.id === activeTask)?.label ?? '')} — {reference}
        </p>

        {loading && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)', padding: 'var(--sp-4) 0' }}>
            <span className="spinner" />
            <span className="small dim">{tr("Analisando…")}</span>
          </div>
        )}

        {error && (
          <div className="card" style={{ borderColor: 'var(--danger)' }}>
            <p className="small" style={{ color: 'var(--danger)', margin: 0 }}>{error}</p>
            <button className="btn btn-sm" onClick={() => runTask(activeTask, true)} style={{ marginTop: 'var(--sp-2)' }}>
              {tr("Tentar novamente")}
            </button>
          </div>
        )}

        {result && (
          <div className="stack" style={{ gap: 'var(--sp-3)' }}>
            {fromCache && (
              <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)' }}>
                <span className="small dim" style={{ fontStyle: 'italic' }}>{tr("Análise salva anteriormente")}</span>
                {getAiProvider() && (
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => runTask(activeTask, true)}
                    style={{ marginLeft: 'auto' }}
                  >
                    <Icon name="reset" size={14} />
                    <span>{tr("Gerar novamente")}</span>
                  </button>
                )}
              </div>
            )}

            {/* negrito, itálico, listas e títulos, como no assistente (antes
                os asteriscos apareciam crus) */}
            <div className="ai-segment">
              <Markdown
                text={analysisText(result)}
                validRefs={NO_REFS}
                onRef={(t) => openRef(previewLabel(t))}
              />
            </div>

            {result.suggestedReferences.length > 0 && (
              <div>
                <p className="small" style={{ fontWeight: 600, marginBottom: 'var(--sp-1)' }}>
                  {tr("Referências sugeridas")}
                </p>
                <div className="row row-wrap" style={{ gap: 'var(--sp-1)' }}>
                  {result.suggestedReferences.map((ref) => (
                    <button
                      key={ref}
                      className={`chip chip-sm${preview?.ref === ref ? ' active' : ''}`}
                      onClick={() => preview?.ref === ref ? setPreview(null) : openRef(ref)}
                      disabled={previewLoading}
                    >
                      {ref}
                    </button>
                  ))}
                </div>

                {previewLoading && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--sp-2)', marginTop: 'var(--sp-2)' }}>
                    <span className="spinner" />
                    <span className="small dim">{tr("Carregando versículo…")}</span>
                  </div>
                )}

                {preview && (
                  <div
                    className="card"
                    style={{
                      marginTop: 'var(--sp-2)',
                      background: 'var(--surface-2)',
                      borderLeft: '3px solid var(--accent)',
                      padding: 'var(--sp-3)',
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--sp-2)' }}>
                      <strong className="small">{preview.label}</strong>
                      <button className="icon-btn" onClick={() => setPreview(null)} aria-label={tr("Fechar")}>
                        <Icon name="close" size={14} />
                      </button>
                    </div>
                    <p style={{ margin: 0, lineHeight: 1.7, fontSize: '0.92rem' }}>{preview.text}</p>
                  </div>
                )}
              </div>
            )}

            <p className="small dim" style={{ fontStyle: 'italic', margin: 0 }}>
              {result.disclaimer}
            </p>
            {activeTask && (
              <TakeStudy
                makeDoc={() => analysisToDocument(result, tr(taskList.find((t) => t.id === activeTask)?.label ?? 'Estudo'), reference)}
                translation={translation}
                onNavigate={onNavigate}
              />
            )}
            <DeepenInAssistant reference={reference} onNavigate={onNavigate} />
            <p className="small dim" style={{ margin: 0 }}>
              {tr("Fonte:")} {result.provider}
            </p>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="stack" style={{ padding: 'var(--sp-3)', gap: 'var(--sp-2)' }}>
      {chapterMode && (
        <div className="tabs ai-scope" role="group" aria-label={tr('Alcance da análise')}>
          <button type="button" className={`tab${!bookMode ? ' active' : ''}`} aria-pressed={!bookMode} onClick={() => setBookMode(false)}>
            {tr('Capítulo')}
          </button>
          <button type="button" className={`tab${bookMode ? ' active' : ''}`} aria-pressed={bookMode} onClick={() => setBookMode(true)}>
            {tr('Livro inteiro')}
          </button>
        </div>
      )}
      <p className="small dim" style={{ margin: 0 }}>
        {tr("Escolha uma análise para")} <strong>{reference}</strong>
      </p>

      <BookCard reference={reference} />
      {!inBook && <BaseLine reference={reference} chapterMode={chapterMode} />}

      <div className="stack" style={{ gap: 'var(--sp-1)' }}>
        {taskList.map((task) => (
          <button
            key={task.id}
            className="ai-task-btn"
            onClick={() => runTask(task.id)}
          >
            <span className="ai-task-icon">{task.icon}</span>
            <span>{tr(task.label)}</span>
            {savedTasks.has(task.id) && (
              <span className="small dim" style={{ marginLeft: 'auto', marginRight: 'var(--sp-2)', fontSize: '0.72rem' }}>
                {tr("salva")}
              </span>
            )}
            <Icon name="chevron-right" size={16} />
          </button>
        ))}
      </div>

      {savedTasks.size >= 2 && (
        <CombineAnalyses
          key={reference + [...savedTasks].join()}
          tasks={taskList.filter((t) => savedTasks.has(t.id))}
          reference={reference}
          translation={translation}
          onNavigate={onNavigate}
        />
      )}

      {needsKey && (
        <div className="notice ai-needs-key" role="status">
          <p className="small" style={{ margin: 0 }}>
            {tr("As análises usam IA, e este aparelho ainda não tem uma chave ativa. Coloque a sua chave do ChatGPT, do Claude ou do Gemini em Configurações › IA — chaves de API.")}
          </p>
          <Link className="btn btn-sm btn-primary" to="/config" onClick={onNavigate}>
            {tr("Configurar a IA")}
          </Link>
        </div>
      )}

      <p className="small dim" style={{ margin: 0, marginTop: 'var(--sp-2)' }}>
        {tr("A análise gera comentários sobre a passagem. O texto bíblico vem sempre do repositório local.")}
      </p>

      <div className="ai-deepen-box">
        <DeepenInAssistant reference={reference} onNavigate={onNavigate} />
        <span className="small dim">{tr("Estudo em seções, com os seus materiais — também sem IA.")}</span>
      </div>
    </div>
  );
}
