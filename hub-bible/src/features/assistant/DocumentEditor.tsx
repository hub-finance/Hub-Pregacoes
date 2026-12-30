import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { deliverFile, shareExportFile } from '../../core/export/deliver';
import { getMeta } from '../../core/bible/repository';
import { REVISION_LABEL, type AssistantMessage, type AssistantStage } from '../../core/ai/assistant';
import {
  exportDocument,
  GOAL_TITLE_LABEL,
  sendToExport,
  sendToStudy,
  type AssistantDocument,
} from '../../core/ai/assistantDocument';
import type { PreviewTarget } from '../bible/VersePreview';
import { Markdown } from './Markdown';
import { HAS_RHEMA } from '../../core/edition';
import { SelectInput } from '../../components/ui';
import { assistantHtmlFile, saveHtmlTo, type HtmlFormat, type HtmlPalette, type HtmlTarget } from '../../core/ai/assistantHtml';
import { t } from '../../core/i18n';

interface Props {
  doc: AssistantDocument;
  messages: AssistantMessage[];
  translation: string;
  author: string;
  aiEnabled: boolean;
  /** A IA está redigindo ou revendo o texto. */
  working: boolean;
  /** Etapa do revisor doutrinário, para o aviso de espera. */
  stage?: AssistantStage | null;
  onChange: (doc: AssistantDocument) => void;
  /** Pede à IA o documento inteiro revisto com o ajuste. */
  onRevise: (request: string) => Promise<boolean>;
  /** Redige de novo a partir da conversa. */
  onRedraft: () => void;
  onRef: (target: PreviewTarget, from: HTMLElement) => void;
}

type Busy = '' | 'pdf' | 'docx' | 'share' | 'study' | 'export' | 'html' | 'html-file';

/**
 * O documento montado da conversa: um texto só, corrido, que o pregador lê,
 * edita de cima a baixo, ajusta com a IA e leva para fora.
 */
