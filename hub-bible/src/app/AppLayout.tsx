import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BOTTOM_NAV, GROUP_LABEL, NAV_ITEMS, type NavItem } from './navigation';
import { useOnline } from '../hooks';
import { useSettings, type ResolvedTheme } from '../core/settings/SettingsContext';
import { Icon, type IconName } from '../components/Icon';
import { SearchScopeProvider, useScopedSearch } from './SearchScope';
import { ImmersiveProvider, useImmersive } from './Immersive';
import { BrandCrest } from '../components/BrandCrest';
import { OWNER_NAME, SPECIAL_EDITION } from '../core/edition';
import { Sheet } from '../components/Sheet';
import { bookName } from '../core/bible/canon';
import { newSermon, newStudy, saveDoc } from '../core/data/documents';
import { t } from '../core/i18n';
import { LanguageToggle } from '../components/LanguageToggle';

const groups: NavItem['group'][] = ['ler', 'preparar', 'ensinar', 'pregar', 'sistema'];

const THEME_LABEL: Record<ResolvedTheme, string> = {
  sepia: 'sépia',
  ministerial: 'ministerial',
  institucional: 'institucional',
  preto: 'preto',
  marinho: 'marinho e ouro',
  bordo: 'vinho e mel',
  grafite: 'grafite e menta',
  indigo: 'índigo noturno',
  amarelo: 'preto e amarelo',
  classico: 'clássico',
  estudo: 'estudo',
  petroleo: 'petróleo e ouro',
};

/* A lua serve aos dois temas escuros: o que muda entre eles é a cor da tela,
   e o ícone já vem tingido por ela. */
const themeIcon = (theme: ResolvedTheme): IconName =>
  theme === 'marinho' || theme === 'petroleo' || theme === 'bordo' || theme === 'institucional' || theme === 'classico' || theme === 'estudo' ? 'sun' : theme === 'sepia' ? 'sepia' : 'moon';

export function AppLayout({ children }: { children: ReactNode }) {
  /* O provider precisa envolver `children` para que as telas registrem a busca
     delas, e a barra precisa ler o registro — por isso a casca fica aqui e o
     conteúdo, num componente de dentro. */
  return (
    <SearchScopeProvider>
      <ImmersiveProvider>
        <AppShell>{children}</AppShell>
      </ImmersiveProvider>
    </SearchScopeProvider>
  );
}

