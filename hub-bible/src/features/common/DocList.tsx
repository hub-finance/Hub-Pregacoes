import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { ConfirmDialog, EmptyState, PageHeader } from '../../components/ui';
import { Icon, type IconName } from '../../components/Icon';
import { useRegisterSearch } from '../../app/SearchScope';
import { useToast } from '../../components/Toast';
import { normalize } from '../../core/bible/canon';
import { CONTENT_CATEGORIES } from '../../core/categories';
import { DOC_LABEL, duplicateDoc, listDocs, removeDoc, saveDoc, type DocKind } from '../../core/data/documents';
import { locale } from '../../core/i18n';
import { t as tr } from '../../core/i18n';

interface BaseDoc {
  id: string;
  title: string;
  category: string;
  tags: string[];
  updatedAt: number;
}

interface Props<T extends BaseDoc> {
  kind: DocKind;
  title: string;
  lead: string;
  icon: IconName;
  route: string;
  create: () => T;
  subtitleOf: (doc: T) => string;
  emptyDescription: string;
  /** Quando presente, a tela oferece importar um arquivo pronto (PDF/Word). */
  onImportFile?: (file: File) => Promise<void>;
  importAccept?: string;
  /** Nome de um item, quando não é o do tipo (Estudos e Escola guardam `study`). */
  itemLabel?: string;
  /** Só os documentos desta aba (Rhema e Escola de Ministros guardam o mesmo tipo). */
  filter?: (doc: T) => boolean;
}

/**
 * Listagem padrão dos documentos ministeriais (sermões, Rhema, cursos,
 * materiais). Mesmo comportamento em todos os módulos: buscar, filtrar por
 * categoria, criar, duplicar e excluir.
 */
export function DocList<T extends BaseDoc>({
  kind,
  title,
  lead,
  icon,
  route,
  create,
  subtitleOf,
  emptyDescription,
  onImportFile,
  importAccept,
  filter,
  itemLabel,
}: Props<T>) {
  const navigate = useNavigate();
  const { notify } = useToast();
  const all = useLiveQuery(() => listDocs<T>(kind), [kind], [] as T[]);
  // a aba vê só os seus (o filtro muda a cada render; o conteúdo não)
  const docs = useMemo(() => (filter ? (all ?? []).filter(filter) : all), [all]);
  const [query, setQuery] = useState('');

  /* A lupa do alto da tela procura nesta lista, e não na Bíblia: quem está em
     Cursos e toca nela quer achar um curso. Levar o foco ao campo é o bastante
     — o campo já existe e já filtra. */
  const searchRef = useRef<HTMLInputElement>(null);
  useRegisterSearch(() => {
    searchRef.current?.scrollIntoView({ block: 'center', behavior: 'smooth' });
    searchRef.current?.focus();
  });
  const [category, setCategory] = useState('Todas');
  const [removing, setRemoving] = useState<T | null>(null);
  const [importing, setImporting] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);

  const categories = useMemo(() => {
    const used = new Set((docs ?? []).map((d) => d.category).filter(Boolean));
    return ['Todas', ...new Set([...used, ...CONTENT_CATEGORIES])];
  }, [docs]);

  const filtered = useMemo(() => {
    const q = normalize(query);
    return (docs ?? []).filter((doc) => {
      if (category !== 'Todas' && doc.category !== category) return false;
      if (!q) return true;
      return (
        normalize(doc.title).includes(q) ||
        normalize(subtitleOf(doc)).includes(q) ||
        doc.tags.some((t) => normalize(t).includes(q))
      );
    });
  }, [docs, query, category, subtitleOf]);

  const startNew = async () => {
    const doc = create();
    await saveDoc(kind, doc);
    navigate(`${route}/${doc.id}`);
  };

  return (
    <div className="page">
      <PageHeader
        title={tr(title)}
        lead={tr(lead)}
        actions={
          <>
            {onImportFile && (
              <button
                className="btn"
                disabled={importing}
                onClick={() => fileInput.current?.click()}
              >
                <Icon name="upload" size={17} /> {importing ? tr("Importando…") : tr('Importar')}
              </button>
            )}
            <button className="btn btn-primary" onClick={startNew}>
              <Icon name="plus" size={17} /> {tr("Novo")}
            </button>
          </>
        }
      />

      {onImportFile && (
        <input
          ref={fileInput}
          type="file"
          accept={importAccept}
          className="sr-only"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setImporting(true);
            try {
              await onImportFile(file);
            } catch (err) {
              notify((err as Error).message, 'error');
            } finally {
              setImporting(false);
            }
          }}
        />
      )}

      <div className="search-field" style={{ marginBottom: 'var(--sp-3)' }}>
        <Icon name="search" size={18} className="dim" />
        <input
          ref={searchRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={tr('Buscar em {lugar}', { lugar: tr(title).toLowerCase() })}
          aria-label={tr('Buscar em {lugar}', { lugar: tr(title) })}
        />
      </div>

      <div className="chip-row" style={{ marginBottom: 'var(--sp-4)' }}>
        {categories.map((c) => (
          <button key={c} className={`chip${category === c ? ' active' : ''}`} onClick={() => setCategory(c)}>
            {tr(c)}
          </button>
        ))}
      </div>

      {!filtered.length ? (
        <EmptyState
          icon={icon}
          title={tr('Nenhum {item} encontrado', { item: tr(itemLabel ?? DOC_LABEL[kind]).toLowerCase() })}
          description={tr(emptyDescription)}
          action={
            <button className="btn btn-primary btn-sm" onClick={startNew}>
              {tr("Criar")} {tr(itemLabel ?? DOC_LABEL[kind]).toLowerCase()}
            </button>
          }
        />
      ) : (
        <div className="grid grid-cards">
          {filtered.map((doc) => (
            <article key={doc.id} className="card stack" style={{ gap: 'var(--sp-3)' }}>
              <button
                style={{ textAlign: 'left' }}
                onClick={() => navigate(`${route}/${doc.id}`)}
                className="stack"
              >
                <span className="row" style={{ gap: 'var(--sp-2)' }}>
                  <span className="badge">{doc.category}</span>
                  <span className="small dim">{new Date(doc.updatedAt).toLocaleDateString(locale())}</span>
                </span>
                <span className="card-title clamp-2">{doc.title || tr("Sem título")}</span>
                <span className="small dim clamp-2">{subtitleOf(doc)}</span>
              </button>
              <div className="row row-wrap" style={{ gap: 'var(--sp-1)' }}>
                <button className="btn btn-sm btn-ghost" onClick={() => navigate(`${route}/${doc.id}`)}>
                  {tr("Abrir")}
                </button>
                <button
                  className="btn btn-sm btn-ghost"
                  onClick={async () => {
                    await duplicateDoc(kind, doc);
                    notify(tr("Cópia criada."));
                  }}
                >
                  {tr("Duplicar")}
                </button>
                <button className="btn btn-sm btn-ghost" onClick={() => setRemoving(doc)}>
                  {tr("Excluir")}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <ConfirmDialog
        open={!!removing}
        title={tr('Excluir {item}', { item: tr(itemLabel ?? DOC_LABEL[kind]).toLowerCase() })}
        message={tr('"{titulo}" e suas anotações vinculadas serão removidos.', { titulo: removing?.title || tr("Sem título") })}
        onCancel={() => setRemoving(null)}
        onConfirm={async () => {
          if (removing) await removeDoc(kind, removing.id);
          setRemoving(null);
          notify(tr("Excluído."));
        }}
      />
    </div>
  );
}
