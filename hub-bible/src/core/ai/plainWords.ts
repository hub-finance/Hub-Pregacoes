/**
 * Vocabulário simples nas respostas da IA (pedido do dono).
 *
 * Os modelos insistem em palavras rebuscadas ("nevrálgico", "arquitetônico",
 * "solidariedade representativa") que enfeitam e não ajudam o pregador. Duas
 * camadas, porque só a instrução não basta:
 *  1. a regra com a lista vai no pedido (o modelo evita a maior parte);
 *  2. o que escapar é trocado aqui, depois da resposta, por uma palavra comum.
 *
 * Só passa pela troca o texto gerado pela IA. O texto bíblico vem do
 * repositório local e nunca chega aqui. As palavras da lista também não
 * aparecem nas traduções da Bíblia.
 */

const STORAGE_KEY = 'hub-bible:ai-palavras-evitar';

export interface WordSwap {
  /** forma rebuscada, em minúsculas */
  from: string;
  /** troca simples; vazio = só evitar (vai no pedido, sem troca automática) */
  to: string;
  /** só para a troca automática; não vai para a lista do pedido */
  quiet?: boolean;
}

/** adjetivo de quatro formas (-o, -a, -os, -as) para uma troca singular/plural */
function adj(stem: string, singular: string, plural: string): WordSwap[] {
  return [
    { from: `${stem}o`, to: singular },
    { from: `${stem}a`, to: singular },
    { from: `${stem}os`, to: plural },
    { from: `${stem}as`, to: plural },
  ];
}

export const DEFAULT_SWAPS: WordSwap[] = [
  { from: 'solidariedade representativa', to: 'identificação' },
  ...adj('nevrálgic', 'central', 'centrais'),
  // "a arquitetônica do texto" é substantivo: vira "a estrutura"
  ...['a', 'da', 'na', 'pela', 'sua', 'esta', 'essa'].map((w) => ({ from: `${w} arquitetônica`, to: `${w} estrutura`, quiet: true })),
  ...adj('arquitetônic', 'estrutural', 'estruturais'),
  ...adj('paradigmátic', 'exemplar', 'exemplares'),
  ...adj('emblemátic', 'marcante', 'marcantes'),
  ...adj('intrínsec', 'próprio', 'próprios'),
  ...adj('ontológic', 'do ser', 'do ser'),
  ...adj('epistemológic', 'do conhecimento', 'do conhecimento'),
  ...adj('teleológic', 'de propósito', 'de propósito'),
  ...adj('axiológic', 'de valores', 'de valores'),
  ...adj('holístic', 'completo', 'completos'),
  ...adj('profícu', 'proveitoso', 'proveitosos'),
  ...adj('hodiern', 'atual', 'atuais'),
  ...adj('precípu', 'principal', 'principais'),
  { from: 'inexorável', to: 'inevitável' },
  { from: 'inexoráveis', to: 'inevitáveis' },
  { from: 'inelutável', to: 'inevitável' },
  { from: 'inelutáveis', to: 'inevitáveis' },
  { from: 'premente', to: 'urgente' },
  { from: 'prementes', to: 'urgentes' },
  { from: 'pujante', to: 'forte' },
  { from: 'pujantes', to: 'fortes' },
  { from: 'subjacente', to: 'de fundo' },
  { from: 'subjacentes', to: 'de fundo' },
  { from: 'idiossincrasia', to: 'particularidade' },
  { from: 'idiossincrasias', to: 'particularidades' },
  { from: 'dicotomia', to: 'divisão' },
  { from: 'dicotomias', to: 'divisões' },
  { from: 'tessitura', to: 'trama' },
  { from: 'arcabouço', to: 'fundamento' },
  { from: 'arcabouços', to: 'fundamentos' },
  { from: 'liame', to: 'laço' },
  { from: 'liames', to: 'laços' },
  { from: 'cerne', to: 'centro' },
  { from: 'escopo', to: 'alcance' },
  { from: 'sobremaneira', to: 'muito' },
  { from: 'outrossim', to: 'além disso' },
  { from: 'destarte', to: 'assim' },
  { from: 'mormente', to: 'principalmente' },
  { from: 'precipuamente', to: 'principalmente' },
  { from: 'hodiernamente', to: 'hoje' },
];

