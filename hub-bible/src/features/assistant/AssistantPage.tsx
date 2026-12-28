import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { ConfirmDialog, PageHeader } from '../../components/ui';
import { Sheet } from '../../components/Sheet';
import { SidePanel } from '../../components/SidePanel';
import { TextSizeControl } from '../../components/TextSizeControl';
import { useToast } from '../../components/Toast';
import { useIsWide } from '../../hooks';
import { READER_FONT_OPTIONS, useSettings, type ReaderFont } from '../../core/settings/SettingsContext';
import { AI_DISCLAIMER, isAiEnabled } from '../../core/ai/provider';
import {
  draftDocumentText,
  REVISION_LABEL,
  runAssistant,
  type AssistantDepth,
  type AssistantStage,
  type AssistantMessage,
  type AssistantMode,
} from '../../core/ai/assistant';
import {
  conversationTitle,
  listConversations,
  newConversation,
  removeConversation,
  saveConversation,
  type AssistantConversation,
} from '../../core/data/assistant';
import { createNote } from '../../core/data/notes';
import { formatReference, parseReference } from '../../core/bible/reference';
import { VersePreview, previewLabel, type PreviewTarget } from '../bible/VersePreview';
import { Markdown, markdownToPlain } from './Markdown';
import { DocumentEditor } from './DocumentEditor';
import { LexiconPanel } from './LexiconPanel';
import { buildStudyWithoutAi } from '../../core/data/studyEngine';
import {
  getMaterial,
  importMaterial,
  listMaterials,
  removeMaterial,
  renameMaterial,
  type MaterialSummary,
} from '../../core/data/assistantMaterials';
import { documentFromAnswers, withNewAnswers, GOAL_LABEL, splitTitle, type AssistantDocument, type AssistantGoal } from '../../core/ai/assistantDocument';
import { locale } from '../../core/i18n';
import { t } from '../../core/i18n';

const MODES: { id: AssistantMode; label: string }[] = [
  { id: 'livre', label: 'Pedido livre' },
  { id: 'auditoria', label: 'Conferir interpretação' },
];

const GOALS: { id: AssistantGoal; hint: string }[] = [
  { id: 'livre', hint: 'Tirar uma dúvida, estudar uma palavra, um versículo ou um tema.' },
  { id: 'estudo', hint: 'Estudo em seções: texto, contexto, original, doutrina, Cristo e aplicação.' },
  { id: 'mensagem', hint: 'Para acompanhar a aula: texto-base, ideia central, pontos com versículos, perguntas para refletir e espaço para anotar.' },
  { id: 'pregacao', hint: 'Mensagem para pregar: tema, texto-base, introdução, proposição, pontos, aplicação, conclusão e apelo.' },
  { id: 'resumo', hint: 'O essencial em poucos pontos, com os textos-chave.' },
];

type Engine = 'ia' | 'aparelho';

/** Pedido padrão quando há material e a caixa ficou vazia. */
const MATERIAL_REQUEST: Record<AssistantGoal | 'auditoria', string> = {
  livre: 'Estude este material.',
  estudo: 'Faça um estudo sistemático deste material.',
  mensagem: 'Monte uma folha de apoio a partir deste material.',
  pregacao: 'Monte uma pregação a partir deste material.',
  resumo: 'Resuma este material.',
  auditoria: 'Confira este material: onde o autor está bem sustentado pelo texto e onde não está.',
};

const DEPTHS: { id: AssistantDepth; label: string }[] = [
  { id: 'auto', label: 'Automática' },
  { id: 'objetivo', label: 'Objetiva' },
  { id: 'profundo', label: 'Profunda' },
];

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // WebView antiga sem a API de área de transferência
    const area = document.createElement('textarea');
    area.value = text;
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    area.remove();
    return ok;
  }
}

