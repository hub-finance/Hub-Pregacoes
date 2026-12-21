import { useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useAsync } from '../../hooks';
import { DocumentViewer } from '../common/DocumentViewer';
import { getAttachment } from '../../core/data/attachments';
import { EditorShell } from '../common/EditorShell';
import { SermonBlocksEditor } from './SermonBlocksEditor';
import { useDocEditor } from '../common/useDocEditor';
import { SelectInput, Spinner, TagInput, TextInput } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { Icon } from '../../components/Icon';
import { CONTENT_CATEGORIES } from '../../core/categories';
import { escapeHtml } from '../../core/backup';
import {
  blocksFromSermon,
  blocksToHtml,
  blocksToMarkdown,
  mainScriptureOf,
  newBlock,
} from '../../core/data/sermonContent';
import type { Sermon, SermonBlock } from '../../core/db/types';
import { t } from '../../core/i18n';

/**
 * Editor de sermão.
 *
 * O sermão escrito aqui é montado em blocos — seção, parágrafo, destaque,
 * citação bíblica e lista — com formatação dentro de cada um, para chegar perto
 * do que se faz no Word. Sermões antigos, escritos nos quatro campos de texto
 * corrido, são convertidos em blocos na primeira abertura, sem perder nada.
 * Sermão importado em PDF ou Word não é reescrito: aparece como veio, e o
 * painel de blocos abaixo dele recebe o que o pastor acrescenta ao material.
 */
