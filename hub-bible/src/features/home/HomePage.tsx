import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { NAV_ITEMS } from '../../app/navigation';
import { ShareSheet } from '../share/ShareSheet';
import { BrandCrest } from '../../components/BrandCrest';
import heroSea from '../../assets/hero-mar.svg';
import { Icon } from '../../components/Icon';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { useSettings } from '../../core/settings/SettingsContext';
import { bookName } from '../../core/bible/canon';
import { getMeta } from '../../core/bible/repository';
import { getVerseOfDay } from '../../core/data/verseOfDay';
import { addFavorite } from '../../core/data/favorites';
import { addToSermon } from '../../core/data/collectVerses';
import { latestSermon, recentItems, sinceLabel } from '../../core/data/dashboard';
import { listPlans, nextPendingDay, planProgress } from '../../core/data/plans';
import { locale, t } from '../../core/i18n';
import { SPECIAL_EDITION } from '../../core/edition';

/**
 * Tela inicial — o painel. Pedido do dono: menos poluído, mais estruturado;
 * a qualidade do espaço e informações objetivas, não a quantidade.
 *
 * Faixas, de cima para baixo: o destaque (versículo do dia, com a imagem do
 * farol sobre o mar); "Hoje" (onde parou, o plano e a próxima pregação, um
 * cartão cada); a grade de ícones de tudo (o dono gosta dela, e a quer logo
 * ali, em todos os tamanhos); e os recentes.
 */
