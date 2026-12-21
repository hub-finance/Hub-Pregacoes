import { useEffect, useState } from 'react';
import { Icon } from '../../components/Icon';
import { ProgressBar } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { useTranslationImport } from '../bible/useTranslationImport';
import {
  installTranslation,
  installedBookCount,
  loadCatalog,
  byAppLanguage,
  removeImportedTranslation,
} from '../../core/bible/repository';
import { listDictionaries, removeDictionary } from '../../core/data/dictionaries';
import { listCommentaries, removeCommentary } from '../../core/data/commentaries';
import { clearScriptureCache } from '../../core/db/db';
import type { TranslationInfo } from '../../core/db/types';
import { t as tr, locale } from '../../core/i18n';

/**
 * Gerenciamento de traduções.
 *
 * Traduções em domínio público acompanham o aplicativo. As protegidas por
 * direitos autorais aparecem como "espaço reservado": o usuário instala uma
 * cópia que já possua licença para usar, e o app passa a tratá-la como
 * qualquer outra tradução — só que gravada apenas neste aparelho.
 */
export function TranslationManager() {
  const { notify } = useToast();
  const catalog = useAsync(() => loadCatalog(true), []);
  const dictionaries = useAsync(() => listDictionaries(), []);
  const commentaryList = useAsync(() => listCommentaries(), []);
  const [progress, setProgress] = useState<{ id: string; done: number; total: number; label: string } | null>(null);
  const [installedMap, setInstalledMap] = useState<Record<string, number>>({});

  const refreshInstalled = async (list: TranslationInfo[]) => {
    const entries = await Promise.all(
      list.map(async (t) => [t.id, await installedBookCount(t.id)] as const),
    );
    setInstalledMap(Object.fromEntries(entries));
  };

  /* Recontar sempre que o catálogo mudar. Antes isso era feito na renderização,
     só enquanto o mapa estivesse vazio — e uma tradução recém-importada, cujo
     id ainda não existia no catálogo anterior, ficava parada em 0/66. */
  useEffect(() => {
    if (catalog.data) void refreshInstalled(catalog.data);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [catalog.data]);

  const { input, pick, busy } = useTranslationImport({
    catalog: catalog.data ?? [],
    onImported: () => {
      catalog.reload();
      dictionaries.reload();
      commentaryList.reload();
      setInstalledMap({});
    },
  });

  const download = async (info: TranslationInfo) => {
    setProgress({ id: info.id, done: 0, total: 66, label: tr('Baixando o texto') });
    try {
      await installTranslation(info.id, (p) =>
        setProgress({ id: info.id, done: p.done, total: p.total, label: tr('Baixando o texto') }),
      );
      notify(tr('{nome} disponível offline.', { nome: info.shortName }));
      if (catalog.data) await refreshInstalled(catalog.data);
    } catch (err) {
      notify((err as Error).message, 'error');
    } finally {
      setProgress(null);
    }
  };

  const available = byAppLanguage((catalog.data ?? []).filter((t) => t.bundled || t.imported));
  const licensed = byAppLanguage((catalog.data ?? []).filter((t) => !t.bundled && !t.imported));

  return (
    <div className="stack">
      {input}

      <div className="list">
        {available.map((t) => {
          const installed = installedMap[t.id] ?? 0;
          const busyDownload = progress?.id === t.id;
          return (
            <div key={t.id} className="card stack" style={{ gap: 'var(--sp-2)' }}>
              <div className="row">
                <span className="badge">{t.abbrev}</span>
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span className="list-title truncate">{t.name}</span>
                  <span className="list-meta">
                    {tr(t.languageLabel ?? '')} · {tr(t.license ?? '')}
                    {t.imported ? ` · ${tr('importada por você')}` : ''}
                    {t.hasStrong ? ` · ${tr('com números Strong')}` : ''}
                  </span>
                </span>
                <span className="small dim mono-num">{installed}/66</span>
              </div>

              {busyDownload && progress && (
                <ProgressBar value={(progress.done / progress.total) * 100} label={progress.label} />
              )}

              <div className="row row-wrap">
                {/* traduções importadas já chegam inteiras: não há de onde baixar */}
                {installed < 66 && !t.imported && (
                  <button className="btn btn-sm" disabled={busyDownload} onClick={() => download(t)}>
                    {tr("Baixar para uso offline")}
                  </button>
                )}
                {installed > 0 && !t.imported && (
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={async () => {
                      await clearScriptureCache(t.id);
                      notify(tr("Texto local removido."));
                      if (catalog.data) await refreshInstalled(catalog.data);
                    }}
                  >
                    {tr("Limpar do dispositivo")}
                  </button>
                )}
                {t.imported && (
                  <>
                    <button className="btn btn-sm btn-ghost" disabled={!!busy} onClick={() => pick(t)}>
                      {tr("Substituir arquivo")}
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      onClick={async () => {
                        await removeImportedTranslation(t.id);
                        notify(tr("Tradução removida."));
                        catalog.reload();
                        setInstalledMap({});
                      }}
                    >
                      {tr("Remover tradução")}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>

      <div className="notice notice-accent">
        <Icon name="lock" size={20} style={{ flex: 'none' }} />
        <span>
          {tr("As traduções abaixo pertencem às suas editoras e")} <strong>{tr("não acompanham")}</strong> {tr("o aplicativo. Se você tem uma cópia que pode usar, importe o arquivo aqui: ele é gravado")}{' '}
          <strong>{tr("somente neste aparelho")}</strong> {tr("— não vai para a internet nem para quem instalar o app depois.")}
        </span>
      </div>

      <button className="btn btn-block" disabled={!!busy} onClick={() => pick(null)}>
        <Icon name="download" size={18} />
        {busy === '?' ? tr('Importando…') : tr('Importar um arquivo de tradução')}
      </button>
      <p className="small dim" style={{ marginTop: 'calc(var(--sp-2) * -1)' }}>
        {tr("Aceita")} <strong>{tr("JSON")}</strong> e <strong>{tr("módulos do MyBible")}</strong> (<code>{tr(".SQLite3")}</code>{tr(") — Bíblias, dicionários e comentários bíblicos. Pelo nome do arquivo o app reconhece a tradução (ARA.json, NVI.json…); nome desconhecido entra como tradução sua.")}
      </p>

      {licensed.length > 0 && (
        <div className="list">
          {licensed.map((t) => (
            <div key={t.id} className="list-item">
              <span className="badge">{t.abbrev}</span>
              <span className="list-body">
                <span className="list-title">{t.name}</span>
                <span className="list-meta">
                  {tr(t.publisher ?? '')}
                  {t.year ? ` · ${t.year}` : ''}
                </span>
              </span>
              <button className="btn btn-sm" disabled={!!busy} onClick={() => pick(t)}>
                {busy === t.id ? '…' : tr('Importar')}
              </button>
            </div>
          ))}
        </div>
      )}

      {!!dictionaries.data?.length && (
        <div className="card stack" style={{ gap: 'var(--sp-3)' }}>
          <span>
            <span className="list-title">{tr("Dicionários importados")}</span>
            <span className="list-meta">
              {tr("Usados na consulta “No original”, ao selecionar um versículo.")}
            </span>
          </span>
          {dictionaries.data.map((d) => (
            <div key={d.id} className="list-item">
              <span className="list-body">
                <span className="list-title">{d.name}</span>
                <span className="list-meta">
                  {d.entries.toLocaleString(locale())} {tr("verbetes")}
                  {d.isStrong ? ` · ${tr('ligado aos números Strong')}` : ''}
                </span>
              </span>
              <button
                className="btn btn-sm btn-danger"
                onClick={async () => {
                  await removeDictionary(d.id);
                  notify(tr("Dicionário removido."));
                  dictionaries.reload();
                }}
              >
                {tr("Remover")}
              </button>
            </div>
          ))}
        </div>
      )}

      {!!commentaryList.data?.length && (
        <div className="card stack" style={{ gap: 'var(--sp-3)' }}>
          <span>
            <span className="list-title">{tr("Comentários bíblicos importados")}</span>
            <span className="list-meta">
              {tr("Aparecem ao selecionar um versículo — ação “Comentários”.")}
            </span>
          </span>
          {commentaryList.data.map((c) => (
            <div key={c.id} className="list-item">
              <span className="list-body">
                <span className="list-title">{c.name}</span>
                <span className="list-meta">
                  {c.entries.toLocaleString(locale())} {tr("notas")}
                  {c.isFootnotes ? ` · ${tr('notas de rodapé')}` : ''}
                </span>
              </span>
              <button
                className="btn btn-sm btn-danger"
                onClick={async () => {
                  await removeCommentary(c.id);
                  notify(tr("Comentário removido."));
                  commentaryList.reload();
                }}
              >
                {tr("Remover")}
              </button>
            </div>
          ))}
        </div>
      )}

      <details className="card">
        <summary style={{ cursor: 'pointer', fontWeight: 600 }}>{tr("Formatos aceitos na importação")}</summary>
        <div className="stack small muted" style={{ marginTop: 'var(--sp-3)' }}>
          <p>
            <strong>{tr("Módulo do MyBible")}</strong> (<code>{tr(".SQLite3")}</code>{tr("): escolha o arquivo do módulo como ele está. No Android os módulos ficam na pasta")} <code>{tr("MyBible")}</code> {tr("da memória interna. Se a Bíblia tiver números Strong ou títulos de seção, eles vêm junto. Este mesmo botão aceita")} <strong>{tr("dicionários")}</strong> (<code>{tr(".dictionary.SQLite3")}</code>) e{' '}
            <strong>{tr("comentários bíblicos")}</strong> (<code>{tr(".commentaries.SQLite3")}</code>{tr(") — o próprio arquivo diz o que é.")}
          </p>
          <p>{tr("Ou")} <strong>{tr("JSON")}</strong>{tr(", em um destes formatos:")}</p>
          <pre
            style={{
              overflowX: 'auto',
              background: 'var(--surface-2)',
              padding: 'var(--sp-3)',
              borderRadius: 'var(--r-sm)',
              fontSize: '0.78rem',
            }}
          >{`// 1) Farol da Palavra (formato do próprio app)
{ "books": { "GEN": [["No princípio…", "…"]], "JHN": [[…]] } }

// 2) Lista na ordem canônica (66 livros)
[ { "abbrev": "gn", "chapters": [["No princípio…"]] }, … ]

// 3) Tabela de versículos
{ "resultset": { "row": [ { "field": [1001001, 1, 1, 1, "texto"] } ] } }`}</pre>
          <p>
            {tr("O formato 2 é o que sai das coletâneas abertas em JSON — é só escolher o arquivo, sem converter nada.")}
          </p>
          <p>
            <strong>{tr("Dicionário em JSON")}</strong> {tr("— reconhecido automaticamente pela chave")}{' '}
            <code>{tr("verbetes")}</code>:
          </p>
          <pre
            style={{
              overflowX: 'auto',
              background: 'var(--surface-2)',
              padding: 'var(--sp-3)',
              borderRadius: 'var(--r-sm)',
              fontSize: '0.78rem',
            }}
          >{`{
  "nome": "Léxico Strong Português",
  "tipo": "strong",
  "verbetes": {
    "H430": { "definicao": "Deus, deuses…" },
    "G26":  { "lemma": "ἀγάπη", "definicao": "amor…" }
  }
}`}</pre>
        </div>
      </details>
    </div>
  );
}
