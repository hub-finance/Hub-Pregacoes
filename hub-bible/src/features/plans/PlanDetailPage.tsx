import { useEffect, useMemo, useRef, useState } from 'react';
import { Icon } from '../../components/Icon';
import { useNavigate, useParams } from 'react-router-dom';
import { ProgressBar, Spinner } from '../../components/ui';
import { useToast } from '../../components/Toast';
import { getPlan, nextPendingDay, planProgress, todayDay, toggleDay } from '../../core/data/plans';
import { dayChapterCount, dayReadings } from '../../core/plans/templates';
import { locale } from '../../core/i18n';
import type { PlanDay, ReadingPlan } from '../../core/db/types';
import { exportLink } from '../common/EditorShell';
import { t } from '../../core/i18n';

export const dayLabel = (day: PlanDay) => dayReadings(day).join(' · ');

/** "sex, 1 de jan." — a data do dia, em planos presos ao calendário. */
const dateLabel = (iso?: string) =>
  iso ? new Date(`${iso}T12:00:00`).toLocaleDateString(locale(), { weekday: 'short', day: 'numeric', month: 'short' }) : '';

/** "3 leituras" em plano com trechos; "4 capítulo(s)" nos demais. */
const sizeLabel = (day: PlanDay) =>
  day.passages?.length ? `${day.passages.length} ${t('leitura(s)')}` : `${dayChapterCount(day)} ${t('capítulo(s)')}`;

/** Detalhe do plano: leitura do dia, progresso e histórico. */
export default function PlanDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { notify } = useToast();
  const [plan, setPlan] = useState<ReadingPlan | null>(null);
  const [loading, setLoading] = useState(true);
  const currentRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    if (!id) return;
    getPlan(id).then((found) => {
      setPlan(found ?? null);
      setLoading(false);
    });
  }, [id]);

  const completed = useMemo(() => new Set(plan?.completedDays ?? []), [plan]);
  // plano com datas (o da igreja): o dia de hoje enquanto não for lido; lido,
  // passa ao próximo que falta, para o leitor poder adiantar a leitura
  const todayN = plan ? todayDay(plan) : undefined;
  const current = plan ? (todayN && !completed.has(todayN) ? todayN : nextPendingDay(plan)) : 1;

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: 'center' });
  }, [loading]);

  if (loading) return <Spinner label={t("Abrindo plano…")} />;
  if (!plan) {
    return (
      <div className="page">
        <p className="muted">{t("Plano não encontrado.")}</p>
        <button className="btn" onClick={() => navigate('/planos')}>
          {t("Voltar")}
        </button>
      </div>
    );
  }

  const today = plan.days.find((d) => d.day === current);

  const mark = async (day: number) => {
    const updated = await toggleDay(plan.id, day);
    if (updated) setPlan(updated);
    notify(completed.has(day) ? 'Dia reaberto.' : t("Leitura concluída. Continue firme!"));
  };

  const openDay = (day: PlanDay) => {
    const verse = day.passages?.[0];
    if (verse) return navigate(`/biblia/${verse[0]}/${verse[1]}${verse[2] ? `?v=${verse[2]}` : ''}`);
    const first = day.ranges[0];
    if (first) navigate(`/biblia/${first[0]}/${first[1]}`);
  };

  return (
    <div className="page">
      <div className="row" style={{ marginBottom: 'var(--sp-4)' }}>
        <button className="btn btn-ghost btn-sm" onClick={() => navigate('/planos')}>
          {t("← Planos")}
        </button>
        <span className="spacer" />
        <button className="btn btn-sm btn-outline" onClick={() => navigate(exportLink('plan', plan.id, 'devocional', 'plano-leitura'))}>
          <Icon name="download" size={16} />
          {t("Gerar arquivo do plano")}
        </button>
      </div>

      <h1 className="page-title">{t(plan.name)}</h1>
      <p className="page-lead">{t(plan.description ?? '')}</p>

      <div className="card stack" style={{ marginTop: 'var(--sp-4)' }}>
        <ProgressBar value={planProgress(plan)} label={t('{feitos} de {total} dias', { feitos: plan.completedDays.length, total: plan.totalDays })} />
        {today && (
          <>
            <div className="row">
              <span className="badge">{t("Dia")} {today.day}</span>
              {todayN !== undefined && today.day > todayN && <span className="badge">{t("adiantado")}</span>}
              {today.date && <span className="small dim">{dateLabel(today.date)}</span>}
              <span className="spacer" />
              <span className="small dim">{sizeLabel(today)}</span>
            </div>
            <p className="card-title">{dayLabel(today)}</p>
            <div className="row row-wrap">
              <button className="btn btn-primary" onClick={() => openDay(today)}>
                {t("Ler agora")}
              </button>
              <button className="btn" onClick={() => mark(today.day)}>
                {completed.has(today.day) ? t("Reabrir o dia") : t("Marcar como lido")}
              </button>
            </div>
          </>
        )}
      </div>

      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{t("Cronograma")}</h2>
        </div>
        <ul className="list">
          {plan.days.map((day) => {
            const done = completed.has(day.day);
            return (
              <li
                key={day.day}
                className="list-item"
                ref={day.day === current ? currentRef : undefined}
                style={
                  day.day === current
                    ? { borderColor: 'var(--accent)', background: 'var(--accent-soft)' }
                    : undefined
                }
              >
                <button
                  className="icon-btn"
                  aria-label={done ? `Reabrir dia ${day.day}` : `Concluir dia ${day.day}`}
                  onClick={() => mark(day.day)}
                  style={{ color: done ? 'var(--success)' : 'var(--text-3)' }}
                >
                  <Icon name={done ? 'check' : 'plus'} size={20} style={done ? undefined : { opacity: 0.35 }} />
                </button>
                <button className="list-body" style={{ textAlign: 'left' }} onClick={() => openDay(day)}>
                  <span className="list-title" style={{ opacity: done ? 0.6 : 1 }}>
                    {dayLabel(day)}
                  </span>
                  <span className="list-meta">
                    {t("Dia")} {day.day}{day.date ? ` · ${dateLabel(day.date)}` : ''} · {sizeLabel(day)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