export function DocumentEditor({
  doc, messages, translation, author, aiEnabled, working, stage, onChange, onRevise, onRedraft, onRef,
}: Props) {
  const { notify } = useToast();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<Busy>('');
  const [tab, setTab] = useState<'ver' | 'editar'>('ver');
  const [request, setRequest] = useState('');
  const meta = useAsync(() => getMeta(translation), [translation]);
  const translationLabel = meta.data?.shortName ?? meta.data?.name ?? translation;

  const update = (patch: Partial<AssistantDocument>) => onChange({ ...doc, ...patch, updatedAt: Date.now() });
  const canExport = doc.text.trim().length > 0 && !busy && !working;

  const run = async (kind: Busy, task: () => Promise<void>) => {
    setBusy(kind);
    try {
      await task();
    } catch (err) {
      notify(err instanceof Error ? err.message : t("Não foi possível concluir."));
    } finally {
      setBusy('');
    }
  };

  const download = (format: 'pdf' | 'docx') =>
    run(format, async () => {
      const { blob, filename } = await exportDocument(doc, messages, translation, format, author);
      notify(await deliverFile(blob, filename));
    });

  const share = () =>
    run('share', async () => {
      const { blob, filename } = await exportDocument(doc, messages, translation, 'pdf', author);
      notify(await shareExportFile(blob, filename));
    });

  const [htmlFormat, setHtmlFormat] = useState<HtmlFormat>('topicos');
  // decisão do dono: vai para Estudos, a não ser que ele escolha outra aba
  const [htmlTarget, setHtmlTarget] = useState<HtmlTarget>('estudos');
  const [htmlPalette, setHtmlPalette] = useState<HtmlPalette>('azul');
  const htmlFile = () => assistantHtmlFile(doc, messages, translation, htmlFormat, htmlPalette);

  const generateHtml = () =>
    run('html', async () => {
      const file = await htmlFile();
      navigate(await saveHtmlTo(htmlTarget, doc.title || file.name.replace(/\.html$/, ''), file));
    });

  const downloadHtml = () =>
    run('html-file', async () => {
      const file = await htmlFile();
      notify(await deliverFile(file, file.name));
    });

  const revise = async () => {
    if (!request.trim() || working) return;
    if (await onRevise(request.trim())) setRequest('');
  };

  const undo = () => {
    if (doc.previousText === undefined) return;
    // o parecer era do texto que saiu: volta o texto anterior, sem parecer
    update({ text: doc.previousText, previousText: doc.text, revision: undefined });
  };

  return (
    <section className="assistant-doc" aria-label={t("Documento")}>
      <div className="card assistant-doc-head">
        <div className="field">
          <label htmlFor="assistant-doc-title">{GOAL_TITLE_LABEL[doc.goal]}</label>
          <input
            id="assistant-doc-title"
            className="input"
            value={doc.title}
            onChange={(e) => update({ title: e.target.value })}
          />
        </div>
        {doc.manual && (
          <p className="small dim" style={{ margin: 0 }}>
            {aiEnabled
              ? t("O documento usa o texto da conversa, como está. Se quiser juntar várias respostas num texto só, toque em \"Redigir com a IA\" — dá para desfazer.")
              : t("O documento usa o texto da conversa, como está. Edite à vontade antes de baixar.")}
          </p>
        )}
      </div>

      <div className="card assistant-doc-body">
        <div className="row row-wrap" style={{ gap: 'var(--sp-2)', justifyContent: 'space-between' }}>
          <div className="tabs" role="tablist" aria-label={t("Ver ou editar")}>
            <button type="button" role="tab" aria-selected={tab === 'ver'} className={`tab${tab === 'ver' ? ' active' : ''}`} onClick={() => setTab('ver')}>
              {t("Ver como fica")}
            </button>
            <button type="button" role="tab" aria-selected={tab === 'editar'} className={`tab${tab === 'editar' ? ' active' : ''}`} onClick={() => setTab('editar')}>
              {t("Editar texto")}
            </button>
          </div>
          <div className="row" style={{ gap: 'var(--sp-1)' }}>
            {doc.previousText !== undefined && (
              <button className="btn btn-ghost btn-sm" onClick={undo} disabled={working}>
                <Icon name="reset" size={16} />
                <span>{t("Desfazer")}</span>
              </button>
            )}
            {aiEnabled && (
              <button className="btn btn-ghost btn-sm" onClick={onRedraft} disabled={working}>
                <Icon name="sparkle" size={16} />
                <span>{doc.manual ? t("Redigir com a IA") : t("Redigir de novo")}</span>
              </button>
            )}
          </div>
        </div>

        {working ? (
          <div className="row" style={{ gap: 'var(--sp-2)', padding: 'var(--sp-5) 0' }}>
            <span className="spinner" />
            <span className="small dim">
              {stage === 'revisando'
                ? t("O revisor doutrinário está conferindo o documento…")
                : stage === 'corrigindo'
                  ? t("Aplicando as correções do revisor…")
                  : t("A IA está escrevendo o documento inteiro…")}
            </span>
          </div>
        ) : tab === 'editar' ? (
          <textarea
            className="textarea assistant-doc-text"
            value={doc.text}
            aria-label={t("Texto do documento")}
            onChange={(e) => update({ text: e.target.value })}
          />
        ) : (
          <div className="assistant-doc-preview">
            <Markdown text={doc.text} validRefs={new Set(doc.validRefs)} onRef={onRef} />
          </div>
        )}
        {!working && doc.revision && (
          <details className="assistant-revision">
            <summary className="small">
              {t("Revisão doutrinária do documento:")} <strong>{REVISION_LABEL[doc.revision.verdict]}</strong>
              {doc.revision.changed ? t(" — o texto já vem com as correções") : ''}{t(". Ver o parecer")}
            </summary>
            <Markdown text={doc.revision.report} validRefs={new Set(doc.validRefs)} onRef={onRef} />
          </details>
        )}
        {tab === 'editar' && !working && (
          <p className="small dim" style={{ margin: 0 }}>
            {t("\"## \" no começo da linha abre uma parte; \"- \" faz lista; **negrito** entre dois asteriscos; \"&gt; \" destaca.")}
          </p>
        )}
      </div>

      {aiEnabled && (
        <form className="card assistant-doc-revise" onSubmit={(e) => { e.preventDefault(); revise(); }}>
          <label htmlFor="assistant-doc-request" className="small" style={{ fontWeight: 600 }}>{t("Pedir um ajuste à IA")}</label>
          <div className="row" style={{ gap: 'var(--sp-2)' }}>
            <input
              id="assistant-doc-request"
              className="input"
              value={request}
              placeholder={t("Ex.: \"deixe a introdução mais curta\" ou \"acrescente o hebraico de tsedaqah\"")}
              onChange={(e) => setRequest(e.target.value)}
            />
            <button type="submit" className="btn" disabled={!request.trim() || working}>
              <Icon name="sparkle" size={16} />
              <span>{t("Ajustar")}</span>
            </button>
          </div>
          <span className="small dim">{t("A IA devolve o documento inteiro revisto, sem desligar as partes. Dá para desfazer.")}</span>
        </form>
      )}

      <div className="card assistant-doc-out">
        <h2 className="section-title" style={{ margin: 0 }}>{t("Levar para fora")}</h2>
        <label className="row assistant-doc-check">
          <input
            type="checkbox"
            checked={doc.includeVerses}
            onChange={(e) => update({ includeVerses: e.target.checked })}
          />
          <span>{t("Incluir no fim os versículos citados, com o texto da sua Bíblia (")}{translationLabel})</span>
        </label>
        <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
          <button className="btn btn-primary" disabled={!canExport} onClick={() => download('pdf')}>
            <Icon name="download" size={18} />
            <span>{busy === 'pdf' ? t("Gerando…") : t("Baixar PDF")}</span>
          </button>
          <button className="btn" disabled={!canExport} onClick={share}>
            <Icon name="share" size={18} />
            <span>{busy === 'share' ? t("Gerando…") : t("Compartilhar PDF")}</span>
          </button>
          <button className="btn" disabled={!canExport} onClick={() => download('docx')}>
            <Icon name="text" size={18} />
            <span>{busy === 'docx' ? t("Gerando…") : 'Word'}</span>
          </button>
        </div>
        <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
          {HAS_RHEMA && (
            <button
              className="btn btn-ghost btn-sm"
              disabled={!canExport}
              onClick={() => run('study', async () => navigate(`/rhema/${await sendToStudy(doc)}`))}
            >
              <Icon name="study" size={16} />
              <span>{t("Continuar no Rhema")}</span>
            </button>
          )}
          <button
            className="btn btn-ghost btn-sm"
            disabled={!canExport}
            onClick={() => run('export', async () => navigate(`/exportar/${await sendToExport(doc, messages, translation)}`))}
          >
            <Icon name="layers" size={16} />
            <span>{t("Personalizar no Gerar e Exportar")}</span>
          </button>
        </div>
        <p className="small dim" style={{ margin: 0 }}>
          {t("O arquivo sai só com o seu título e o seu texto.")}
        </p>
      </div>

      <div className="card assistant-doc-out">
        <h2 className="section-title" style={{ margin: 0 }}>{t("Gerar em HTML")}</h2>
        <p className="small dim" style={{ margin: 0 }}>
          {t("Vira uma mensagem que abre no Modo Pregação e no Modo Aula, com a Bíblia ao lado. Os versículos marcados acima entram logo depois de onde são citados.")}
        </p>
        <div className="grid grid-2" style={{ gap: 'var(--sp-3)' }}>
          <SelectInput
            label={t("Formato")}
            value={htmlFormat}
            onChange={(v) => setHtmlFormat(v as HtmlFormat)}
            options={[
              { value: 'topicos', label: t("Mensagem por tópicos (como em Sermões)") },
              { value: 'aula', label: t("Aula — folha de apostila (com tópicos e cronômetro)") },
              { value: 'a4', label: t("Apostila em página A4") },
              { value: 'painel', label: t("Estudo no estilo do app (azul-marinho e dourado)") },
              { value: 'analise', label: t("Estudo como na tela de análise (azul-claro, letra sem serifa)") },
            ]}
          />
          {/* o estudo no estilo do app tem cores próprias */}
          {htmlFormat !== 'painel' && htmlFormat !== 'analise' && (
            <SelectInput
              label={t("Cores")}
              value={htmlPalette}
              onChange={(v) => setHtmlPalette(v as HtmlPalette)}
              options={[
                { value: 'azul', label: t("Azul e dourado") },
                { value: 'vermelho', label: t("Vermelho e preto") },
                { value: 'vinho', label: t("Vinho e creme") },
                { value: 'escuro', label: t("Preto e dourado (escuro)") },
              ]}
            />
          )}
          <SelectInput
            label={t("Guardar em")}
            value={htmlTarget}
            onChange={(v) => setHtmlTarget(v as HtmlTarget)}
            options={[
              { value: 'estudos', label: t("Centro de Estudos") },
              { value: 'sermoes', label: t('Sermões') },
              ...(HAS_RHEMA
                ? [{ value: 'rhema', label: 'Rhema' }, { value: 'escola', label: t("Escola de Ministros") }]
                : []),
            ]}
          />
        </div>
        <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
          <button className="btn btn-primary" disabled={!canExport} onClick={generateHtml}>
            <Icon name="check" size={18} />
            <span>{busy === 'html' ? t("Gerando…") : t("Gerar e abrir")}</span>
          </button>
          <button className="btn" disabled={!canExport} onClick={downloadHtml}>
            <Icon name="download" size={18} />
            <span>{busy === 'html-file' ? t("Gerando…") : t("Baixar HTML")}</span>
          </button>
        </div>
      </div>
    </section>
  );
}