/**
 * Lista do usuário, uma por linha: "palavra" (só evitar) ou
 * "palavra = troca" (evitar e trocar se aparecer).
 */
export function loadCustomWordsText(): string {
  try {
    return localStorage.getItem(STORAGE_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveCustomWordsText(text: string): void {
  try {
    if (text.trim()) localStorage.setItem(STORAGE_KEY, text.slice(0, 8000));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* sem armazenamento: vale a lista própria do app */
  }
}

export function parseCustomWords(text: string): WordSwap[] {
  const out: WordSwap[] = [];
  for (const line of text.split(/\r?\n|;/)) {
    const [rawFrom, ...rest] = line.split(/=|→|->/);
    const from = (rawFrom ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (from.length < 3 || from.length > 60) continue;
    out.push({ from, to: rest.join('=').trim().slice(0, 60) });
  }
  return out;
}

/** Lista do app + do usuário; a do usuário vence quando repete a palavra. */
export function activeSwaps(): WordSwap[] {
  const custom = parseCustomWords(loadCustomWordsText());
  const mine = new Set(custom.map((s) => s.from));
  return [...custom, ...DEFAULT_SWAPS.filter((s) => !mine.has(s.from))];
}

/** Bloco para o pedido: a regra e a lista, com a troca sugerida. */
export function vocabularyRule(swaps: WordSwap[] = activeSwaps()): string {
  const froms = new Set<string>();
  const items: string[] = [];
  for (const s of swaps) {
    if (s.quiet) continue;
    // basta a forma básica (o masculino singular) para o modelo entender
    const base = s.from.replace(/(s|is)$/, '');
    const masc = s.from.replace(/a$/, 'o');
    if (froms.has(base) || froms.has(`${base}l`) || (masc !== s.from && froms.has(masc))) continue;
    if (/[aeiou]s$/.test(s.from) && froms.has(s.from.replace(/as$/, 'o'))) continue;
    froms.add(s.from);
    items.push(s.to ? `"${s.from}" (diga "${s.to}")` : `"${s.from}"`);
  }
  return `
═══════════════════════════════════════════════
VOCABULÁRIO (regra do pregador — vale para toda resposta)
═══════════════════════════════════════════════
Escreva com palavras do dia a dia de uma igreja brasileira. Palavra difícil,
acadêmica ou de enfeite não acrescenta nada: troque pela comum. Se o termo
técnico for mesmo necessário, explique em seguida com palavras simples.
Nunca use: ${items.join(', ')}.`;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchCase(found: string, to: string): string {
  if (found === found.toUpperCase() && found !== found.toLowerCase()) return to.toUpperCase();
  if (found[0] !== found[0].toLowerCase()) return to[0].toUpperCase() + to.slice(1);
  return to;
}

/**
 * Troca as palavras da lista que escaparam na resposta. Palavras inteiras
 * apenas, sem tocar em pedaços de outras palavras; mantém a maiúscula.
 */
export function simplifyWords(text: string, swaps: WordSwap[] = activeSwaps()): string {
  const usable = swaps.filter((s) => s.to);
  if (!text || !usable.length) return text;
  // as mais longas primeiro, para "solidariedade representativa" vencer
  const sorted = [...usable].sort((a, b) => b.from.length - a.from.length);
  const map = new Map(sorted.map((s) => [s.from, s.to]));
  const alt = sorted.map((s) => escapeRe(s.from).replace(/ /g, '\\s+')).join('|');
  const re = new RegExp(`(^|[^\\p{L}\\p{N}])(${alt})(?=[^\\p{L}\\p{N}]|$)`, 'giu');
  return text.replace(re, (_m, before: string, found: string) => {
    const to = map.get(found.toLowerCase().replace(/\s+/g, ' '));
    return before + (to ? matchCase(found, to) : found);
  });
}
