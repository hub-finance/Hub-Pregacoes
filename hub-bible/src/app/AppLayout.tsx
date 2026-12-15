import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { BOTTOM_NAV, GROUP_LABEL, NAV_ITEMS, type NavItem } from './navigation';
import { useOnline } from '../hooks';
import { useSettings, type ResolvedTheme } from '../core/settings/SettingsContext';
import { Icon, type IconName } from '../components/Icon';
import { SearchScopeProvider, useScopedSearch } from './SearchScope';
import { ImmersiveProvider, useImmersive } from './Immersive';
import { BrandCrest } from '../components/BrandCrest';
import { Sheet } from '../components/Sheet';
import { bookName } from '../core/bible/canon';
import { newSermon, newStudy, saveDoc } from '../core/data/documents';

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
};

/* A lua serve aos dois temas escuros: o que muda entre eles é a cor da tela,
   e o ícone já vem tingido por ela. */
const themeIcon = (theme: ResolvedTheme): IconName =>
  theme === 'marinho' || theme === 'bordo' || theme === 'institucional' || theme === 'classico' || theme === 'estudo' ? 'sun' : theme === 'sepia' ? 'sepia' : 'moon';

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
    const order = ['estudo', 'classico', 'sepia', 'institucional', 'marinho', 'bordo', 'ministerial', 'indigo', 'grafite', 'preto', 'amarelo'] as const;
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
      <nav className={`rail${collapsed ? ' collapsed' : ''}`} aria-label="Menu principal">
        <div className="brand rail-brand">
          <BrandCrest size={48} className="rail-crest" title="Farol da Palavra" />
          {/* o nome numa linha só, em duas alturas: FAROL / DA PALAVRA */}
          <span className="rail-brand-text">
            <span className="rail-brand-name" ref={nameRef}>Farol</span>
            <span className="rail-brand-sub">da Palavra</span>
          </span>
          <button
            className="icon-btn rail-toggle"
            onClick={() => update({ railCollapsed: !collapsed })}
            aria-label={collapsed ? 'Abrir o menu' : 'Recolher o menu'}
            aria-expanded={!collapsed}
            title={collapsed ? 'Abrir o menu' : 'Recolher o menu'}
          >
            <Icon name={collapsed ? 'chevron-right' : 'chevron-left'} size={18} />
          </button>
        </div>

        <button className="rail-search" onClick={() => navigate('/busca')} aria-label="Buscar na Bíblia" title={collapsed ? 'Buscar na Bíblia' : undefined}>
          <Icon name="search" size={18} />
          <span>Buscar na Bíblia…</span>
        </button>

        {settings.lastPosition && (
          <NavLink
            to={`/biblia/${settings.lastPosition.book}/${settings.lastPosition.chapter}`}
            className="rail-continue"
            aria-label={`Continuar lendo ${bookName(settings.lastPosition.book)} ${settings.lastPosition.chapter}`}
          >
            <span className="rail-continue-label">Continuar lendo</span>
            <span className="rail-continue-title">
              {bookName(settings.lastPosition.book)} {settings.lastPosition.chapter}
            </span>
          </NavLink>
        )}

        {groups.map((group) => (
          <div key={group}>
            <div className="rail-group-label">{GROUP_LABEL[group]}</div>
            {NAV_ITEMS.filter((i) => i.group === group && !i.railHidden && !i.hidden).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) => `rail-item${isActive ? ' active' : ''}`}
                aria-label={item.label}
                title={collapsed ? item.label : undefined}
              >
                <span className="ico">
                  <Icon name={item.icon} />
                </span>
                <span className="truncate">{item.label}</span>
                {item.to === '/assistente' && <em className="rail-tag">IA</em>}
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
            <b className="truncate">{settings.userName.trim().split(' ')[0] || 'Bem-vindo'}</b>
            <small className="truncate">Tema: {THEME_LABEL[resolvedTheme]}</small>
          </span>
          <button
            className="icon-btn rail-me-btn"
            onClick={cycleTheme}
            aria-label={`Trocar tema (atual: ${THEME_LABEL[resolvedTheme]})`}
            title={`Tema: ${THEME_LABEL[resolvedTheme]}`}
          >
            <Icon name={themeIcon(resolvedTheme)} size={18} />
          </button>
          <button className="icon-btn rail-me-btn" onClick={() => navigate('/config')} aria-label="Configurações" title="Configurações">
            <Icon name="settings" size={18} />
          </button>
        </div>
      </nav>

      <div className="app-main">
        {!online && (
          <div className="net-banner" role="status">
            <Icon name="offline" size={18} />
            <span>
              Você está offline. Seus dados e o texto já baixado continuam disponíveis.
            </span>
          </div>
        )}

        <header className="topbar">
          {/* no tablet/desktop o menu lateral já está visível */}
          <button className="icon-btn menu-toggle" onClick={() => navigate('/')} aria-label="Ir para início">
            <Icon name="home" size={22} />
          </button>
          <div className="brand" style={{ flex: 1, minWidth: 0 }}>
            <span className="topbar-title truncate">
              {NAV_ITEMS.find((i) =>
                i.to === '/' ? location.pathname === '/' : location.pathname.startsWith(i.to),
              )?.label ?? 'Farol da Palavra'}
            </span>
          </div>
          {/* Em Cursos, Rhema e Sermões a lupa procura naquilo que está aberto.
              Só na falta de uma busca da tela é que ela leva à busca bíblica. */}
          <button
            className="icon-btn"
            onClick={() => (searchHere ? searchHere() : navigate('/busca'))}
            aria-label={searchHere ? 'Procurar nesta tela' : 'Buscar na Bíblia'}
          >
            <Icon name="search" />
          </button>
          <button
            className="icon-btn"
            onClick={() => navigate('/config')}
            aria-label="Configurações"
          >
            <Icon name="settings" />
          </button>
          <button
            className="icon-btn"
            onClick={cycleTheme}
            aria-label={`Alternar tema (atual: ${THEME_LABEL[resolvedTheme]})`}
          >
            <Icon name={themeIcon(resolvedTheme)} />
          </button>
        </header>

        {children}
      </div>

      <nav className="bottom-nav" aria-label="Navegação rápida">
        {bottomItems.map((item, index) => (
          <BottomItem key={item.to} item={item} withCreate={index === 1} onCreate={() => setCreateOpen(true)} />
        ))}
      </nav>

      <Sheet open={createOpen} title="Criar" onClose={() => setCreateOpen(false)}>
        <div className="create-grid">
          <button className="create-item" onClick={() => create('sermon')}>
            <span className="create-ico"><Icon name="sermon" size={22} /></span>
            <b>Nova mensagem</b>
            <small>No Gerador</small>
          </button>
          <button className="create-item" onClick={() => create('study')}>
            <span className="create-ico"><Icon name="folder" size={22} /></span>
            <b>Novo estudo</b>
            <small>No Centro de Estudos</small>
          </button>
          <button className="create-item" onClick={() => go('/assistente')}>
            <span className="create-ico"><Icon name="bible-study" size={22} /></span>
            <b>Perguntar ao assistente</b>
            <small>Estudo, exegese, doutrina</small>
          </button>
          <button className="create-item" onClick={() => go('/anotacoes')}>
            <span className="create-ico"><Icon name="note" size={22} /></span>
            <b>Anotação</b>
            <small>Em Anotações</small>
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
function useFitOneLine(ref: React.RefObject<HTMLElement>, dep: unknown) {
  useLayoutEffect(() => {
    const el = ref.current;
    const parent = el?.parentElement;
    if (!el || !parent) return;
    const fit = () => {
      el.style.fontSize = '';
      const avail = parent.clientWidth;
      if (!avail) return;
      let size = parseFloat(getComputedStyle(el).fontSize);
      for (let i = 0; i < 4 && el.scrollWidth > avail; i++) {
        size = Math.floor(size * (avail / el.scrollWidth) * 0.97 * 10) / 10;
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
        <span>{item.shortLabel ?? item.label}</span>
      </NavLink>
      {withCreate && (
        <button className="bottom-nav-create" onClick={onCreate} aria-label="Criar: mensagem, estudo, pergunta ou anotação">
          <Icon name="plus" size={26} />
        </button>
      )}
    </>
  );
}
