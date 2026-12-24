/**
 * Referência solta no fim da frase ("…com a verdade Gálatas 6:4.") vai para
 * dentro de parênteses: "…com a verdade (Gálatas 6:4)." Listas de textos
 * ("Textos: [a], [b]") ficam como estão.
 */
export function parenthesizeRefs(text: string): string {
  return text.replace(/([\p{L}\d"”’'*?!.])([ \t]+)((?:\[[^\]]+\][,;]?[ \t]*)+)/gu, (all, before: string, space: string, chain: string) => {
    const refs = [...chain.matchAll(/\[([^\]]+)\]/g)].map((m) => `[${m[1]}]`);
    if (!refs.length) return all;
    const trailing = /[ \t]+$/.exec(chain)?.[0] ?? '';
    return `${before}${space}(${refs.join('; ')})${trailing}`;
  });
}
