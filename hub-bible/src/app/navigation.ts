import type { IconName } from '../components/Icon';
import { HAS_RHEMA } from '../core/edition';

/** Mapa de navegação — fonte única para menu lateral, barra inferior e Home. */

export interface NavItem {
  to: string;
  label: string;
  /** Rótulo curto usado na barra inferior do celular. */
  shortLabel?: string;
  icon: IconName;
  /** Mostrado nos atalhos da tela inicial. */
  quick?: boolean;
  /**
   * O caminho do pregador (pedido do dono, para o menu não parecer de sistema
   * administrativo): ler a Palavra, preparar, ensinar e pregar.
   */
  group: 'ler' | 'preparar' | 'ensinar' | 'pregar' | 'sistema';
  /** Fica fora da lista do menu lateral, que tem atalho próprio para ele. */
  railHidden?: boolean;
  /**
   * Fora do menu e dos atalhos (o dono não usa). A tela continua no app,
   * porque o palco dela é o mesmo das mensagens em HTML e do Modo Aula.
   */
  hidden?: boolean;
}

const ALL_ITEMS: NavItem[] = [
  { to: '/', label: 'Início', icon: 'home', group: 'ler' },
  { to: '/biblia', label: 'Bíblia', icon: 'book', quick: true, group: 'ler' },
  // no menu lateral, a busca é o campo do alto
  { to: '/busca', label: 'Buscar', icon: 'search', quick: true, group: 'ler', railHidden: true },
  { to: '/dicionario', label: 'Dicionário', icon: 'dictionary', quick: true, group: 'ler' },
  // fora do menu (o dono não usa): a estrela na Bíblia continua marcando, e a tela abre pela Ajuda
  { to: '/favoritos', label: 'Favoritos', icon: 'star', quick: true, group: 'ler', hidden: true },
  { to: '/anotacoes', label: 'Anotações', icon: 'note', quick: true, group: 'ler' },
  { to: '/assistente', label: 'Assistente bíblico', shortLabel: 'Assistente', icon: 'bible-study', quick: true, group: 'preparar' },
  { to: '/estudos', label: 'Centro de Estudos', shortLabel: 'Estudos', icon: 'folder', quick: true, group: 'preparar' },
  { to: '/sermoes', label: 'Sermões', icon: 'sermon', quick: true, group: 'preparar' },
  { to: '/guias', label: 'Guias Doutrinários', shortLabel: 'Guias', icon: 'layers', quick: true, group: 'preparar' },
  { to: '/cursos', label: 'Cursos e Treinamentos', shortLabel: 'Cursos', icon: 'library', quick: true, group: 'ensinar' },
  { to: '/rhema', label: 'Rhema', icon: 'study', quick: true, group: 'ensinar' },
  { to: '/escola', label: 'Escola de Ministros', shortLabel: 'Escola', icon: 'school', quick: true, group: 'ensinar' },
  { to: '/pregacao', label: 'Modo Pregação', icon: 'preach', quick: true, group: 'pregar', hidden: true },
  { to: '/planos', label: 'Plano de leitura', icon: 'calendar', quick: true, group: 'pregar' },
  // fora do menu: o documento do assistente já vai para os estudos ou é baixado;
  // a tela continua para quem chega por "Personalizar no Gerar e Exportar"
  { to: '/exportar', label: 'Gerar e Exportar', shortLabel: 'Exportar', icon: 'download', quick: true, group: 'pregar', hidden: true },
  { to: '/painel', label: 'Minha vida ministerial', icon: 'chart', group: 'sistema', hidden: true },
  // no menu lateral, as configurações ficam no cartão do perfil, embaixo
  { to: '/config', label: 'Configurações', icon: 'settings', quick: true, group: 'sistema', railHidden: true },
  { to: '/ajuda', label: 'Ajuda', icon: 'info', group: 'sistema' },
];

/** Na edição 2.0 (reduzida), Rhema e Escola de Ministros não aparecem. */
export const NAV_ITEMS: NavItem[] = ALL_ITEMS.filter(
  (item) => HAS_RHEMA || (item.to !== '/rhema' && item.to !== '/escola'),
);

export const GROUP_LABEL: Record<NavItem['group'], string> = {
  ler: 'Ler',
  preparar: 'Preparar',
  ensinar: 'Ensinar',
  pregar: 'Pregar',
  sistema: 'Aplicativo',
};

/** Itens fixos da barra inferior no celular. */
export const BOTTOM_NAV = ['/', '/biblia', '/busca', '/assistente'];
