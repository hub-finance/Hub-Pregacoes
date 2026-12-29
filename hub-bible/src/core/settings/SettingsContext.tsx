import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { HighlightCategory } from '../categories';
import { HIGHLIGHT_CATEGORIES } from '../categories';
import { setLang, type Lang } from '../i18n';
import { OWNER_NAME, SPECIAL_EDITION } from '../edition';

export type ThemeChoice = 'system' | 'sepia' | 'ministerial' | 'institucional' | 'preto' | 'marinho' | 'bordo' | 'grafite' | 'indigo' | 'amarelo' | 'petroleo';

/**
 * Temas que saíram (pedido do pregador) e o mais parecido que fica no lugar:
 * ninguém abre o app num tema que não existe mais.
 */
// temas que saíram: quem usava passa ao mais parecido (Esmeralda e Azul safira
// saíram em 05/12/2026, a pedido do dono, e vão para o Marinho e ouro)
// Claro e Noite azul saíram em 09/12/2026: repetiam o Marinho e ouro e o
// Ministerial, e o dono preferiu menos temas, cada um com cara própria
// Clássico e Estudo saíram em 29/12/2026, a pedido do dono: vão para o Institucional, também claro
const RETIRED_THEMES: Record<string, ThemeChoice> = { classico: 'institucional', estudo: 'institucional', dark: 'preto', celeste: 'marinho', jardim: 'marinho', safira: 'marinho', esmeralda: 'marinho', light: 'marinho', azul: 'ministerial' };

/** O tema de fato aplicado — `system` já resolvido em claro ou escuro. */
export type ResolvedTheme = Exclude<ThemeChoice, 'system'>;

/** Cor da barra do sistema, por tema. */
const THEME_COLOR: Record<ResolvedTheme, string> = {
  sepia: '#f3e9d8',
  ministerial: '#0f172a',
  institucional: '#1f4373',
  preto: '#000000',
  marinho: '#082038',
  bordo: '#60272d',
  grafite: '#121921',
  indigo: '#1c1747',
  amarelo: '#000000',
  petroleo: '#0a3238',
};

/**
 * Tipos de letra da leitura. Lora e Source Sans são as mesmas fontes dos PDFs
 * (public/fonts, licença OFL): já vêm no app e funcionam sem internet.
 */
export type ReaderFont = 'serif' | 'lora' | 'sans' | 'source';

/**
 * Estilo do texto bíblico. "Azul e dourado" é a aparência das respostas do
 * Assistente que o dono achou bonita: Source Sans 3, texto marinho e o ouro
 * nos números, na capitular e no título; há também a versão com letras
 * pretas. A letra (tipo) continua a escolhida em "Tipo de letra".
 */
export type ReaderStyle = 'tema' | 'azul-dourado' | 'preto-dourado';

export const READER_STYLE_OPTIONS: Array<{ value: ReaderStyle; label: string }> = [
  { value: 'tema', label: 'Cores do tema' },
  { value: 'azul-dourado', label: 'Letras azuis com dourado' },
  { value: 'preto-dourado', label: 'Letras pretas com dourado' },
];

export const READER_FONT_STACK: Record<ReaderFont, string> = {
  serif: 'var(--font-serif)',
  lora: "'Lora', var(--font-serif)",
  sans: 'var(--font-ui)',
  source: "'Source Sans 3', var(--font-ui)",
};

export const READER_FONT_OPTIONS: Array<{ value: ReaderFont; label: string }> = [
  { value: 'serif', label: 'Serifada (leitura clássica)' },
  { value: 'lora', label: 'Lora — serifada elegante' },
  { value: 'sans', label: 'Sem serifa (moderna)' },
  { value: 'source', label: 'Source Sans — sem serifa, bem legível' },
];

export interface ReadingPosition {
  translation: string;
  book: string;
  chapter: number;
  verse?: number;
  at: number;
}