export default function HomePage() {
  const { settings } = useSettings();
  const { notify } = useToast();
  const navigate = useNavigate();
  const [shareOpen, setShareOpen] = useState(false);

  const meta = useAsync(() => getMeta(settings.defaultTranslation), [settings.defaultTranslation]);
  const daily = useAsync(() => getVerseOfDay(settings.defaultTranslation), [settings.defaultTranslation]);
  const plans = useAsync(() => listPlans(), []);
  const recents = useAsync(() => recentItems(5), []);
  const sermon = useAsync(() => latestSermon(), []);

  const quickItems = NAV_ITEMS.filter((i) => i.quick && !i.hidden);
  const position = settings.lastPosition;
  const activePlan = (plans.data ?? []).find((p) => !p.archived);
  const progress = activePlan ? planProgress(activePlan) : 0;
  // com título na frente ("Ap. Fulano de Tal"), a saudação leva o título e o primeiro nome
  const nameParts = settings.userName.trim().split(/\s+/);
  const firstName = nameParts[0]?.endsWith('.') && nameParts[1] ? `${nameParts[0]} ${nameParts[1]}` : nameParts[0] ?? '';
  const now = new Date();
  const hour = now.getHours();
  const hello = `${hour < 12 ? t('Bom dia') : hour < 18 ? t('Boa tarde') : t('Boa noite')}${firstName ? `, ${firstName}` : ''}`;
  const today = now.toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });

  const takeToSermon = async () => {
    if (!daily.data) return;
    const id = await addToSermon({
      book: daily.data.book,
      chapter: daily.data.chapter,
      verses: [daily.data.verse],
      texts: [daily.data.text],
      translationLabel: meta.data?.shortName ?? settings.defaultTranslation,
    });
    notify(t('Mensagem nova criada com o versículo do dia.'));
    navigate(`/sermoes/${id}`);
  };

  const continueTo = position ? `/biblia/${position.book}/${position.chapter}` : '/biblia';

  return (
    <div className="page dash">
      <section className="dash-hero">
        <div className="dash-hero-art" aria-hidden="true">
          <img src={heroSea} alt="" className="dash-hero-sea" draggable={false} />
          <BrandCrest size={210} className="dash-hero-farol" />
        </div>
        <div className="dash-hero-body">
          {SPECIAL_EDITION && <p className="dash-edition">{t('Edição limitada')}</p>}
          <p className="dash-hello">
            <b>{hello}</b>
            <span>{today}</span>
          </p>
          <h1 className="dash-kicker">{t('Versículo do dia')}</h1>
          {daily.loading && <p className="dash-verse">{t('Carregando…')}</p>}
          {daily.data && (
            <>
              <blockquote className="dash-verse">“{daily.data.text}”</blockquote>
              <p className="dash-ref">
                {daily.data.reference}
                {meta.data?.shortName ? ` · ${meta.data.shortName}` : ''}
              </p>
              <div className="dash-hero-actions">
                <button
                  className="btn dash-btn-gold"
                  onClick={() => navigate(`/biblia/${daily.data!.book}/${daily.data!.chapter}?v=${daily.data!.verse}`)}
                >
                  <Icon name="book" size={17} /> {t('Ler o capítulo')}
                </button>
                <button className="btn dash-btn-ghost" onClick={takeToSermon}>
                  <Icon name="sermon" size={17} /> {t('Levar para mensagem')}
                </button>
                {/* compartilhar e favoritar quebram de linha juntos, nunca um sozinho */}
                <span className="dash-hero-icons">
                  <button className="btn dash-btn-ghost dash-btn-icon" onClick={() => setShareOpen(true)} aria-label={t('Compartilhar o versículo do dia')}>
                    <Icon name="share" size={17} />
                  </button>
                  <button
                    className="btn dash-btn-ghost dash-btn-icon"
                    onClick={async () => {
                      await addFavorite({
                        ref: { translation: settings.defaultTranslation, book: daily.data!.book, chapter: daily.data!.chapter, verse: daily.data!.verse },
                        reference: daily.data!.reference,
                        text: daily.data!.text,
                        category: 'promessas',
                      });
                      notify(t('Adicionado aos favoritos.'));
                    }}
                    aria-label={t('Favoritar o versículo do dia')}
                  >
                    <Icon name="star" size={17} />
                  </button>
                </span>
              </div>
            </>
          )}
          {!daily.loading && !daily.data && (
            <p className="dash-verse">
              {t('Abra a Bíblia uma vez para baixar o texto, e o versículo do dia aparece aqui.')}{' '}
              <Link to="/biblia" className="dash-ref">{t('Abrir a Bíblia')} →</Link>
            </p>
          )}
        </div>
      </section>

      <section className="dash-today" aria-label={t('Hoje')}>
        <Link to={continueTo} className="card dash-tile">
          <span className="dash-tile-label">
            <Icon name="book" size={15} /> {t('Continue lendo')}
          </span>
          <b className="dash-tile-title truncate">
            {position ? `${bookName(position.book)} ${position.chapter}` : t('Abrir a Bíblia')}
          </b>
          <span className="dash-tile-meta truncate">
            {position ? meta.data?.shortName ?? meta.data?.name ?? position.translation : t('O lugar onde parou aparece aqui')}
          </span>
          <Icon name="chevron-right" size={18} className="dash-tile-go" />
        </Link>

        <Link to={activePlan ? `/planos/${activePlan.id}` : '/planos'} className="card dash-tile dash-tile-plan">
          <ProgressRing value={progress} />
          <span className="dash-tile-text">
            <span className="dash-tile-label">{t('Plano de leitura')}</span>
            <b className="dash-tile-title truncate">{activePlan ? activePlan.name : t('Escolher um plano')}</b>
            <span className="dash-tile-meta truncate">
              {activePlan ? t('Dia {n} · marcar a leitura', { n: nextPendingDay(activePlan) }) : t('Acompanhe o progresso aqui')}
            </span>
          </span>
        </Link>

        <div className="card dash-tile">
          <span className="dash-tile-label">
            <Icon name="preach" size={15} /> {t('Próxima pregação')}
          </span>
          {sermon.data ? (
            <>
              <Link to={`/sermoes/${sermon.data.id}`} className="dash-tile-title truncate">
                {sermon.data.title || t('Mensagem sem título')}
              </Link>
              <span className="dash-tile-meta">
                {settings.preachingMinutes ? `${settings.preachingMinutes} min` : t('Tempo livre')}
              </span>
            </>
          ) : (
            <>
              <b className="dash-tile-title">{t('Nenhuma ainda')}</b>
              <span className="dash-tile-meta">
                <Link to="/sermoes" className="dash-link">{t('Preparar no Gerador')}</Link>
              </span>
            </>
          )}
        </div>
      </section>

      <section className="dash-all">
        <div className="dash-head"><h2>{t('Tudo do Farol')}</h2></div>
        <div className="grid grid-quick">
          {quickItems.map((item) => (
            <Link key={item.to} to={item.to} className="quick">
              <span className="ico">
                <Icon name={item.icon} size={26} />
              </span>
              <span>{t(item.label)}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="card dash-recents">
        <div className="dash-head"><h2>{t('Recentes')}</h2></div>
        {recents.data && recents.data.length > 0 ? (
          recents.data.map((r) => (
            <Link key={r.id} to={r.path} className="dash-recent">
              <span className="dash-recent-ico"><Icon name={r.icon} size={18} /></span>
              <span className="dash-recent-text">
                <b className="truncate">{r.title}</b>
                <small>{t(r.kind === 'Estudo' ? 'Centro de Estudos' : r.kind)}</small>
              </span>
              <span className="dash-when">{sinceLabel(r.updatedAt)}</span>
            </Link>
          ))
        ) : (
          <p className="dim small" style={{ margin: 0 }}>{t('As mensagens, estudos e cursos em que você mexer aparecem aqui.')}</p>
        )}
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
    <svg className="dash-ring" width="52" height="52" viewBox="0 0 36 36" role="img" aria-label={t('{n}% do plano', { n: pct })}>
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
