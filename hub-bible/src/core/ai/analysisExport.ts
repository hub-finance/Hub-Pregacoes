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