export interface AppSettings {
  userName: string;
  theme: ThemeChoice;
  /** Fundo escolhido para a imagem do versículo. Vazio = seguir o tema. */
  shareBackground?: string;
  /** Cor do farol em marca d'água na imagem do versículo ('nenhum' tira). */
  shareMark?: string;
  /** Formato da imagem: quadrado (feed, WhatsApp) ou story (vertical). */
  shareFormat?: 'quadrado' | 'story';
  contrast: 'normal' | 'high';
  fontScale: number;
  leading: number;
  measure: number;
  readerFont: ReaderFont;
  /** Cores e letra do texto bíblico (ver ReaderStyle). */
  readerStyle?: ReaderStyle;
  /** Letra das respostas e do documento do Assistente bíblico. */
  assistantFont: ReaderFont;
  /** Tamanho da letra no Assistente bíblico e na aba Estudar (1 = 100%). */
  assistantScale: number;
  verseLayout: 'paragraph' | 'lines';
  /** Alinhamento do texto bíblico. */
  textAlign: 'left' | 'justify';
  /** Capitular: número do capítulo em corpo grande no início do texto. */
  dropCap: boolean;
  /** Leitura imersiva: as barras somem ao rolar e voltam a um toque. */
  immersiveReading: boolean;
  /** Deslizar para os lados no texto troca de capítulo (padrão: ligado). */
  swipeChapters?: boolean;
  /** Leitura contínua: o capítulo anterior e o seguinte emendam no atual. Desligada por padrão. */
  continuousReading?: boolean;
  /** Menu lateral recolhido: só os ícones, para sobrar largura ao conteúdo. */
  railCollapsed: boolean;
  defaultTranslation: string;
  compareTranslation: string | null;
  /** Traduções extras para comparação (aceita mais de uma). */
  compareTranslations: string[];
  /** Disposição da comparação: empilhada ou em colunas. */
  compareLayout: 'stacked' | 'columns';
  customCategories: HighlightCategory[];
  lastPosition: ReadingPosition | null;
  onboarded: boolean;
  /** Duração alvo da mensagem, em minutos. `null` = tempo livre. */
  preachingMinutes: number | null;
  /** Corpo do texto no Modo Pregação, independente do tamanho do leitor. */
  preachingScale: number;
  /** Corpo do texto na Bíblia ao lado (tela dividida), ajustável ali mesmo. */
  panelScale: number;
  /** Quanto da largura cabe à Bíblia na tela dividida, em porcentagem. */
  splitRatio: number;
  /** Ampliação do documento importado (PDF/Word) na tela cheia. */
  docZoom: number;
  /** Aparar as margens brancas do PDF, para a letra render mais na coluna. */
  trimMargins: boolean;
  /** Idioma da interface (bandeira). Não troca a Bíblia escolhida. */
  language?: Lang;
  /** Versão das preferências — permite reaplicar padrões melhores em quem já usa. */
  settingsVersion: number;
}

/** Larguras de leitura, em rem. "Cheia" aproveita quase toda a tela do tablet. */
export const MEASURE_PRESETS = [
  { label: 'Estreita', value: 38 },
  { label: 'Média', value: 48 },
  { label: 'Larga', value: 58 },
  { label: 'Cheia', value: 76 },
] as const;

/** Versão atual das preferências. Ao subir, `migrate` reaplica o que mudou. */
const SETTINGS_VERSION = 3;

const STORAGE_KEY = 'hub-bible:appearance';

/* a edição limitada já abre do jeito do dono: o nome, o tema exclusivo, o
   inglês e a King James */
export const DEFAULT_SETTINGS: AppSettings = {
  userName: OWNER_NAME,
  theme: SPECIAL_EDITION ? 'petroleo' : 'system',
  ...(SPECIAL_EDITION ? { language: 'en' as Lang } : {}),
  shareBackground: undefined,
  shareMark: undefined,
  shareFormat: undefined,
  contrast: 'normal',
  fontScale: 1,
  leading: 1.75,
  measure: 58,
  readerFont: 'serif',
  // a letra que o assistente sempre teve: nada muda até o pregador escolher
  assistantFont: 'sans',
  assistantScale: 1,
  verseLayout: 'paragraph',
  textAlign: 'left',
  dropCap: true,
  immersiveReading: true,
  railCollapsed: false,
  defaultTranslation: SPECIAL_EDITION ? 'en_kjv' : 'pt_almeida',
  compareTranslation: null,
  compareTranslations: [],
  compareLayout: 'stacked',
  customCategories: [],
  lastPosition: null,
  onboarded: false,
  preachingMinutes: 40,
  preachingScale: 1,
  panelScale: 0.9,
  splitRatio: 42,
  docZoom: 1,
  trimMargins: true,
  settingsVersion: SETTINGS_VERSION,
};

