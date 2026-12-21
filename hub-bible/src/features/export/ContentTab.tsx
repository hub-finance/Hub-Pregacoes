import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { ConfirmDialog, TextInput } from '../../components/ui';
import { htmlToPlain } from '../../core/data/sermonContent';
import type { ExportDoc, ExportStructure, SermonBlock } from '../../core/db/types';
import { SOURCE_LABEL, sourceRoute } from '../../core/export/sources';
import { SermonBlocksEditor } from '../sermons/SermonBlocksEditor';
import { t } from '../../core/i18n';

interface Props {
  doc: ExportDoc;
  set: (patch: Partial<Pick<ExportDoc, 'title' | 'content' | 'structure'>>) => void;
  onRestoreOriginal: () => void;
}

/**
 * Seções do documento. Um título leva junto tudo o que vem abaixo dele até o
 * próximo título — inclusive os seus subtítulos —, e um subtítulo, até a
 * próxima seção. É isso que se move quando o autor reordena.
 */
function sectionsOf(content: SermonBlock[], subheadings: string[]) {
  const sub = new Set(subheadings);
  const heads = content
    .map((block, index) => ({ block, index }))
    .filter((x) => x.block.type === 'section')
    .map((x) => ({ ...x, level: sub.has(x.block.id) ? 2 : 1 }));
  return heads.map((h, i) => {
    const next = heads.slice(i + 1).find((x) => x.level <= h.level || h.level === 2);
    return { block: h.block, level: h.level, start: h.index, end: next ? next.index : content.length };
  });
}

/**
 * Num compilado, a numeração que o app pôs ("Dia 3 — …", "Mensagem 2 — …")
 * acompanha a nova ordem. Só o número muda; o resto do título é do autor.
 */
const SERIES_LABEL = /^(Dia|Mensagem|Estudo|Módulo) \d+ — /;
function renumber(content: SermonBlock[], subheadings: string[]): SermonBlock[] {
  const sub = new Set(subheadings);
  let n = 0;
  return content.map((b) => {
    if (b.type !== 'section' || sub.has(b.id) || !SERIES_LABEL.test(b.html)) return b;
    n++;
    return { ...b, html: b.html.replace(SERIES_LABEL, (m) => m.replace(/\d+/, String(n))) };
  });
}

const toggle = (list: string[], id: string) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]);

/**
 * Revisão do conteúdo: título, estrutura (títulos, subtítulos, quebras de
 * página, ordem das seções) e o texto em blocos, no mesmo editor do Gerador.
 */