export default function SermonEditorPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const { doc, loading, dirty, saving, set } = useDocEditor<Sermon>('sermon', id);
  const attachment = useAsync(
    () => (doc?.attachmentId ? getAttachment(doc.attachmentId) : Promise.resolve(undefined)),
    [doc?.attachmentId],
  );

  /* Tudo o que vivia fora do corpo entra no corpo, uma vez só por sermão.
     Uma vez só, e não a cada mudança: se a conversão pudesse rodar de novo, o
     bloco que o autor apagasse voltaria sozinho na edição seguinte. */
  const migrated = useRef<string | null>(null);
  useEffect(() => {
    if (!doc || migrated.current === doc.id) return;
    migrated.current = doc.id;

    const semCorpo = !doc.content;
    // o "Texto principal" era um campo à parte; vira a primeira citação bíblica
    const semTextoPrincipal =
      !!doc.mainText?.trim() && !(doc.content ?? []).some((b) => b.type === 'scripture');
    // as "Observações" também saíram da tela; o que estava ali vai para o fim
    const comObservacoes = !!doc.notes?.trim();
    if (!semCorpo && !semTextoPrincipal && !comObservacoes) return;

    let corpo = doc.content ?? blocksFromSermon(doc);
    if (semTextoPrincipal) {
      const citacao = newBlock('scripture', escapeHtml(doc.mainTextContent ?? ''));
      citacao.reference = doc.mainText;
      corpo = [newBlock('section', 'Texto principal'), citacao, ...corpo];
    }
    if (comObservacoes) {
      corpo = [
        ...corpo,
        newBlock('section', t("Observações")),
        newBlock('text', escapeHtml(doc.notes).replace(/\n/g, '<br>')),
      ];
    }
    set({
      content: corpo,
      introduction: '',
      development: '',
      conclusion: '',
      application: '',
      notes: '',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc?.id]);

  if (loading) return <Spinner label={t("Abrindo sermão…")} />;
  if (!doc) {
    return (
      <div className="page">
        <p className="muted">{t("Sermão não encontrado.")}</p>
        <button className="btn" onClick={() => navigate('/sermoes')}>
          {t("Voltar")}
        </button>
      </div>
    );
  }

  const content = doc.content ?? [];

  /**
   * Grava o corpo e mantém a referência principal em dia.
   *
   * `mainText` deixou de ser um campo na tela, mas continua alimentando o
   * subtítulo na lista, a busca e a abertura do Modo Pregação — então segue a
   * primeira citação bíblica do corpo. Sem citação nenhuma, o que já estava
   * gravado fica: apagar um bloco não pode apagar o sermão da busca.
   */
  const setContent = (next: SermonBlock[]) => {
    const principal = mainScriptureOf(next);
    set({
      content: next,
      ...(principal ? { mainText: principal.reference, mainTextContent: principal.text } : {}),
    });
  };

  const legacyBlocks = (doc.blocks ?? []).filter(
    (b) => b.title || b.comment || b.application || b.scripture,
  );
  const hasLegacy = legacyBlocks.length > 0 || !!doc.appeal?.trim();
  // mensagem em HTML: fica só ela (pedido do dono), a não ser que já haja algo escrito embaixo
  const onlyFile =
    attachment.data?.format === 'html' && !content.length && !hasLegacy && !doc.theme.trim() && !doc.tags.length;

  /** Traz o conteúdo do formato em tópicos para o fim do sermão, como blocos. */
  const mergeLegacy = () => {
    const converted: SermonBlock[] = [];
    legacyBlocks.forEach((b, i) => {
      converted.push(newBlock('section', escapeHtml(`${i + 1}. ${b.title || 'Ponto'}`)));
      if (b.scriptureText) {
        const quote = newBlock('scripture', escapeHtml(b.scriptureText));
        quote.reference = b.scripture;
        converted.push(quote);
      } else if (b.scripture) {
        converted.push(newBlock('text', escapeHtml(`Texto: ${b.scripture}`)));
      }
      if (b.comment) converted.push(newBlock('text', escapeHtml(b.comment).replace(/\n/g, '<br>')));
      if (b.application) {
        converted.push(newBlock('highlight', escapeHtml(b.application).replace(/\n/g, '<br>')));
      }
    });
    if (doc.appeal?.trim()) {
      converted.push(newBlock('section', t('Apelo')));
      converted.push(newBlock('text', escapeHtml(doc.appeal).replace(/\n/g, '<br>')));
    }
    const merged = [...content, ...converted];
    const principal = mainScriptureOf(merged);
    set({
      content: merged,
      blocks: [],
      appeal: '',
      ...(principal ? { mainText: principal.reference, mainTextContent: principal.text } : {}),
    });
    notify(t("Conteúdo antigo trazido para os blocos."));
  };

  const toMarkdown = () =>
    [
      `# ${doc.title || t("Sermão sem título")}`,
      doc.theme && `**Tema:** ${doc.theme}`,
      doc.mainText && `**Texto principal:** ${doc.mainText}`,
      doc.date && `**Data:** ${doc.date}`,
      doc.attachmentId && t("_Sermão importado — o conteúdo está no arquivo original._"),
      blocksToMarkdown(content),
    ]
      .filter(Boolean)
      .join('\n\n');

  const toHtml = () =>
    [
      `<h1>${escapeHtml(doc.title || t("Sermão"))}</h1>`,
      `<div class="meta">${escapeHtml([doc.theme, doc.mainText, doc.date].filter(Boolean).join(' · '))}</div>`,
      doc.mainTextContent ? `<blockquote class="s-scripture">${escapeHtml(doc.mainTextContent)}<cite>${escapeHtml(doc.mainText)}</cite></blockquote>` : '',
      blocksToHtml(content),
    ].join('');

  return (
    <EditorShell
      kind="sermon"
      title={doc.title}
      backTo="/sermoes"
      saving={saving}
      dirty={dirty}
      docId={doc.id}
      toMarkdown={toMarkdown}
      toHtml={toHtml}
      exportable={!doc.attachmentId || content.length > 0}
      extraActions={
        <button className="btn btn-sm btn-primary" onClick={() => navigate(`/pregacao/${doc.id}`)}>
          {t("Modo Pregação")}
        </button>
      }
    >
      <div className="stack doc-editor">
        <TextInput
          label={t("Título")}
          value={doc.title}
          onChange={(title) => set({ title })}
          placeholder={t("A videira verdadeira")}
        />

        {/* Sermão importado: o documento aparece como foi escrito — reescrevê-lo
            seria trabalho perdido. */}
        {doc.attachmentId && (
          <section className="stack">
            {attachment.loading && <p className="small dim">{t("Carregando o arquivo…")}</p>}
            {attachment.data && <DocumentViewer attachment={attachment.data} />}
            {!attachment.loading && !attachment.data && (
              <div className="notice">
                <Icon name="warning" size={20} style={{ flex: 'none' }} />
                <span>{t("O arquivo deste sermão não foi encontrado no aparelho.")}</span>
              </div>
            )}
          </section>
        )}

        {!onlyFile && (<>
        <div className="grid grid-2">
          <TextInput label={t("Tema")} value={doc.theme} onChange={(theme) => set({ theme })} placeholder={t("Permanência")} />
          <SelectInput
            label={t("Categoria")}
            value={doc.category}
            onChange={(category) => set({ category })}
            options={CONTENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
        </div>

        {/* O corpo do sermão, num painel só — inclusive quando há arquivo
            importado: ali o painel começa vazio e serve para o que o pastor
            acrescenta ao material, que antes ia para as "Observações". */}
        <SermonBlocksEditor blocks={content} onChange={setContent} />

        {hasLegacy && (
          <details className="card">
            <summary style={{ cursor: 'pointer', fontWeight: 600 }}>
              {t("Conteúdo do formato anterior (")}{legacyBlocks.length} {t("ponto(s))")}
            </summary>
            <div className="stack" style={{ marginTop: 'var(--sp-3)' }}>
              <p className="small muted">
                {t("Este sermão foi escrito na estrutura antiga, em tópicos. Nada foi perdido — traga tudo para os blocos quando quiser.")}
              </p>
              {legacyBlocks.map((b, i) => (
                <div key={b.id} className="notice" style={{ display: 'block' }}>
                  <strong>
                    {i + 1}. {b.title || 'Ponto'}
                  </strong>
                  {b.scripture && <p className="small dim">{b.scripture}</p>}
                  {b.comment && <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{b.comment}</p>}
                  {b.application && (
                    <p className="small" style={{ whiteSpace: 'pre-wrap' }}>
                      <em>{t("Aplicação:")}</em> {b.application}
                    </p>
                  )}
                </div>
              ))}
              {doc.appeal && (
                <div className="notice" style={{ display: 'block' }}>
                  <strong>{t("Apelo")}</strong>
                  <p className="small" style={{ whiteSpace: 'pre-wrap' }}>{doc.appeal}</p>
                </div>
              )}
              <button className="btn btn-sm" onClick={mergeLegacy}>
                {t("Trazer para os blocos")}
              </button>
            </div>
          </details>
        )}

        <div className="grid grid-2">
          <TextInput label={t("Data")} value={doc.date} onChange={(date) => set({ date })} type="date" />
          <TagInput label={t("Etiquetas")} tags={doc.tags} onChange={(tags) => set({ tags })} />
        </div>
        </>)}
      </div>
    </EditorShell>
  );
}