export default function AssistantPage() {
  const { settings, update } = useSettings();
  const { notify } = useToast();
  const isWide = useIsWide();
  const translation = settings.defaultTranslation;

  const [conv, setConv] = useState<AssistantConversation>(() => newConversation());
  const [history, setHistory] = useState<AssistantConversation[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [toRemove, setToRemove] = useState<AssistantConversation | null>(null);

  const [mode, setMode] = useState<AssistantMode>('livre');
  const [depth, setDepth] = useState<AssistantDepth>('auto');
  const [text, setText] = useState('');
  const [passage, setPassage] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<PreviewTarget | null>(null);
  // consulta ao léxico aberta no painel (null = fechado)
  const [lexicon, setLexicon] = useState<string | null>(null);
  // refazendo a última resposta: o aviso de espera fala disso
  const [redoing, setRedoing] = useState(false);
  // a resposta passa pelo revisor doutrinário: o aviso de espera diz em que etapa está
  const [stage, setStage] = useState<AssistantStage | null>(null);
  const [view, setView] = useState<'conversa' | 'documento'>('conversa');
  const goal: AssistantGoal = conv.goal ?? 'livre';
  const saveTimer = useRef<number | undefined>(undefined);
  const [docWorking, setDocWorking] = useState(false);
  const [docStage, setDocStage] = useState<AssistantStage | null>(null);
  // a IA demora: quando ela volta, o documento é aplicado sobre a conversa atual
  const convRef = useRef(conv);
  convRef.current = conv;

  const lastAnswer = useRef<HTMLDivElement | null>(null);
  const enabled = isAiEnabled();
  // como o Hub Resumos: com IA quando houver chave; sem ela, o motor do aparelho
  const [enginePick, setEnginePick] = useState<Engine>('ia');
  const [materials, setMaterials] = useState<MaterialSummary[]>([]);
  const [materialId, setMaterialId] = useState('');
  const [materialId2, setMaterialId2] = useState('');
  const [materialBusy, setMaterialBusy] = useState('');
  const [materialsOpen, setMaterialsOpen] = useState(false);
  const [materialToRemove, setMaterialToRemove] = useState<MaterialSummary | null>(null);
  const fileInput = useRef<HTMLInputElement | null>(null);
  const selectedMaterial = materials.find((m) => m.id === materialId) ?? null;
  // o segundo só vale junto com o primeiro, e nunca o mesmo arquivo duas vezes
  const selectedMaterial2 = selectedMaterial && materialId2 !== materialId
    ? materials.find((m) => m.id === materialId2) ?? null
    : null;
  const refreshMaterials = useCallback(() => {
    listMaterials().then(setMaterials).catch(() => setMaterials([]));
  }, []);
  useEffect(refreshMaterials, [refreshMaterials]);
  const engine: Engine = enabled ? enginePick : 'aparelho';

  const refreshHistory = useCallback(() => {
    listConversations().then(setHistory).catch(() => setHistory([]));
  }, []);
  useEffect(refreshHistory, [refreshHistory]);

  const position = settings.lastPosition;
  const positionLabel = position
    ? formatReference({ book: position.book, chapter: position.chapter, verse: position.verse })
    : '';

  const passageInvalid = passage.trim() !== '' && !parseReference(passage);

  // Vindo do leitor ("Aprofundar no assistente"): passagem e pedido já
  // preenchidos, como estudo em seções. Não envia sozinho — com IA, enviar
  // gasta a chave; o pregador confere e toca em Estudar. Os parâmetros saem do
  // endereço para não preencher de novo ao recarregar.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    const ref = params.get('ref');
    if (!ref) return;
    setPassage(ref);
    setText(params.get('pedido') ?? '');
    setMode('livre');
    setConv((c) => (c.messages.length ? c : { ...c, goal: 'estudo' }));
    setParams({}, { replace: true });
  }, [params, setParams]);

  const send = async (override?: string) => {
    const typed = (override ?? text).trim();
    // com um material escolhido, dá para pedir sem escrever: o pedido padrão vale
    const request = typed || (selectedMaterial ? t(MATERIAL_REQUEST[mode === 'auditoria' ? 'auditoria' : goal]) : '');
    if (!request || loading || passageInvalid) return;
    setLoading(true);
    setError('');
    const userMsg: AssistantMessage = {
      role: 'user', content: request, mode, depth, passage: passage.trim() || undefined,
      material: selectedMaterial2 ? `${selectedMaterial?.title} + ${selectedMaterial2.title}` : selectedMaterial?.title,
      materialId: selectedMaterial?.id,
      materialId2: selectedMaterial2?.id,
      at: Date.now(),
    };
    // a pergunta aparece na hora; só entra na conversa salva com a resposta
    const pending = { ...conv, messages: [...conv.messages, userMsg] };
    setConv(pending);
    setText('');
    try {
      const material = materialId ? await getMaterial(materialId) : null;
      if (materialId && !material) throw new Error(t("O material escolhido não está mais no aparelho."));
      const material2 = selectedMaterial2 ? await getMaterial(selectedMaterial2.id) : null;
      if (selectedMaterial2 && !material2) throw new Error(t("O segundo material não está mais no aparelho."));
      const answer = engine === 'ia'
        ? await runAssistant({ text: request, mode, depth, passage, translation, history: conv.messages, goal, material, material2, onStage: setStage })
        : await buildStudyWithoutAi({ text: request, mode, depth, passage, translation, goal, material, material2 });
      const done: AssistantConversation = {
        ...pending,
        title: conv.title || conversationTitle(request),
        messages: [...pending.messages, {
          role: 'assistant', content: answer.content, validRefs: answer.validRefs, sources: answer.sources, engine, at: Date.now(),
          revision: 'revision' in answer ? (answer.revision as AssistantMessage['revision']) : undefined,
        }],
      };
      setConv(done);
      await saveConversation(done);
      refreshHistory();
      requestAnimationFrame(() => lastAnswer.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      setConv(conv);
      setText(request);
      setError(err instanceof Error ? err.message : engine === 'ia' ? t("Não foi possível falar com a IA.") : t("Não foi possível montar o estudo."));
    } finally {
      setLoading(false);
      setStage(null);
    }
  };

  /**
   * Refaz a última resposta da IA com o mesmo pedido e as mesmas escolhas. A
   * nova entra no lugar da antiga, que fica guardada para voltar.
   */
  const redo = async () => {
    const last = conv.messages.length - 1;
    const answer = conv.messages[last];
    const asked = conv.messages[last - 1];
    if (loading || engine !== 'ia' || answer?.role !== 'assistant' || asked?.role !== 'user') return;
    setLoading(true);
    setRedoing(true);
    setError('');
    try {
      // conversas antigas guardaram só o título do material
      const byTitle = (title?: string) => materials.find((m) => m.title === title)?.id;
      const titles = asked.material?.split(' + ') ?? [];
      const id1 = asked.materialId ?? (titles.length === 1 ? byTitle(asked.material) : byTitle(titles[0]));
      const id2 = asked.materialId2 ?? (titles.length === 2 ? byTitle(titles[1]) : undefined);
      const material = id1 ? await getMaterial(id1) : null;
      if (asked.material && !material) throw new Error(t("O material deste pedido não está mais no aparelho."));
      const material2 = id2 ? await getMaterial(id2) : null;
      const fresh = await runAssistant({
        text: asked.content,
        mode: asked.mode ?? 'livre',
        depth: asked.depth ?? 'auto',
        passage: asked.passage ?? '',
        translation,
        history: conv.messages.slice(0, last - 1),
        goal,
        material,
        material2,
        onStage: setStage,
      });
      const done: AssistantConversation = {
        ...conv,
        messages: [...conv.messages.slice(0, last), {
          role: 'assistant', content: fresh.content, validRefs: fresh.validRefs, sources: fresh.sources, engine: 'ia', at: Date.now(),
          revision: fresh.revision,
          previous: { content: answer.content, validRefs: answer.validRefs, sources: answer.sources, revision: answer.revision, at: answer.at },
        }],
      };
      setConv(done);
      await saveConversation(done);
      refreshHistory();
      notify(t("Estudo refeito. Se preferir o anterior, toque em \"Voltar à versão anterior\"."));
      requestAnimationFrame(() => lastAnswer.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    } catch (err) {
      setError(err instanceof Error ? err.message : t("Não foi possível refazer com a IA."));
    } finally {
      setLoading(false);
      setRedoing(false);
      setStage(null);
    }
  };

  /** Troca a resposta pela versão guardada (e guarda a atual, para trocar de volta). */
  const swapVersion = async () => {
    const last = conv.messages.length - 1;
    const m = conv.messages[last];
    if (!m?.previous || loading) return;
    const done: AssistantConversation = {
      ...conv,
      messages: [...conv.messages.slice(0, last), {
        ...m,
        content: m.previous.content, validRefs: m.previous.validRefs, sources: m.previous.sources, revision: m.previous.revision, at: m.previous.at,
        previous: { content: m.content, validRefs: m.validRefs, sources: m.sources, revision: m.revision, at: m.at },
      }],
    };
    setConv(done);
    await saveConversation(done);
  };

  const startNew = () => {
    setView('conversa');
    setConv(newConversation());
    setText('');
    // conversa nova, foco novo: a passagem do pedido anterior não vale mais
    setPassage('');
    setError('');
    setPreview(null);
  };

  const openConversation = (c: AssistantConversation) => {
    setView('conversa');
    setConv(c);
    setHistoryOpen(false);
    setError('');
    setPreview(null);
  };

  const confirmRemove = async () => {
    if (!toRemove) return;
    await removeConversation(toRemove.id);
    if (toRemove.id === conv.id) startNew();
    setToRemove(null);
    refreshHistory();
  };

  const saveAsNote = async (answer: AssistantMessage, question?: AssistantMessage) => {
    const parsed = question?.passage ? parseReference(question.passage) : null;
    await createNote({
      targetType: 'free',
      reference: parsed ? formatReference(parsed) : t("Assistente bíblico"),
      title: conversationTitle(question?.content ?? conv.title ?? t("Assistente bíblico")),
      content: `${question ? `${t('Pedido:')} ${question.content}\n\n` : ''}${markdownToPlain(answer.content)}\n\n— ${t('Gerado pelo Assistente bíblico (IA).')} ${t(AI_DISCLAIMER)}`,
      tags: ['assistente'],
    });
    notify(t("Salvo nas anotações."));
  };

  const copyAnswer = async (answer: AssistantMessage) => {
    const ok = await copyText(markdownToPlain(answer.content));
    notify(ok ? 'Resposta copiada.' : t("Não foi possível copiar neste aparelho."));
  };

  /** Edições do documento: na tela na hora, gravadas logo depois de parar de digitar. */
  const updateDocument = (doc: AssistantDocument) => {
    const next = { ...convRef.current, document: doc };
    setConv(next);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      saveConversation(next).then(refreshHistory).catch(() => notify(t("Não foi possível salvar o documento.")));
    }, 500);
  };
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  /** Mudança vinda da IA: aplica e grava na hora, guardando a versão anterior. */
  const commitDocument = async (doc: AssistantDocument) => {
    window.clearTimeout(saveTimer.current);
    const next = { ...convRef.current, document: doc };
    setConv(next);
    await saveConversation(next).catch(() => notify(t("Não foi possível salvar o documento.")));
    refreshHistory();
  };

  const lastPassage = () => [...conv.messages].reverse().find((m) => m.role === 'user' && m.passage)?.passage;

  /** A IA redige o documento inteiro, corrido, a partir da conversa. */
  const draftWithAi = async (base: AssistantDocument) => {
    setDocWorking(true);
    try {
      const out = await draftDocumentText({
        goal: base.goal, history: convRef.current.messages, translation, passage: lastPassage(), onStage: setDocStage,
      });
      const { title, body } = splitTitle(out.content);
      await commitDocument({
        ...base,
        title: base.manual && title ? title : base.title,
        text: body,
        previousText: base.text,
        validRefs: out.validRefs,
        // o texto da IA cita os versículos só pela referência: eles entram no fim
        includeVerses: base.manual ? true : base.includeVerses,
        manual: false,
        revision: out.revision,
        // a IA redigiu a partir da conversa inteira
        answers: convRef.current.messages.filter((m) => m.role === 'assistant').length,
        updatedAt: Date.now(),
      });
    } catch (err) {
      notify(err instanceof Error ? err.message : t("A IA não conseguiu redigir o documento."));
    } finally {
      setDocWorking(false);
      setDocStage(null);
    }
  };

  const reviseWithAi = async (request: string): Promise<boolean> => {
    const doc = convRef.current.document;
    if (!doc) return false;
    setDocWorking(true);
    try {
      const out = await draftDocumentText({
        goal: doc.goal, history: convRef.current.messages, translation, passage: lastPassage(),
        current: `# ${doc.title}\n\n${doc.text}`, request, onStage: setDocStage,
      });
      const { body } = splitTitle(out.content);
      await commitDocument({
        ...doc,
        text: body,
        previousText: doc.text,
        validRefs: [...new Set([...doc.validRefs, ...out.validRefs])],
        revision: out.revision,
        updatedAt: Date.now(),
      });
      return true;
    } catch (err) {
      notify(err instanceof Error ? err.message : t("A IA não conseguiu ajustar o documento."));
      return false;
    } finally {
      setDocWorking(false);
      setDocStage(null);
    }
  };

  const openDocument = async () => {
    setPreview(null);
    setView('documento');
    if (conv.document) {
      // respostas que chegaram depois de o documento ser montado entram no fim
      const next = withNewAnswers(conv.document, conv.messages);
      if (next) {
        await commitDocument(next);
        if (next.text !== conv.document.text) notify(t("As respostas novas da conversa entraram no fim do documento."));
      }
      return;
    }
    // o texto da conversa, como está: o pregador achou o que já veio bom e não
    // quer a IA reescrevendo (e gastando) só para montar o arquivo. Redigir de
    // novo fica como escolha dele, no documento, com Desfazer.
    await commitDocument(documentFromAnswers(conv.title, goal, conv.messages));
  };

  const hasAnswer = conv.messages.some((m) => m.role === 'assistant');

  const onPickFile = async (file: File | undefined) => {
    if (!file) return;
    setMaterialBusy(t("Lendo o arquivo…"));
    try {
      const m = await importMaterial(file, (msg) => setMaterialBusy(msg));
      refreshMaterials();
      setMaterialId(m.id);
      notify(t(m.parts.length === 1 ? '{titulo}: 1 parte lida. Fica só neste aparelho.' : '{titulo}: {n} partes lidas. Fica só neste aparelho.', { titulo: m.title, n: m.parts.length }));
    } catch (err) {
      notify(err instanceof Error ? err.message : t("Não foi possível ler o arquivo."));
    } finally {
      setMaterialBusy('');
      if (fileInput.current) fileInput.current.value = '';
    }
  };

  const confirmRemoveMaterial = async () => {
    if (!materialToRemove) return;
    await removeMaterial(materialToRemove.id);
    if (materialToRemove.id === materialId) setMaterialId('');
    if (materialToRemove.id === materialId2) setMaterialId2('');
    setMaterialToRemove(null);
    refreshMaterials();
  };

  const openRef = useCallback((target: PreviewTarget) => setPreview(target), []);
  const openStrong = useCallback((code: string) => setLexicon(code), []);

  const lastAssistantIndex = useMemo(() => {
    for (let i = conv.messages.length - 1; i >= 0; i--) if (conv.messages[i].role === 'assistant') return i;
    return -1;
  }, [conv.messages]);

  const composer = (
    <form
          className="card assistant-composer"
          onSubmit={(e) => { e.preventDefault(); send(); }}
        >
          <div className="tabs" role="tablist" aria-label={t("Tipo de pedido")}>
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                className={`tab${mode === m.id ? ' active' : ''}`}
                onClick={() => setMode(m.id)}
              >
                {t(m.label)}
              </button>
            ))}
          </div>
  
          <div className="field">
            <label htmlFor="assistant-text">
              {mode === 'auditoria' ? t("Cole a interpretação ou o trecho da mensagem") : t("O que você quer estudar?")}
            </label>
            <textarea
              id="assistant-text"
              className="textarea"
              rows={mode === 'auditoria' ? 7 : 3}
              value={text}
              placeholder={mode === 'auditoria'
                ? t("Ex.: Em Marcos 11:23 a palavra falada tem poder por si mesma, por isso…")
                : t("Ex.: Qual a diferença entre justificação e santificação?")}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); send(); }
              }}
            />
          </div>
  
          <div className="field">
            <label htmlFor="assistant-material">{t("Material (opcional) — livro, apostila, estudo ou mensagem")}</label>
            <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
              <select
                id="assistant-material"
                className="select assistant-material-select"
                value={materialId}
                onChange={(e) => setMaterialId(e.target.value)}
              >
                <option value="">{t("Nenhum")}</option>
                {materials.map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
              <button type="button" className="btn btn-sm" disabled={!!materialBusy} onClick={() => fileInput.current?.click()}>
                <Icon name="upload" size={16} />
                <span>{materialBusy ? t("Lendo…") : t("Importar PDF ou Word")}</span>
              </button>
              <input
                ref={fileInput}
                type="file"
                accept=".pdf,.docx,.doc,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                hidden
                onChange={(e) => onPickFile(e.target.files?.[0])}
              />
            </div>
            {materialBusy && <span className="small dim">{materialBusy}</span>}
            {selectedMaterial && !materialBusy && (
              <span className="small dim">
                {selectedMaterial.parts} {selectedMaterial.parts === 1 ? 'parte' : 'partes'} · {selectedMaterial.words.toLocaleString(locale())} {t("palavras.")}
                {' '}{t("Pode tocar em Estudar sem escrever nada, ou pedir uma parte (\"estude a parte 3\").")}
              </span>
            )}
          </div>

          {selectedMaterial && materials.length > 1 && (
            <div className="field">
              <label htmlFor="assistant-material-2">{t("Segundo material (opcional) — os dois lidos juntos")}</label>
              <select
                id="assistant-material-2"
                className="select assistant-material-select"
                value={selectedMaterial2 ? materialId2 : ''}
                onChange={(e) => setMaterialId2(e.target.value)}
              >
                <option value="">{t("Nenhum")}</option>
                {materials.filter((m) => m.id !== materialId).map((m) => (
                  <option key={m.id} value={m.id}>{m.title}</option>
                ))}
              </select>
              {selectedMaterial2 && (
                <span className="small dim">
                  {t("O estudo cruza os dois: primeiro os textos que ambos citam, depois o que cada um acrescenta.")}
                </span>
              )}
            </div>
          )}

          <div className="assistant-options">
            <div className="field" style={{ flex: '1 1 220px' }}>
              <label htmlFor="assistant-passage">{t("Passagem em foco (opcional)")}</label>
              <div className="row" style={{ gap: 'var(--sp-2)' }}>
                <input
                  id="assistant-passage"
                  className="input"
                  value={passage}
                  placeholder={t("Ex.: Romanos 5:1-5")}
                  aria-invalid={passageInvalid}
                  onChange={(e) => setPassage(e.target.value)}
                />
                {position && (
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={() => setPassage(positionLabel)}
                    title={`Usar ${positionLabel}`}
                  >
                    <Icon name="book" size={16} />
                    <span>{t("Onde parei")}</span>
                  </button>
                )}
              </div>
              {passageInvalid && <span className="small" style={{ color: 'var(--danger)' }}>{t("Referência não reconhecida.")}</span>}
            </div>
  
            <div className="field">
              <label id="assistant-depth">{t("Profundidade")}</label>
              <div className="row row-wrap" role="radiogroup" aria-labelledby="assistant-depth" style={{ gap: 'var(--sp-2)' }}>
                {DEPTHS.map((d) => (
                  <button
                    key={d.id}
                    type="button"
                    role="radio"
                    aria-checked={depth === d.id}
                    className={`chip${depth === d.id ? ' active' : ''}`}
                    onClick={() => setDepth(d.id)}
                  >
                    {t(d.label)}
                  </button>
                ))}
              </div>
            </div>
          </div>
  
          <div className="field">
            <label id="assistant-engine">{t("Como produzir")}</label>
            <div className="row row-wrap" role="radiogroup" aria-labelledby="assistant-engine" style={{ gap: 'var(--sp-2)' }}>
              <button
                type="button"
                role="radio"
                aria-checked={engine === 'ia'}
                disabled={!enabled}
                className={`chip${engine === 'ia' ? ' active' : ''}`}
                onClick={() => setEnginePick('ia')}
              >
                {t("Com IA")}
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={engine === 'aparelho'}
                className={`chip${engine === 'aparelho' ? ' active' : ''}`}
                onClick={() => setEnginePick('aparelho')}
              >
                {t("Sem IA — dados do aparelho")}
              </button>
            </div>
            {!enabled && (
              <span className="small dim">
                {t("Sem chave de IA, o estudo é montado com a sua Bíblia, o léxico, o dicionário, a tipologia e os guias.")}{' '}
                <Link to="/config">{t("Configurar a IA")}</Link>
              </span>
            )}
          </div>
  
          <div className="row row-wrap" style={{ gap: 'var(--sp-2)', justifyContent: 'space-between' }}>
            <span className="small dim">
              {engine === 'ia'
                ? t("A IA recebe o texto da Bíblia, o léxico e o dicionário do aparelho. Confira sempre com a Escritura.")
                : t("Nada é inventado: só o que está nas fontes do aparelho. A interpretação e a aplicação ficam para você.")}
            </span>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={loading || (!text.trim() && !selectedMaterial) || passageInvalid}
            >
              <Icon name={engine === 'ia' ? 'sparkle' : 'book'} size={18} />
              <span>{loading ? t("Estudando…") : conv.messages.length ? t('Continuar') : t('Estudar')}</span>
            </button>
          </div>
        </form>
  );

  // o versículo em cima e, logo abaixo, o léxico das palavras dele
  const previewBody = preview ? (
    <>
      <VersePreview
        target={preview}
        translation={translation}
        onBack={() => setPreview(null)}
        onNavigate={() => { setPreview(null); setLexicon(null); }}
      />
      <LexiconPanel translation={translation} query={lexicon ?? ''} onQuery={setLexicon} onRef={setPreview} passage={preview} />
    </>
  ) : lexicon !== null ? (
    <LexiconPanel translation={translation} query={lexicon} onQuery={setLexicon} onRef={setPreview} />
  ) : null;
  const panelOpen = !!preview || lexicon !== null;
  const panelTitle = preview ? previewLabel(preview) : t("Léxico grego e hebraico");
  const closePanel = () => { setPreview(null); setLexicon(null); };

  return (
    <div className={`page assistant-layout${isWide && panelOpen ? ' has-panel page-wide' : ''}`}>
      <div className="assistant-main">
      <PageHeader
        title={t("Assistente bíblico")}
        lead={t("Pesquisa, exegese e doutrina na linha da Palavra da Fé. A Escritura primeiro; você no comando.")}
      />
      {/* os botões ficam numa linha própria: ao lado do título, no celular, espremiam o texto */}
      <div className="row row-wrap assistant-toolbar">
        <label className="assistant-font">
          <span>{t("Letra")}</span>
          <select
            className="select"
            value={settings.assistantFont}
            onChange={(e) => update({ assistantFont: e.target.value as ReaderFont })}
            aria-label={t("Letra das respostas e do documento")}
          >
            {READER_FONT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label)}</option>)}
          </select>
        </label>
        <TextSizeControl />
        <button className="btn btn-sm" onClick={() => { setPreview(null); setLexicon((q) => q ?? ''); }}>
          <Icon name="dictionary" size={16} />
          <span>{t("Léxico")}</span>
        </button>
        <button className="btn btn-sm" onClick={() => setHistoryOpen(true)}>
          <Icon name="list" size={16} />
          <span>{t("Conversas")}{history.length ? ` (${history.length})` : ''}</span>
        </button>
        {materials.length > 0 && (
          <button className="btn btn-sm" onClick={() => setMaterialsOpen(true)}>
            <Icon name="folder" size={16} />
            <span>{t("Materiais (")}{materials.length})</span>
          </button>
        )}
        {conv.messages.length > 0 && (
          <button className="btn btn-sm" onClick={startNew}>
            <Icon name="plus" size={16} />
            <span>{t("Nova conversa")}</span>
          </button>
        )}
        {hasAnswer && view === 'conversa' && (
          <button className="btn btn-sm btn-primary" onClick={openDocument}>
            <Icon name="note" size={16} />
            <span>{conv.document ? t("Abrir documento") : t("Montar documento")}</span>
          </button>
        )}
      </div>

      {conv.document && (
        <div className="tabs assistant-view-tabs" role="tablist" aria-label={t("Conversa ou documento")}>
          <button type="button" role="tab" aria-selected={view === 'conversa'} className={`tab${view === 'conversa' ? ' active' : ''}`} onClick={() => setView('conversa')}>
            {t("Conversa")}
          </button>
          <button type="button" role="tab" aria-selected={view === 'documento'} className={`tab${view === 'documento' ? ' active' : ''}`} onClick={openDocument}>
            {t("Documento ·")} {t(GOAL_LABEL[conv.document.goal])}
          </button>
        </div>
      )}

      {view === 'documento' && conv.document ? (
        <DocumentEditor
          doc={conv.document}
          messages={conv.messages}
          translation={translation}
          author={settings.userName}
          aiEnabled={enabled}
          working={docWorking}
          stage={docStage}
          onChange={updateDocument}
          onRevise={reviseWithAi}
          onRedraft={() => conv.document && draftWithAi(conv.document)}
          onRef={openRef}
        />
      ) : (<>

      {conv.messages.length === 0 && (
        <section className="assistant-goal-pick">
          <div className="row row-wrap" role="radiogroup" aria-label={t("O que você vai construir")} style={{ gap: 'var(--sp-2)' }}>
            {GOALS.map((g) => (
              <button
                key={g.id}
                type="button"
                role="radio"
                aria-checked={goal === g.id}
                className={`chip${goal === g.id ? ' active' : ''}`}
                onClick={() => setConv({ ...conv, goal: g.id })}
              >
                {t(GOAL_LABEL[g.id])}
              </button>
            ))}
          </div>
          <p className="small dim" style={{ margin: 'var(--sp-2) 0 0' }}>{t(GOALS.find((g) => g.id === goal)?.hint ?? '')}</p>
        </section>
      )}

      {conv.messages.length === 0 && composer}

      {conv.messages.length > 0 && goal !== 'livre' && (
        <p className="small dim" style={{ marginTop: 0 }}>
          {t("Construindo:")} <strong>{t(GOAL_LABEL[goal])}</strong>{t(". Converse e refine; quando estiver bom, toque em \"")}{conv.document ? t("Abrir documento") : t("Montar documento")}".
        </p>
      )}

      {conv.messages.length > 0 && (
        <section className="assistant-thread" aria-live="polite">
          {conv.messages.map((m, i) => (
            m.role === 'user' ? (
              <div key={i} className="assistant-msg user">
                <div className="assistant-msg-meta small dim">
                  {m.mode === 'auditoria' ? t("Conferir interpretação") : t('Pedido')}
                  {m.passage ? ` · ${m.passage}` : ''}
                  {m.material ? ` · ${t('Material:')} ${m.material}` : ''}
                  {m.depth && m.depth !== 'auto' ? ` · ${t(DEPTHS.find((d) => d.id === m.depth)?.label ?? '')}` : ''}
                </div>
                <p style={{ margin: 0, whiteSpace: 'pre-wrap' }}>{m.content}</p>
              </div>
            ) : (
              <div key={i} className="assistant-msg ai" ref={i === lastAssistantIndex ? lastAnswer : undefined}>
                <div className="row assistant-msg-head">
                  <span className="badge">{m.engine === 'aparelho' ? t("Montado do aparelho, sem IA") : t("Comentário da IA")}</span>
                  {m.sources && m.sources.length > 0 && (
                    <span className="small dim truncate">{m.engine === 'aparelho' ? t('Fontes') : t("Com dados do aparelho")}: {m.sources.join(', ')}</span>
                  )}
                </div>
                <Markdown text={m.content} validRefs={new Set(m.validRefs ?? [])} onRef={openRef} onStrong={openStrong} />
                {m.revision && (
                  <details className="assistant-revision">
                    <summary className="small">
                      {t("Revisão doutrinária:")} <strong>{REVISION_LABEL[m.revision.verdict]}</strong>
                      {m.revision.changed ? t(" — o estudo acima já vem com as correções") : ''}{t(". Ver o parecer")}
                    </summary>
                    <Markdown text={m.revision.report} validRefs={new Set(m.validRefs ?? [])} onRef={openRef} onStrong={openStrong} />
                  </details>
                )}
                <div className="row row-wrap assistant-msg-actions">
                  <button className="btn btn-ghost btn-sm" onClick={() => copyAnswer(m)}>
                    <Icon name="copy" size={16} />
                    <span>{t("Copiar")}</span>
                  </button>
                  <button
                    className="btn btn-ghost btn-sm"
                    onClick={() => saveAsNote(m, conv.messages[i - 1]?.role === 'user' ? conv.messages[i - 1] : undefined)}
                  >
                    <Icon name="note" size={16} />
                    <span>{t("Salvar como anotação")}</span>
                  </button>
                  {i === conv.messages.length - 1 && m.engine !== 'aparelho' && engine === 'ia' && (
                    <button className="btn btn-ghost btn-sm" onClick={redo} disabled={loading}>
                      <Icon name="reset" size={16} />
                      <span>{t("Refazer")}</span>
                    </button>
                  )}
                  {i === conv.messages.length - 1 && m.previous && (
                    <button className="btn btn-ghost btn-sm" onClick={swapVersion} disabled={loading}>
                      <Icon name="reset" size={16} />
                      <span>{t("Voltar à versão anterior")}</span>
                    </button>
                  )}
                </div>
              </div>
            )
          ))}
          {loading && (
            <div className="assistant-msg ai row" style={{ gap: 'var(--sp-2)' }}>
              <span className="spinner" />
              <span className="small dim">{stage === 'revisando'
                ? t("O revisor doutrinário está conferindo o estudo antes de entregar…")
                : stage === 'corrigindo'
                  ? t("Aplicando as correções do revisor…")
                  : redoing ? t("Refazendo com a IA… a resposta atual continua acima até a nova chegar.") : engine === 'ia' ? t("Estudando o texto…") : t("Montando com os dados do aparelho…")}</span>
            </div>
          )}
          {conv.messages.some((m) => m.role === 'assistant' && m.engine !== 'aparelho') && (
            <p className="small dim assistant-disclaimer">{AI_DISCLAIMER}</p>
          )}
        </section>
      )}

      {error && (
        <div className="card assistant-error" role="alert">
          <p className="small" style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {conv.messages.length > 0 && composer}
      </>)}

      </div>

      {isWide ? (
        <SidePanel open={panelOpen} title={panelTitle} onClose={closePanel}>
          {previewBody}
        </SidePanel>
      ) : (
        <Sheet open={panelOpen} title={panelTitle} onClose={closePanel}>
          {previewBody}
        </Sheet>
      )}

      <Sheet open={materialsOpen} title={t("Materiais importados")} onClose={() => setMaterialsOpen(false)}>
        <p className="small dim" style={{ margin: '0 0 var(--sp-3)' }}>
          {t("Ficam só neste aparelho. O nome do material não aparece no que o assistente escreve.")}
        </p>
        <ul className="assistant-history">
          {materials.map((m) => (
            <li key={m.id} className="row">
              <div className="assistant-history-item" style={{ cursor: 'default' }}>
                <input
                  className="input"
                  defaultValue={m.title}
                  aria-label={t('Nome do material {titulo}', { titulo: m.title })}
                  onBlur={async (e) => {
                    if (e.target.value.trim() && e.target.value.trim() !== m.title) {
                      await renameMaterial(m.id, e.target.value);
                      refreshMaterials();
                    }
                  }}
                />
                <span className="small dim">
                  {m.format === 'pdf' ? 'PDF' : 'Word'} · {m.parts === 1 ? t('1 parte') : t('{n} partes', { n: m.parts })} · {m.words.toLocaleString(locale())} {t("palavras")}
                </span>
              </div>
              <button className="icon-btn" aria-label={t('Apagar o material {titulo}', { titulo: m.title })} onClick={() => setMaterialToRemove(m)}>
                <Icon name="trash" size={18} />
              </button>
            </li>
          ))}
        </ul>
      </Sheet>

      <ConfirmDialog
        open={!!materialToRemove}
        title={t("Apagar material?")}
        message={t("O material sai deste aparelho. O seu arquivo original continua onde estava, e as conversas já feitas não mudam.")}
        confirmLabel={t("Apagar")}
        onConfirm={confirmRemoveMaterial}
        onCancel={() => setMaterialToRemove(null)}
      />

      <Sheet open={historyOpen} title={t("Conversas")} onClose={() => setHistoryOpen(false)}>
        {history.length === 0 ? (
          <p className="dim" style={{ padding: 'var(--sp-3)' }}>{t("Nenhuma conversa salva ainda.")}</p>
        ) : (
          <ul className="assistant-history">
            {history.map((c) => (
              <li key={c.id} className="row">
                <button type="button" className="assistant-history-item" onClick={() => openConversation(c)}>
                  <span className="truncate" style={{ fontWeight: 600 }}>{c.title || 'Conversa'}</span>
                  <span className="small dim">
                    {new Date(c.updatedAt).toLocaleDateString(locale())} · {c.messages.filter((m) => m.role === 'assistant').length} {t("respostas")}
                  </span>
                </button>
                <button className="icon-btn" aria-label={t('Apagar a conversa {titulo}', { titulo: c.title })} onClick={() => setToRemove(c)}>
                  <Icon name="trash" size={18} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Sheet>

      <ConfirmDialog
        open={!!toRemove}
        title={t("Apagar conversa?")}
        message={t("A conversa sai deste aparelho. O que você salvou como anotação continua nas anotações.")}
        confirmLabel={t("Apagar")}
        onConfirm={confirmRemove}
        onCancel={() => setToRemove(null)}
      />
    </div>
  );
}