export function ContentTab({ doc, set, onRestoreOriginal }: Props) {
  const navigate = useNavigate();
  const [confirmRestore, setConfirmRestore] = useState(false);
  const { structure } = doc;
  const sections = sectionsOf(doc.content, structure.subheadings);
  const instructorOnly = structure.instructorOnly ?? [];
  const route = sourceRoute(doc.source);

  const setStructure = (patch: Partial<ExportStructure>) => set({ structure: { ...structure, ...patch } });

  /**
   * A seção vizinha com que trocar de lugar: um título troca com o título de
   * cima ou de baixo; um subtítulo, só com outro subtítulo do mesmo título.
   */
  const neighbor = (index: number, delta: number) => {
    const me = sections[index];
    for (let i = index + delta; i >= 0 && i < sections.length; i += delta) {
      const other = sections[i];
      if (other.level < me.level) return null;
      if (other.level === me.level) return i;
    }
    return null;
  };

  /** Move a seção inteira (o título e o que vem abaixo dele) uma posição. */
  const moveSection = (index: number, delta: number) => {
    const target = neighbor(index, delta);
    if (target === null) return;
    const a = sections[Math.min(index, target)];
    const b = sections[Math.max(index, target)];
    const content = doc.content;
    const moved = [
      ...content.slice(0, a.start),
      ...content.slice(b.start, b.end),
      ...content.slice(a.end, b.start),
      ...content.slice(a.start, a.end),
      ...content.slice(b.end),
    ];
    set({ content: doc.source.kind === 'compiled' ? renumber(moved, structure.subheadings) : moved });
  };

  return (
    <div className="stack">
      <TextInput label={t("Título do documento")} value={doc.title} onChange={(title) => set({ title })} />

      <div className="notice">
        <Icon name="info" size={18} />
        <span>
          {t("Origem:")} <strong>{SOURCE_LABEL[doc.source.kind]}</strong>
          {doc.source.kind !== 'blank' && doc.source.title ? ` — ${doc.source.title}` : ''}
          {doc.source.parts?.length ? `: ${doc.source.parts.map((p) => p.title).join('; ')}` : ''}{t(". As alterações feitas aqui valem só para este documento; o conteúdo de origem não muda.")}{' '}
          {route && (
            <button className="btn btn-ghost btn-sm" onClick={() => navigate(route)}>
              {t("Abrir origem")}
            </button>
          )}
        </span>
      </div>

      <section className="card stack" aria-labelledby="xp-structure">
        <div className="row">
          <h2 id="xp-structure" className="card-title" style={{ margin: 0 }}>
            {t("Estrutura")}
          </h2>
          <span className="spacer" />
          <span className="small dim">{t(sections.length === 1 ? '1 seção' : '{n} seções', { n: sections.length })}</span>
        </div>
        {!sections.length ? (
          <p className="small dim" style={{ margin: 0 }}>
            {t("Sem seções ainda. Use o “+” do editor abaixo para incluir títulos (Introdução, Desenvolvimento…); eles formam o sumário e a estrutura do arquivo.")}
          </p>
        ) : (
          <div className="xp-outline">
            {sections.map((s, i) => {
              const sub = s.level === 2;
              const onlyInstructor = instructorOnly.includes(s.block.id);
              const brk = structure.pageBreaks.includes(s.block.id);
              const title = htmlToPlain(s.block.html) || t("Seção sem título");
              return (
                <div key={s.block.id} className={`xp-outline-row${sub ? ' sub' : ''}`}>
                  <span className="xp-outline-title" title={title}>
                    {title}
                  </span>
                  <button
                    className={`chip${sub ? ' active' : ''}`}
                    aria-pressed={sub}
                    onClick={() => setStructure({ subheadings: toggle(structure.subheadings, s.block.id) })}
                    title={t("Alternar entre título e subtítulo")}
                  >
                    {sub ? t("Subtítulo") : t("Título")}
                  </button>
                  <button
                    className={`chip${brk ? ' active' : ''}`}
                    aria-pressed={brk}
                    onClick={() => setStructure({ pageBreaks: toggle(structure.pageBreaks, s.block.id) })}
                    title={t("Começar esta seção em página nova")}
                  >
                    {t("Nova página")}
                  </button>
                  <button
                    className={`chip${onlyInstructor ? ' active' : ''}`}
                    aria-pressed={onlyInstructor}
                    onClick={() => setStructure({ instructorOnly: toggle(instructorOnly, s.block.id) })}
                    title={t("Esta parte sai só no material do instrutor")}
                  >
                    {t("Só instrutor")}
                  </button>
                  <button className="icon-btn" onClick={() => moveSection(i, -1)} disabled={neighbor(i, -1) === null} aria-label={t('Subir a seção {titulo}', { titulo: title })}>
                    ↑
                  </button>
                  <button
                    className="icon-btn"
                    onClick={() => moveSection(i, 1)}
                    disabled={neighbor(i, 1) === null}
                    aria-label={t('Descer a seção {titulo}', { titulo: title })}
                  >
                    ↓
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="stack" aria-label={t("Conteúdo")}>
        <div className="row row-wrap">
          <h2 className="card-title" style={{ margin: 0 }}>
            {t("Conteúdo")}
          </h2>
          <span className="spacer" />
          <button className="btn btn-sm btn-ghost" onClick={() => setConfirmRestore(true)} disabled={!doc.original.length}>
            {t("Restaurar texto original")}
          </button>
        </div>
        <p className="small dim" style={{ margin: 0 }}>
          {t("Tabela: num parágrafo, escreva uma linha por linha da tabela, com as colunas separadas por “|” — por exemplo")}{' '}
          <code>{t("| Data | Atividade |")}</code>.
        </p>
        <SermonBlocksEditor blocks={doc.content} onChange={(content) => set({ content })} />
      </section>

      <ConfirmDialog
        open={confirmRestore}
        title={t("Restaurar texto original")}
        message={t("O conteúdo volta a ser exatamente o que veio da origem, e os ajustes de estrutura são desfeitos. As versões aprovadas e os arquivos gerados continuam guardados.")}
        confirmLabel={t("Restaurar")}
        onCancel={() => setConfirmRestore(false)}
        onConfirm={() => {
          setConfirmRestore(false);
          onRestoreOriginal();
        }}
      />
    </div>
  );
}