/**
 * Aplica melhorias de padrão a quem já usava o app.
 * v2 — a largura de leitura padrão era estreita demais em tablets: quem nunca
 * mexeu no ajuste (ficou nos 38rem antigos) passa a usar a largura nova.
 */
function migrate(merged: AppSettings, storedVersion: number): AppSettings {
  let next = merged;
  if (storedVersion < 2) {
    next = { ...next, measure: next.measure === 38 ? DEFAULT_SETTINGS.measure : next.measure };
  }
  if (storedVersion < 3) {
    // compareTranslation (single) → compareTranslations (array)
    if (next.compareTranslation && !next.compareTranslations.length) {
      next = { ...next, compareTranslations: [next.compareTranslation] };
    }
  }
  const retired = RETIRED_THEMES[next.theme as string];
  if (retired) next = { ...next, theme: retired };
  // o tema exclusivo da edição limitada não existe nas outras edições
  if (next.theme === 'petroleo' && !SPECIAL_EDITION) next = { ...next, theme: 'marinho' };
  return { ...next, settingsVersion: SETTINGS_VERSION };
}

function read(): AppSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    // a versão precisa vir do que estava gravado, antes de misturar com os padrões
    return migrate({ ...DEFAULT_SETTINGS, ...parsed }, parsed.settingsVersion ?? 1);
  } catch {
    return DEFAULT_SETTINGS;
  }
}

interface SettingsContextValue {
  settings: AppSettings;
  update: (patch: Partial<AppSettings>) => void;
  reset: () => void;
  categories: HighlightCategory[];
  resolvedTheme: ResolvedTheme;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(read);
  /* o idioma vale já neste desenho: os textos dos filhos são traduzidos ao
     desenhar, e um efeito chegaria tarde demais */
  setLang(settings.language ?? 'pt');
  useEffect(() => {
    document.documentElement.lang = settings.language === 'en' ? 'en' : 'pt-BR';
    document.title = settings.language === 'en' ? 'Lighthouse of the Word — Bible and Ministry' : 'Farol da Palavra — Bíblia e Ministério';
  }, [settings.language]);
  const [systemDark, setSystemDark] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-color-scheme: dark)').matches,
  );

  useEffect(() => {
    const mq = matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  const resolvedTheme = useMemo<ResolvedTheme>(() => {
    if (settings.theme === 'system') return systemDark ? 'preto' : 'marinho';
    return settings.theme;
  }, [settings.theme, systemDark]);

  // aplica tokens no <html> — um único ponto de verdade para o visual
  useEffect(() => {
    const root = document.documentElement;
    root.dataset.theme = resolvedTheme;
    root.dataset.contrast = settings.contrast;
    root.dataset.readerStyle = settings.readerStyle ?? 'tema';
    root.style.setProperty('--reader-scale', String(settings.fontScale));
    root.style.setProperty('--reader-leading', String(settings.leading));
    // o limite em vw garante que a coluna nunca estoure a tela do celular
    root.style.setProperty('--reader-measure', `min(${settings.measure}rem, 94vw)`);
    root.style.setProperty(
      '--font-reader',
      READER_FONT_STACK[settings.readerFont] ?? READER_FONT_STACK.serif,
    );
    root.style.setProperty(
      '--font-assistant',
      READER_FONT_STACK[settings.assistantFont] ?? READER_FONT_STACK.sans,
    );
    root.style.setProperty('--assistant-scale', String(settings.assistantScale ?? 1));
    const meta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (meta) meta.setAttribute('content', THEME_COLOR[resolvedTheme]);
  }, [resolvedTheme, settings.contrast, settings.fontScale, settings.leading, settings.measure, settings.readerFont, settings.readerStyle, settings.assistantFont, settings.assistantScale]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    } catch {
      /* armazenamento indisponível (modo privado) — o app segue funcionando */
    }
  }, [settings]);

  const update = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const reset = useCallback(() => setSettings(DEFAULT_SETTINGS), []);

  const categories = useMemo(
    () => [...HIGHLIGHT_CATEGORIES, ...settings.customCategories],
    [settings.customCategories],
  );

  const value = useMemo(
    () => ({ settings, update, reset, categories, resolvedTheme }),
    [settings, update, reset, categories, resolvedTheme],
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error('useSettings precisa estar dentro de <SettingsProvider>');
  return ctx;
}
