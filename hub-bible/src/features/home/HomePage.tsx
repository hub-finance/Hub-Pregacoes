import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NAV_ITEMS } from '../../app/navigation';
import { ShareSheet } from '../share/ShareSheet';
import { BrandCrest } from '../../components/BrandCrest';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { useSettings } from '../../core/settings/SettingsContext';
import { bookName } from '../../core/bible/canon';
import { getMeta } from '../../core/bible/repository';
import { getVerseOfDay } from '../../core/data/verseOfDay';
import { addFavorite } from '../../core/data/favorites';
import { addToSermon } from '../../core/data/collectVerses';
import { dashboardCounts, latestSermon, recentItems, sinceLabel } from '../../core/data/dashboard';
import { readingStats } from '../../core/data/reading';
import { listPlans, nextPendingDay, planProgress } from '../../core/data/plans';

/**
 * Tela inicial — o painel (pedido do dono: mais vivo e interativo, na
 * identidade azul e ouro do brasão). Destaque com o versículo do dia, onde
 * parou, os números do ministério, as ações do dia, os recentes, a semana de
 * leitura e a próxima pregação; no fim, todos os atalhos.
 */
export default function HomePage() {
  const { settings } = useSettings();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);

  const meta = useAsync(() => getMeta(settings.defaultTranslation), [settings.defaultTranslation]);
  const daily = useAsync(() => getVerseOfDay(settings.defaultTranslation), [settings.defaultTranslation]);
  const stats = useAsync(() => readingStats(), []);
  const plans = useAsync(() => listPlans(), []);
  const counts = useAsync(() => dashboardCounts(), []);
  const recents = useAsync(() => recentItems(5), []);
  const sermon = useAsync(() => latestSermon(), []);

  const quickItems = NAV_ITEMS.filter((i) => i.quick);
  const position = settings.lastPosition;
  const activePlan = (plans.data ?? []).find((p) => !p.archived);
  const progress = activePlan ? planProgress(activePlan) : 0;
  const firstName = settings.userName.trim().split(' ')[0];
  const now = new Date();
  const hour = now.getHours();
  const hello = `${hour < 12 ? 'Bom dia' : hour < 18 ? 'Boa tarde' : 'Boa noite'}${firstName ? `, ${firstName}` : ''}`;
  const today = now.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
  const week = stats.data?.last7 ?? [];
  const weekMax = Math.max(1, ...week.map((d) => d.count));
  const readDays = week.filter((d) => d.count > 0).length;

  const takeToSermon = async () => {
    if (!daily.data) return;
    const id = await addToSermon({
      book: daily.data.book,
      chapter: daily.data.chapter,
      verses: [daily.data.verse],
      texts: [daily.data.text],
      translationLabel: meta.data?.shortName ?? settings.defaultTranslation,
    });
    notify('Mensagem nova criada com o versículo do dia.');
    navigate(`/sermoes/${id}`);
  };

  const actions = [
    { to: '/sermoes', icon: 'sermon' as const, title: 'Preparar mensagem', text: 'Gerador com tópicos e Modo Pregação' },
    { to: '/assistente', icon: 'bible-study' as const, title: 'Estudar com o assistente', text: 'Exegese, doutrina e documento' },
    { to: '/estudos', icon: 'folder' as const, title: 'Abrir Estudos', text: 'Apostilas e material de apoio' },
    { to: '/pregacao', icon: 'preach' as const, title: 'Pregar agora', text: 'Tela cheia com a Bíblia ao lado' },
  ];

  return (
    <div className="page dash">
      <section className="dash-hero">
        <BrandCrest size={260} fill="none" className="dash-hero-crest" />
        <p className="dash-hello">
          {hello} · <span>{today}</span>
        </p>
        <h1 className="dash-hero-title">Versículo do dia</h1>
        {daily.loading && <p className="dash-verse">Carregando…</p>}
        {daily.data && (
          <>
            <p className="dash-verse">“{daily.data.text}”</p>
            <p className="dash-ref">
              {daily.data.reference}
              {meta.data?.shortName ? ` · ${meta.data.shortName}` : ''}
            </p>
            <div className="dash-hero-actions">
              <button
                className="btn dash-btn-gold"
                onClick={() => navigate(`/biblia/${daily.data!.book}/${daily.data!.chapter}?v=${daily.data!.verse}`)}
              >
                <Icon name="book" size={17} /> Ler o capítulo
              </button>
              <button className="btn dash-btn-ghost" onClick={() => setShareOpen(true)}>
                <Icon name="share" size={17} /> Compartilhar
              </button>
              <button className="btn dash-btn-ghost" onClick={takeToSermon}>
                <Icon name="sermon" size={17} /> Levar para mensagem
              </button>
              <button
                className="btn dash-btn-ghost"
                onClick={async () => {
                  await addFavorite({
                    ref: { translation: settings.defaultTranslation, book: daily.data!.book, chapter: daily.data!.chapter, verse: daily.data!.verse },
                    reference: daily.data!.reference,
                    text: daily.data!.text,
                    category: 'promessas',
                  });
                  notify('Adicionado aos favoritos.');
                }}
                aria-label="Favoritar o versículo do dia"
              >
                <Icon name="star" size={17} />
              </button>
            </div>
          </>
        )}
        {!daily.loading && !daily.data && (
          <p className="dash-verse">
            Abra a Bíblia uma vez para baixar o texto, e o versículo do dia aparece aqui.{' '}
            <Link to="/biblia" className="dash-ref">Abrir a Bíblia →</Link>
          </p>
        )}
      </section>

      <section className="card dash-continue">
        <div className="dash-head">
          <h2>Continue de onde parou</h2>
          {position && <Link to={`/biblia/${position.book}/${position.chapter}`}>Abrir →</Link>}
        </div>
        {position ? (
          <Link to={`/biblia/${position.book}/${position.chapter}`} className="dash-continue-main">
            <b>{bookName(position.book)} {position.chapter}</b>
            <span>{meta.data?.name ?? position.translation}</span>
          </Link>
        ) : (
          <p className="dim small" style={{ margin: 0 }}>Comece a leitura na Bíblia: o lugar onde parou aparece aqui.</p>
        )}
        {activePlan ? (
          <Link to={`/planos/${activePlan.id}`} className="dash-plan">
            <ProgressRing value={progress} />
            <span>
              <b>{activePlan.name}</b>
              <small>Dia {nextPendingDay(activePlan)} · toque para marcar a leitura</small>
            </span>
          </Link>
        ) : (
          <Link to="/planos" className="dash-plan">
            <ProgressRing value={0} />
            <span>
              <b>Plano de leitura</b>
              <small>Escolha um plano e acompanhe o progresso aqui</small>
            </span>
          </Link>
        )}
      </section>

      <section className="dash-kpis">
        <Link to="/painel" className="card card-link dash-kpi">
          <span className="dash-kpi-ico"><Icon name="flame" size={22} /></span>
          <span><b>{stats.data?.streak ?? 0} {stats.data?.streak === 1 ? 'dia' : 'dias'}</b><small>seguidos de leitura</small></span>
        </Link>
        <Link to="/sermoes" className="card card-link dash-kpi">
          <span className="dash-kpi-ico"><Icon name="sermon" size={22} /></span>
          <span><b>{counts.data?.sermons ?? 0}</b><small>mensagens no Gerador</small></span>
        </Link>
        <Link to="/estudos" className="card card-link dash-kpi">
          <span className="dash-kpi-ico"><Icon name="folder" size={22} /></span>
          <span><b>{counts.data?.studies ?? 0}</b><small>estudos e apostilas</small></span>
        </Link>
        <Link to="/anotacoes" className="card card-link dash-kpi">
          <span className="dash-kpi-ico"><Icon name="note" size={22} /></span>
          <span><b>{counts.data?.notes ?? 0}</b><small>anotações e marcações</small></span>
        </Link>
      </section>

      <section className="dash-today">
        <div className="dash-head"><h2>O que vamos fazer hoje?</h2></div>
        <div className="dash-actions">
          {actions.map((a) => (
            <Link key={a.to} to={a.to} className="dash-action">
              <span className="dash-ico"><Icon name={a.icon} size={22} /></span>
              <b>{a.title}</b>
              <small>{a.text}</small>
            </Link>
          ))}
        </div>
      </section>

      <section className="card dash-recents">
        <div className="dash-head"><h2>Recentes</h2></div>
        {recents.data && recents.data.length > 0 ? (
          recents.data.map((r) => (
            <Link key={r.id} to={r.path} className="dash-recent">
              <span className="dash-recent-ico"><Icon name={r.icon} size={18} /></span>
              <span className="dash-recent-text">
                <small>{r.kind}</small>
                <b className="truncate">{r.title}</b>
              </span>
              <span className="dash-when">{sinceLabel(r.updatedAt)}</span>
              <Icon name="chevron-right" size={16} className="dim" />
            </Link>
          ))
        ) : (
          <p className="dim small" style={{ margin: 0 }}>As mensagens, estudos e cursos em que você mexer aparecem aqui.</p>
        )}
      </section>

      <section className="card dash-week">
        <div className="dash-head">
          <h2>Esta semana</h2>
          <span className="dash-accent">{readDays} de 7 dias</span>
        </div>
        <div className="dash-bars" role="img" aria-label={`Leitura nos últimos 7 dias: ${readDays} dias com leitura`}>
          {week.map((d) => {
            const date = new Date(`${d.day}T12:00:00`);
            const label = date.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '');
            return (
              <div key={d.day} className="dash-bar" title={`${label}: ${d.count} ${d.count === 1 ? 'capítulo' : 'capítulos'}`}>
                <i className={d.count ? 'on' : ''} style={{ height: `${d.count ? Math.max(18, (d.count / weekMax) * 100) : 6}%` }} />
                <span>{label.slice(0, 3)}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="card dash-next">
        <div className="dash-head">
          <h2>Próxima pregação</h2>
          {sermon.data && <Link to={`/sermoes/${sermon.data.id}`}>Abrir →</Link>}
        </div>
        {sermon.data ? (
          <>
            <b className="dash-next-title">{sermon.data.title || 'Mensagem sem título'}</b>
            <p className="dim small" style={{ margin: '4px 0 12px' }}>
              {sermon.data.attachmentId ? 'Arquivo importado' : 'Escrita no Gerador'} · meta {settings.preachingMinutes ?? 'livre'}
              {settings.preachingMinutes ? ' min' : ''}
            </p>
            <button className="btn dash-btn-gold" onClick={() => navigate(`/pregacao/${sermon.data!.id}`)}>
              <Icon name="preach" size={17} /> Pregar agora
            </button>
          </>
        ) : (
          <>
            <p className="dim small" style={{ margin: '0 0 12px' }}>Prepare a primeira mensagem no Gerador.</p>
            <Link className="btn dash-btn-gold" to="/sermoes"><Icon name="sermon" size={17} /> Abrir o Gerador</Link>
          </>
        )}
      </section>

      <section className="dash-all">
        <div className="dash-head"><h2>Tudo do Farol</h2></div>
        <div className="grid grid-quick">
          {quickItems.map((item) => (
            <Link key={item.to} to={item.to} className="quick">
              <span className="ico">
                <Icon name={item.icon} size={26} />
              </span>
              <span>{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {daily.data && (
        <ShareSheet
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          reference={daily.data.reference}
          text={daily.data.text}
          translationLabel={meta.data?.abbrev}
        />
      )}
    </div>
  );
}

/** Anel de progresso do plano de leitura (em porcentagem, 0 a 100). */
function ProgressRing({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <svg className="dash-ring" width="64" height="64" viewBox="0 0 36 36" role="img" aria-label={`${pct}% do plano`}>
      <circle cx="18" cy="18" r="15.5" fill="none" stroke="var(--surface-2)" strokeWidth="4" />
      <circle
        cx="18"
        cy="18"
        r="15.5"
        fill="none"
        stroke="var(--rail-accent)"
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={`${(pct / 100) * 97.4} 100`}
        transform="rotate(-90 18 18)"
      />
      <text x="18" y="21" textAnchor="middle" fontSize="8.5" fontWeight="700" fill="currentColor">{pct}%</text>
    </svg>
  );
}