function AppShell({ children }: { children: ReactNode }) {
  const online = useOnline();
  const location = useLocation();
  const navigate = useNavigate();
  const { settings, update, resolvedTheme } = useSettings();
  const collapsed = settings.railCollapsed;
  // o nome cabe numa linha mesmo com a letra do sistema aumentada (tablet)
  const nameRef = useRef<HTMLSpanElement>(null);
  useFitOneLine(nameRef, collapsed);
  const searchHere = useScopedSearch();
  const currentItem = NAV_ITEMS.find((i) =>
    i.to === '/' ? location.pathname === '/' : location.pathname.startsWith(i.to),
  );
  const titleRef = useRef<HTMLSpanElement>(null);
  useFitOneLine(titleRef, location.pathname, 0.74);
  // o "+" da barra de baixo: criar mensagem, estudo, perguntar ou anotar
  const [createOpen, setCreateOpen] = useState(false);
  const go = (to: string) => {
    setCreateOpen(false);
    navigate(to);
  };
  const create = async (kind: 'sermon' | 'study') => {
    if (kind === 'sermon') {
      const doc = newSermon();
      await saveDoc('sermon', doc);
      go(`/sermoes/${doc.id}`);
    } else {
      const doc = { ...newStudy(), shelf: 'estudos' as const, category: 'Estudos' };
      await saveDoc('study', doc);
      go(`/estudos/${doc.id}`);
    }
  };
  const immersive = useImmersive();

  const cycleTheme = () => {
    // do papel ao mais escuro, na ordem em que a vista desce a luz
    const base = ['estudo', 'classico', 'sepia', 'institucional', 'marinho', 'bordo', 'ministerial', 'indigo', 'grafite', 'preto', 'amarelo'] as const;
    // o tema exclusivo só existe na edição limitada
    const order: ResolvedTheme[] = SPECIAL_EDITION ? ['petroleo', ...base] : [...base];
    const current = order.indexOf(resolvedTheme);
    update({ theme: order[(current + 1) % order.length] });
  };

  const bottomItems = BOTTOM_NAV.map((to) => NAV_ITEMS.find((i) => i.to === to)!).filter(Boolean);

  return (
    /* Em leitura imersiva as barras saem de cena e voltam a um toque; as regras
       ficam no CSS, e o que a casca diz é só em que estado ela está. */
    <div
      className={`app-shell${immersive.active ? ' immersive' : ''}${
        immersive.active && immersive.chrome ? ' chrome' : ''
      }${collapsed ? ' rail-collapsed' : ''}`}
    >
      <nav className={`rail${collapsed ? ' collapsed' : ''}`} aria-label={t('Menu principal')}>
        <div className="brand rail-brand">
          <BrandCrest size={48} className="rail-crest" title={t('Farol da Palavra')} />
          {/* o nome numa linha só, em duas alturas: FAROL / DA PALAVRA */}
          <span className="rail-brand-text">
            <span className="rail-brand-name" ref={nameRef}>{t('Farol')}</span>
            <span className="rail-brand-sub">{t('da Palavra')}</span>
            {SPECIAL_EDITION && (
              <span className="rail-edition">
                {t('Edição limitada')}
                {OWNER_NAME && <span className="rail-edition-owner">{OWNER_NAME}</span>}
              </span>
            )}
          </span>
          <button
            className="icon-btn rail-toggle"
            onClick={() => update({ railCollapsed: !collapsed })}
            aria-label={collapsed ? t('Abrir o menu') : t('Recolher o menu')}
            aria-expanded={!collapsed}
            title={collapsed ? t('Abrir o menu') : t('Recolher o menu')}
          >
            <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size={18} />
          </button>
        </div>

        <button className="rail-search" onClick={() => navigate('/busca')} aria-label={t('Buscar na Bíblia')} title={collapsed ? t('Buscar na Bíblia') : undefined}>
          <Icon name="search" size={18} />
          <span>{t('Buscar na Bíblia…')}</span>
        </button>

        {settings.lastPosition && (
          <NavLink
            to={`/biblia/${settings.lastPosition.book}/${settings.lastPosition.chapter}`}
            className="rail-continue"
            aria-label={`${t('Continuar lendo')} ${bookName(settings.lastPosition.book)} ${settings.lastPosition.chapter}`}
          >
            <span className="rail-continue-label">{t('Continuar lendo')}</span>
            <span className="rail-continue-title">
              {bookName(settings.lastPosition.book)} {settings.lastPosition.chapter}
            </span>
          </NavLink>
        )}

        {groups.map((group) => (
          <div key={group}>
            <div className="rail-group-label">{t(GROUP_LABEL[group])}</div>
            {NAV_ITEMS.filter((i) => i.group === group && !i.railHidden && !i.hidden).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `rail-item${isActive ? ' active' : ''}`}
                aria-label={t(item.label)}
                title={collapsed ? t(item.label) : undefined}
              >
                <span className="ico">
                  <Icon name={item.icon} />
                </span>
                <span className="truncate">{t(item.label)}</span>
                {item.to === '/assistente' && <em className="rail-tag">{t('IA')}</em>}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="spacer" />
        {/* o perfil: nome, tema e configurações, num cartão só */}
        <div className="rail-me">
          <span className="rail-avatar" aria-hidden="true">
            {(settings.userName.trim()[0] ?? 'F').toUpperCase()}
          </span>
          <span className="rail-me-text">
            <b className="truncate">{settings.userName.trim().split(' ')[0] || t('Bem-vindo')}</b>
            <small className="truncate">{t('Tema: {nome}', { nome: t(THEME_LABEL[resolvedTheme]) })}</small>
          </span>
          <button
            className="icon-btn rail-me-btn"
            onClick={cycleTheme}
            aria-label={t('Trocar tema (atual: {nome})', { nome: t(THEME_LABEL[resolvedTheme]) })}
            title={t('Tema: {nome}', { nome: t(THEME_LABEL[resolvedTheme]) })}
          >
            <Icon name={themeIcon(resolvedTheme)} size={18} />
          </button>
          <button className="icon-btn rail-me-btn" onClick={() => navigate('/config')} aria-label={t('Configurações')} title={t('Configurações')}>
            <Icon name="settings" size={18} />
          </button>
        </div>
      </nav>

      <div className="app-main">
        {!online && (
          <div className="net-banner" role="status">
            <Icon name="offline" size={18} />
            <span>{t('Você está offline. Seus dados e o texto já baixado continuam disponíveis.')}</span>
          </div>
        )}

        <header className="topbar">
          {/* no tablet/desktop o menu lateral já está visível */}
          <button className="icon-btn menu-toggle" onClick={() => navigate('/')} aria-label={t('Ir para início')}>
            <Icon name="home" size={22} />
          </button>
          <div className="brand" style={{ flex: 1, minWidth: 0 }}>
            {/* no celular vai o nome curto (Assistente, Guias…), e a letra
                encolhe o bastante para caber ao lado das bandeiras */}
            <span className="topbar-title truncate" ref={titleRef}>
              <span className="topbar-title-long">{t(currentItem?.label ?? 'Farol da Palavra')}</span>
              <span className="topbar-title-short">{t(currentItem?.shortLabel ?? currentItem?.label ?? 'Farol da Palavra')}</span>
            </span>
          </div>
          <LanguageToggle className="topbar-lang" />
          {/* Em Cursos, Rhema e Sermões a lupa procura naquilo que está aberto.
              Só na falta de uma busca da tela é que ela leva à busca bíblica. */}
          <button
            className="icon-btn"
            onClick={() => (searchHere ? searchHere() : navigate('/busca'))}
            aria-label={searchHere ? t('Procurar nesta tela') : t('Buscar na Bíblia')}
          >
            <Icon name="search" />
          </button>
          <button
            className="icon-btn"
            onClick={() => navigate('/config')}
            aria-label={t('Configurações')}
          >
            <Icon name="settings" />
          </button>
          <button
            className="icon-btn"
            onClick={cycleTheme}
            aria-label={t('Alternar tema (atual: {nome})', { nome: t(THEME_LABEL[resolvedTheme]) })}
          >
            <Icon name={themeIcon(resolvedTheme)} />
          </button>
        </header>

        {children}
      </div>

      <nav className="bottom-nav" aria-label={t('Navegação rápida')}>
        {bottomItems.map((item, index) => (
          <BottomItem key={item.to} item={item} withCreate={index === 1} onCreate={() => setCreateOpen(true)} />
        ))}
      </nav>

      <Sheet open={createOpen} title={t('Criar')} onClose={() => setCreateOpen(false)}>
        <div className="create-grid">
          <button className="create-item" onClick={() => create('sermon')}>
            <span className="create-ico"><Icon name="sermon" size={22} /></span>
            <b>{t('Nova mensagem')}</b>
            <small>{t('No Gerador')}</small>
          </button>
          <button className="create-item" onClick={() => create('study')}>
            <span className="create-ico"><Icon name="folder" size={22} /></span>
            <b>{t('Novo estudo')}</b>
            <small>{t('No Centro de Estudos')}</small>
          </button>
          <button className="create-item" onClick={() => go('/assistente')}>
            <span className="create-ico"><Icon name="bible-study" size={22} /></span>
            <b>{t('Perguntar ao assistente')}</b>
            <small>{t('Estudo, exegese, doutrina')}</small>
          </button>
          <button className="create-item" onClick={() => go('/anotacoes')}>
            <span className="create-ico"><Icon name="note" size={22} /></span>
            <b>{t('Anotação')}</b>
            <small>{t('Em Anotações')}</small>
          </button>
        </div>
      </Sheet>
    </div>
  );
}

/**
 * Reduz a letra de um texto de uma linha até ele caber na largura do pai.
 *
 * Mede o texto já desenhado, e não calcula pela letra do CSS: no Android a
 * letra do sistema multiplica todo texto, e só a medida real enxerga isso.
 * Como a largura cresce na mesma proporção da letra, um ou dois passos bastam.
 */
function useFitOneLine(ref: React.RefObject<HTMLElement>, dep: unknown, minScale = 0) {
  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const fit = () => {
      el.style.fontSize = '';
      const avail = parent.clientWidth;
      if (!avail) return;
      let size = parseFloat(getComputedStyle(el).fontSize);
      // abaixo do piso, o texto fica com reticências em vez de miúdo demais
      const floor = size * minScale;
      for (let i = 0; i < 4 && el.scrollWidth > avail && size > floor; i++) {
        size = Math.max(floor, Math.floor(size * (avail / el.scrollWidth) * 0.97 * 10) / 10);
        el.style.fontSize = `${size}px`;
      }
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(parent);
    return () => ro.disconnect();
  }, [ref, dep]);
}

/** Item da barra de baixo; depois do segundo vem o botão dourado de criar. */
function BottomItem({ item, withCreate, onCreate }: { item: NavItem; withCreate: boolean; onCreate: () => void }) {
  return (
    <>
      <NavLink
        to={item.to}
        end={item.to === '/'}
        className={({ isActive }) => `bottom-nav-item${isActive ? ' active' : ''}`}
      >
        <span className="ico">
          <Icon name={item.icon} size={22} />
        </span>
        <span>{t(item.shortLabel ?? item.label)}</span>
      </NavLink>
      {withCreate && (
        <button className="bottom-nav-create" onClick={onCreate} aria-label={t('Criar: mensagem, estudo, pergunta ou anotação')}>
          <Icon name="plus" size={26} />
        </button>
      )}
    </>
  );
}
