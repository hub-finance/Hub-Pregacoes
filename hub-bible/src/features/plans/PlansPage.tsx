import { useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useNavigate } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import { Sheet } from '../../components/Sheet';
import { EmptyState, PageHeader, ProgressBar, TextInput } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { useSettings } from '../../core/settings/SettingsContext';
import { getMeta } from '../../core/bible/repository';
import { PLAN_TEMPLATES, type PlanTemplate } from '../../core/plans/templates';
import { importPlan, listPlans, nextPendingDay, planProgress, removePlan, startPlan } from '../../core/data/plans';
import { parsePlanText, type ImportedPlan } from '../../core/plans/importPlan';
import { dayReadings } from '../../core/plans/templates';
import type { ReadingPlan } from '../../core/db/types';
import { bookName } from '../../core/bible/canon';
import { locale, t } from '../../core/i18n';

/** Planos de leitura — seção 16 da especificação. */
export default function PlansPage() {
  const navigate = useNavigate();
  const { notify } = useToast();
  const { settings } = useSettings();
  const meta = useAsync(() => getMeta(settings.defaultTranslation), [settings.defaultTranslation]);
  const plans = useLiveQuery(() => listPlans(), [], [] as ReadingPlan[]);

  const [creating, setCreating] = useState<PlanTemplate | null>(null);
  const [days, setDays] = useState('30');
  const [selectedBooks, setSelectedBooks] = useState<string[]>([]);

  const books = meta.data?.books ?? [];

  // importar o plano da igreja (PDF ou texto): fica só neste aparelho
  const fileRef = useRef<HTMLInputElement>(null);
  const [imported, setImported] = useState<{ text: string; name: string; year: string; result: ImportedPlan } | null>(null);
  const [reading, setReading] = useState(false);

  const readFile = async (file: File) => {
    setReading(true);
    try {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      const text = isPdf
        ? await (await import('../../core/data/materialImport')).pdfToText(await file.arrayBuffer())
        : await file.text();
      const year = String(new Date().getFullYear());
      const result = parsePlanText(text, books, Number(year));
      if (!result.days.length) {
        notify(t('Não encontrei leituras neste arquivo. Cada dia precisa estar numa linha, com as leituras separadas por "•" ou ";".'));
        return;
      }
      const name = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').replace(/\s+pdf$/i, '').replace(/^[0-9a-f]{6,}\s+/i, '').trim();
      setImported({ text, name, year, result });
    } catch {
      notify(t('Não foi possível ler este arquivo.'));
    } finally {
      setReading(false);
    }
  };

  const changeYear = (year: string) => {
    if (!imported) return;
    const y = Number(year);
    setImported({ ...imported, year, result: y > 1900 ? parsePlanText(imported.text, books, y) : imported.result });
  };

  const confirmImport = async () => {
    if (!imported) return;
    const plan = await importPlan(imported.name, imported.result.days, t('Plano importado de um arquivo. Fica só neste aparelho.'));
    setImported(null);
    notify(t('Plano importado.'));
    navigate(`/planos/${plan.id}`);
  };
  const isCustom = creating?.id === 'personalizado';

  const preview = useMemo(() => {
    if (!creating || !books.length) return null;
    const total = isCustom
      ? selectedBooks.length
        ? books.filter((b) => selectedBooks.includes(b.osis)).reduce((sum, b) => sum + b.chapters, 0)
        : books.reduce((sum, b) => sum + b.chapters, 0)
      : books
          .filter((b) => !creating.books.length || creating.books.includes(b.osis))
          .reduce((sum, b) => sum + b.chapters, 0);
    const dayCount = isCustom ? Math.max(1, Number(days) || 1) : creating.days;
    return { total, perDay: (total / dayCount).toFixed(1), dayCount };
  }, [creating, books, isCustom, selectedBooks, days]);

  const confirm = async () => {
    if (!creating) return;
    const plan = await startPlan(creating, books, {
      days: isCustom ? Math.max(1, Number(days) || 1) : creating.days,
      books: isCustom ? selectedBooks : undefined,
    });
    setCreating(null);
    notify(t("Plano iniciado."));
    navigate(`/planos/${plan.id}`);
  };

  return (
    <div className="page">
      <PageHeader title={t("Planos de leitura")} lead={t("Constância gera profundidade.")} />

      {(plans ?? []).length > 0 && (
        <section className="section" style={{ marginTop: 0 }}>
          <div className="section-head">
            <h2 className="section-title">{t("Meus planos")}</h2>
          </div>
          <div className="stack">
            {(plans ?? []).map((plan) => (
              <article key={plan.id} className="card stack">
                <div className="row">
                  <button
                    className="card-title"
                    style={{ textAlign: 'left', flex: 1 }}
                    onClick={() => navigate(`/planos/${plan.id}`)}
                  >
                    {t(plan.name)}
                  </button>
                  <span className="badge">
                    {t("dia")} {nextPendingDay(plan)}/{plan.totalDays}
                  </span>
                </div>
                <ProgressBar value={planProgress(plan)} label={t("Progresso")} />
                <div className="row row-wrap">
                  <button className="btn btn-sm btn-primary" onClick={() => navigate(`/planos/${plan.id}`)}>
                    {t("Continuar")}
                  </button>
                  <button
                    className="btn btn-sm btn-ghost"
                    onClick={async () => {
                      await removePlan(plan.id);
                      notify(t("Plano removido."));
                    }}
                  >
                    {t("Remover")}
                  </button>
                  <div className="spacer" />
                  <span className="small dim">
                    {plan.completedDays.length} {t("de")} {plan.totalDays} {t("dias")}
                  </span>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t("Começar um plano")}</h2>
        </div>
        <div className="grid grid-cards">
          {PLAN_TEMPLATES.map((template) => (
            <article key={template.id} className="card stack">
              <h3 className="card-title">{t(template.name)}</h3>
              <p className="small muted">{t(template.description)}</p>
              <div className="row">
                <span className="badge">
                  {template.id === 'personalizado' ? t("você escolhe") : t('{n} dias', { n: template.days })}
                </span>
                <div className="spacer" />
                <button
                  className="btn btn-sm btn-primary"
                  onClick={() => {
                    setCreating(template);
                    setDays(String(template.days));
                    setSelectedBooks([]);
                  }}
                >
                  {t("Iniciar")}
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t("Plano da sua igreja")}</h2>
        </div>
        <article className="card stack">
          <p className="small muted">
            {t("Tem o plano de leitura da sua igreja em PDF ou texto? Importe o arquivo: cada dia vira uma leitura para marcar, com a data quando o plano tiver. O plano fica só neste aparelho.")}
          </p>
          <div className="row">
            <button className="btn btn-sm btn-primary" onClick={() => fileRef.current?.click()} disabled={reading || !books.length}>
              <Icon name="upload" size={16} />
              {reading ? t("Lendo o arquivo…") : t("Importar plano (PDF ou texto)")}
            </button>
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf,.pdf,text/plain,.txt"
            hidden
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (file) void readFile(file);
            }}
          />
        </article>
      </section>

      {!(plans ?? []).length && (
        <EmptyState
          icon="calendar"
          title={t("Nenhum plano em andamento")}
          description={t("Escolha um dos planos acima e acompanhe seu progresso dia a dia.")}
        />
      )}

      <Sheet
        open={!!imported}
        title={t("Importar plano")}
        onClose={() => setImported(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setImported(null)}>
              {t("Cancelar")}
            </button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={confirmImport}>
              {t("Importar plano")}
            </button>
          </>
        }
      >
        {imported && (
          <>
            <TextInput label={t("Nome do plano")} value={imported.name} onChange={(name) => setImported({ ...imported, name })} />
            {imported.result.days[0]?.date && (
              <TextInput label={t("Ano das datas")} value={imported.year} onChange={changeYear} inputMode="numeric" />
            )}
            <div className="notice notice-accent">
              <Icon name="calendar" size={20} style={{ flex: 'none' }} />
              <span>
                {t('{n} dias de leitura encontrados.', { n: imported.result.days.length })}
                {imported.result.skipped.length > 0 && ` ${t('{n} linha(s) não entendida(s) ficaram de fora.', { n: imported.result.skipped.length })}`}
              </span>
            </div>
            <ul className="list">
              {imported.result.days.slice(0, 3).map((d) => (
                <li key={d.day} className="list-item">
                  <span className="list-body">
                    <span className="list-title">{dayReadings(d).join(' · ')}</span>
                    <span className="list-meta">{t("Dia")} {d.day}{d.date ? ` · ${new Date(`${d.date}T12:00:00`).toLocaleDateString(locale())}` : ''}</span>
                  </span>
                </li>
              ))}
            </ul>
            {imported.result.skipped.length > 0 && (
              <p className="small dim">{t("Não entendi:")} {imported.result.skipped.slice(0, 3).join(' / ')}</p>
            )}
          </>
        )}
      </Sheet>

      <Sheet
        open={!!creating}
        title={creating?.name ?? ''}
        onClose={() => setCreating(null)}
        size="lg"
        footer={
          <>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setCreating(null)}>
              {t("Cancelar")}
            </button>
            <button className="btn btn-primary" style={{ flex: 1 }} onClick={confirm} disabled={!books.length}>
              {t("Iniciar plano")}
            </button>
          </>
        }
      >
        <p className="muted small">{t(creating?.description ?? '')}</p>

        {isCustom && (
          <>
            <TextInput label={t("Duração (dias)")} value={days} onChange={setDays} inputMode="numeric" />
            <div>
              <p className="section-title" style={{ marginBottom: 'var(--sp-2)' }}>
                {t("Livros (")}{selectedBooks.length || 'todos'})
              </p>
              <div className="row row-wrap" style={{ marginBottom: 'var(--sp-2)' }}>
                <button className="btn btn-sm" onClick={() => setSelectedBooks([])}>
                  {t("Toda a Bíblia")}
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() => setSelectedBooks(books.filter((b) => b.testament === 'AT').map((b) => b.osis))}
                >
                  {t("Antigo Testamento")}
                </button>
                <button
                  className="btn btn-sm"
                  onClick={() => setSelectedBooks(books.filter((b) => b.testament === 'NT').map((b) => b.osis))}
                >
                  {t("Novo Testamento")}
                </button>
              </div>
              <div className="grid" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: 6 }}>
                {books.map((b) => (
                  <button
                    key={b.osis}
                    className={`chip${selectedBooks.includes(b.osis) ? ' active' : ''}`}
                    onClick={() =>
                      setSelectedBooks((prev) =>
                        prev.includes(b.osis) ? prev.filter((x) => x !== b.osis) : [...prev, b.osis],
                      )
                    }
                  >
                    <span className="truncate">{bookName(b.osis)}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {preview && (
          <div className="notice notice-accent">
            <Icon name="chart" size={20} style={{ flex: "none" }} />
            <span>
              {preview.total} {t("capítulos em")} {preview.dayCount} {t("dias — cerca de")} {preview.perDay} {t("capítulos por dia.")}
            </span>
          </div>
        )}
      </Sheet>
    </div>
  );
}
