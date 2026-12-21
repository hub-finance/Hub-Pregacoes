import canonJson from './canon.json';
import { EN_BOOKS } from './canon-en';
import { getLang } from '../i18n';

export interface CanonBook {
  osis: string;
  order: number;
  name: string;
  abbrev: string;
  testament: 'AT' | 'NT';
  aliases: string[];
}

/** Lista canônica dos 66 livros — fonte única de nomes, ordem e apelidos. */
export const CANON = canonJson as CanonBook[];

export const CANON_BY_OSIS = new Map(CANON.map((b) => [b.osis, b]));

/** Remove acentos e coloca em minúsculas (para busca tolerante). */
export const normalize = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .trim();

const ALIAS_INDEX = (() => {
  const map = new Map<string, CanonBook>();
  for (const b of CANON) {
    // o código OSIS entra por último para nunca sobrescrever um apelido em português
    for (const alias of [normalize(b.name), normalize(b.abbrev), ...b.aliases, b.osis.toLowerCase()]) {
      if (!map.has(alias)) map.set(alias, b);
    }
  }
  return map;
})();

/** Índice sensível a acento (resolve "jó" x "jo"). */
const EXACT_INDEX = (() => {
  const map = new Map<string, CanonBook>();
  for (const b of CANON) {
    map.set(b.name.toLowerCase(), b);
    map.set(b.abbrev.toLowerCase(), b);
  }
  return map;
})();

/**
 * Nomes em inglês. Com o app em inglês valem todos, antes dos em português;
 * com o app em português, só os nomes e apelidos de 3 letras ou mais ("John",
 * "Rom"), porque os curtos ("na", "da", "is") são palavras comuns da língua.
 */
const EN_INDEX = (() => {
  const all = new Map<string, CanonBook>();
  const long = new Map<string, CanonBook>();
  for (const [osis, [name, abbrev, ...aliases]] of Object.entries(EN_BOOKS)) {
    const b = CANON_BY_OSIS.get(osis);
    if (!b) continue;
    for (const alias of [normalize(name), normalize(abbrev), ...aliases]) {
      for (const key of [alias, alias.replace(/\s+/g, '')]) {
        if (!all.has(key)) all.set(key, b);
        if (key.length >= 3 && !long.has(key)) long.set(key, b);
      }
    }
  }
  return { all, long };
})();

/**
 * Resolve o nome de um livro. Aceita nome completo, abreviação, com/sem acento,
 * com/sem espaço no ordinal ("1co", "1 Coríntios", "primeira aos corintios").
 */
export function findBook(input: string): CanonBook | undefined {
  const raw = input.trim().toLowerCase();
  if (!raw) return undefined;
  const en = getLang() === 'en';
  if (en) {
    const k = normalize(raw).replace(/\.$/, '');
    const hit = EN_INDEX.all.get(k) ?? EN_INDEX.all.get(k.replace(/\s+/g, ''));
    if (hit) return hit;
  }
  const exact = EXACT_INDEX.get(raw);
  if (exact) return exact;

  const key = normalize(raw).replace(/\.$/, '');
  const direct = ALIAS_INDEX.get(key) ?? ALIAS_INDEX.get(key.replace(/\s+/g, ''));
  if (direct) return direct;
  const english = EN_INDEX.long.get(key) ?? EN_INDEX.long.get(key.replace(/\s+/g, ''));
  if (english) return english;

  // ordinal escrito por extenso ou em romano
  const ordinals: Record<string, string> = {
    primeiro: '1', primeira: '1', i: '1', first: '1', '1st': '1',
    segundo: '2', segunda: '2', ii: '2', second: '2', '2nd': '2',
    terceiro: '3', terceira: '3', iii: '3', third: '3', '3rd': '3',
  };
  const parts = key.split(/\s+/);
  if (parts.length > 1 && ordinals[parts[0]]) {
    const rebuilt = ordinals[parts[0]] + parts.slice(1).join(' ').replace(/^(aos?|as?|de|do|da|of|the)\s+/, '');
    const hit =
      ALIAS_INDEX.get(rebuilt) ?? ALIAS_INDEX.get(rebuilt.replace(/\s+/g, '')) ??
      EN_INDEX.long.get(rebuilt) ?? EN_INDEX.long.get(rebuilt.replace(/\s+/g, ''));
    if (hit) return hit;
  }

  // prefixo único (ex.: "coloss"), no idioma do app
  if (key.length >= 3) {
    const nameOf = (b: CanonBook) => normalize(en ? EN_BOOKS[b.osis]?.[0] ?? b.name : b.name).replace(/\s+/g, '');
    const matches = CANON.filter((b) => nameOf(b).startsWith(key.replace(/\s+/g, '')));
    if (matches.length === 1) return matches[0];
  }

  /* Nome estendido: "Lamentações de Jeremias", "Apocalipse de João" — comuns em
     arquivos de Bíblia. O nome canônico é o começo do que veio, e o que sobra
     tem de ser palavra: assim "Jó" não engole "Jo 3", cujo resto é número.
     Ganha o nome mais longo, para "Cântico dos Cânticos" não perder para
     um começo mais curto. */
  const spaced = key.replace(/\s+/g, ' ');
  let best: { book: CanonBook; length: number } | undefined;
  for (const b of CANON) {
    // apelidos curtos ("jo", "ex") fora: engoliriam qualquer frase que comece assim
    for (const label of [normalize(b.name), ...b.aliases].filter((l) => l.length >= 4)) {
      if (!spaced.startsWith(`${label} `)) continue;
      if (!/[a-z]/.test(spaced.slice(label.length + 1))) continue;
      if (!best || label.length > best.length) best = { book: b, length: label.length };
    }
  }
  if (best) return best.book;

  return undefined;
}

/** Nome do livro no idioma do app (a bandeira). */
export const bookName = (osis: string): string =>
  (getLang() === 'en' ? EN_BOOKS[osis]?.[0] : undefined) ?? CANON_BY_OSIS.get(osis)?.name ?? osis;
export const bookAbbrev = (osis: string): string =>
  (getLang() === 'en' ? EN_BOOKS[osis]?.[1] : undefined) ?? CANON_BY_OSIS.get(osis)?.abbrev ?? osis;

export const OLD_TESTAMENT = CANON.filter((b) => b.testament === 'AT');
export const NEW_TESTAMENT = CANON.filter((b) => b.testament === 'NT');
