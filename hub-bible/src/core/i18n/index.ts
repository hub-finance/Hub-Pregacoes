import { EN } from './en';

/**
 * Idioma da interface: português (padrão) ou inglês, escolhido pela bandeira.
 *
 * A chave de cada texto é o próprio texto em português: o código continua
 * legível como sempre foi, e o que ainda não tiver tradução aparece em
 * português em vez de sumir ou mostrar um código. O texto bíblico não passa
 * por aqui — a Bíblia é escolhida à parte, e o idioma não troca a tradução.
 */
export type Lang = 'pt' | 'en';

let current: Lang = 'pt';

export function setLang(lang: Lang): void {
  current = lang;
}

export function getLang(): Lang {
  return current;
}

/** Locale para datas e números. */
export function locale(): string {
  return current === 'en' ? 'en-US' : 'pt-BR';
}

/**
 * Traduz um texto da interface. `{nome}` no texto é trocado pelo valor em
 * `vars`, nos dois idiomas.
 */
export function t(pt: string, vars?: Record<string, string | number>): string {
  let out = current === 'en' ? EN[pt] ?? pt : pt;
  if (vars) {
    for (const [k, v] of Object.entries(vars)) out = out.split(`{${k}}`).join(String(v));
  }
  return out;
}

/** Nome do app no idioma atual. */
export function appName(): string {
  return current === 'en' ? 'Lighthouse of the Word' : 'Farol da Palavra';
}
