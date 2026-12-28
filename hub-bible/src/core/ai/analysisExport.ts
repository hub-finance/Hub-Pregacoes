/**
 * A análise da IA feita na Bíblia (exegese do capítulo, contexto…) levada
 * para fora (pedido do dono): baixar em PDF ou mandar para a aba Estudos em
 * HTML. Ela vira um documento do assistente, e daí segue pelos mesmos
 * caminhos já testados — `exportDocument` e o gerador de HTML.
 *
 * O texto continua sendo comentário da IA; os versículos que entram no HTML e
 * no PDF vêm da Bíblia do aparelho, só os que foram conferidos.
 */
import type { AiResponse } from './provider';
import type { AssistantDocument } from './assistantDocument';

/** Os parágrafos da análise de volta num texto só (markdown). */
export const analysisText = (result: AiResponse): string =>
  result.segments.map((s) => (s.title ? `## ${s.title}\n\n${s.text}` : s.text)).join('\n\n');

/**
 * Sem títulos de markdown, a IA costuma marcar as partes com uma linha só em
 * negrito ("**1. Contexto**", "2. **Estrutura:**"): elas viram os tópicos.
 */
function withHeadings(text: string): string {
  if (/^#{1,3}\s/m.test(text)) return text;
  return text.replace(/^[ \t]*(\d+[.)]\s*)?\*\*([^*\n]{2,90})\*\*:?[ \t]*$/gm, (_, n: string | undefined, t: string) => `## ${n ?? ''}${t.replace(/:$/, '')}`);
}

/**
 * A resposta perde os colchetes das referências; para o HTML pôr o versículo
 * logo depois de onde ele é citado, a primeira menção de cada referência
 * conferida volta a ter colchetes.
 */
function bracketRefs(text: string, refs: string[]): string {
  let out = text;
  for (const ref of [...refs].sort((a, b) => b.length - a.length)) {
    const escaped = ref.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    out = out.replace(new RegExp(`(^|[^\\[\\w])(${escaped})(?![\\w:\\-]|\\])`), '$1[$2]');
  }
  return out;
}

export function analysisToDocument(result: AiResponse, taskLabel: string, reference: string): AssistantDocument {
  const title = `${taskLabel} — ${reference}`;
  const body = bracketRefs(withHeadings(analysisText(result)), result.suggestedReferences);
  return {
    title,
    goal: 'estudo',
    text: `# ${title}\n\n${body}`,
    validRefs: result.suggestedReferences,
    includeVerses: true,
    updatedAt: Date.now(),
  };
}

/**
 * Várias análises salvas da mesma passagem num estudo só (pedido do dono): a
 * ficha do livro, depois cada análise como um tópico, na ordem de leitura —
 * contexto antes da exegese, a exegese antes das ligações e da estrutura.
 * Nada é gerado de novo: é o texto que já está salvo no aparelho.
 */
export function combinedAnalysesDocument(
  parts: { label: string; result: AiResponse }[],
  reference: string,
  title: string,
  bookCard?: { label: string; markdown: string },
): AssistantDocument {
  const refs = [...new Set(parts.flatMap((p) => p.result.suggestedReferences))];
  const sections: string[] = [];
  if (bookCard?.markdown) sections.push(`## ${bookCard.label}\n\n${bookCard.markdown}`);
  for (const { label, result } of parts) {
    // os títulos internos de cada análise descem um nível: o tópico é a análise
    const body = withHeadings(analysisText(result)).replace(/^(#{1,5})(\s)/gm, (_, h: string, s: string) => `${h.length < 3 ? '###' : h + '#'}${s}`);
    sections.push(`## ${label}\n\n${body}`);
  }
  const full = `${title} — ${reference}`;
  return {
    title: full,
    goal: 'estudo',
    text: `# ${full}\n\n${bracketRefs(sections.join('\n\n'), refs)}`,
    validRefs: refs,
    includeVerses: true,
    updatedAt: Date.now(),
  };
}
