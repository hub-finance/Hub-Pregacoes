/**
 * Conferência automática do estudo montado sem IA.
 *
 * Não é o revisor doutrinário (esse exige julgamento e só existe com IA): é
 * uma checagem mecânica do que o motor juntou — referências conferidas na
 * Bíblia do pregador, guias da base que entraram, termos que ele vetou — e o
 * roteiro para ele mesmo revisar.
 */

import { getDoctrinalPack } from '../bible/doctrinalPack';
import { t as tr } from '../i18n';

interface Vetoed {
  label: string;
  pattern: RegExp;
  /** A resposta da Escritura, como está no prompt da IA. */
  answer: string;
}

/** As doutrinas e a linguagem que o pregador vetou (as mesmas do prompt da IA). */
const VETOED: Vetoed[] = [
  {
    label: 'maldição hereditária',
    pattern: /maldi[çc](?:ão|ões)\s+(?:heredit[áa]ria|de\s+fam[íi]lia|de\s+gera[çc][ãa]o|geracion)/i,
    answer: 'Cristo nos resgatou da maldição [Gálatas 3:13]; cada um responde por si [Ezequiel 18:20].',
  },
  {
    label: 'cura interior',
    pattern: /cura\s+(?:interior|das\s+emo[çc][õo]es|da\s+alma\s+ferida|de\s+mem[óo]rias)|restaura[çc][ãa]o\s+interior/i,
    answer: 'O caminho bíblico é a renovação da mente [Romanos 12:2] e a nova criação [2 Coríntios 5:17].',
  },
  {
    label: 'regressão',
    pattern: /regress[ãa]o\s+(?:a|ao|às|aos|de|para)\s+(?:vidas|mem[óo]rias|inf[âa]ncia|passado)|terapia\s+de\s+regress/i,
    answer: 'Esquecendo o que fica para trás [Filipenses 3:13]; as coisas velhas já passaram [2 Coríntios 5:17].',
  },
  {
    label: 'pecador salvo pela graça (como identidade do crente)',
    pattern: /pecador(?:es)?\s+(?:redimido|salvos?\s+pela\s+gra[çc]a)/i,
    answer: 'O crente foi feito justiça de Deus [2 Coríntios 5:21]; é santo e justificado [1 Coríntios 6:11].',
  },
  {
    label: 'uma vez salvo, salvo para sempre',
    pattern: /uma\s+vez\s+salvo,?\s+(?:salvo\s+)?para\s+sempre|seguran[çc]a\s+eterna\s+incondicional|perseveran[çc]a\s+dos\s+santos|nunca\s+(?:pode|poder[áa])\s+perder\s+a\s+salva[çc][ãa]o/i,
    answer: 'Quem está em Cristo tem segurança plena [Romanos 8:1], mas pode retroceder da fé [Hebreus 3:12-14] [Hebreus 10:38-39]; a eleição é em Cristo [Efésios 1:4].',
  },
  {
    label: 'selo indelével do Espírito',
    pattern: /selo\s+indel[ée]vel|selados?\s+(?:de\s+modo\s+)?indelev/i,
    answer: 'O selo é marca de propriedade e penhor da herança [Efésios 1:13-14]; "não entristeçais o Espírito Santo, no qual estais selados" [Efésios 4:30].',
  },
  {
    label: 'eleição incondicional',
    pattern: /elei[çc][ãa]o\s+incondicional|predestina[çc][ãa]o\s+(?:dupla|para\s+a\s+perdi[çc][ãa]o)|predestinados?\s+(?:à|a|para\s+a)\s+perdi[çc][ãa]o|gra[çc]a\s+irresist[íi]vel/i,
    answer: 'A eleição é em Cristo [Efésios 1:4-5]; a salvação se recebe pela fé [Efésios 2:8], e Deus quer que todos se salvem [1 Timóteo 2:4].',
  },
  {
    label: 'o Espírito Santo entra e sai do crente',
    pattern: /esp[íi]rito\s+(?:santo\s+)?(?:entra\s+e\s+sai|sai\s+do\s+(?:crente|crist[ãa]o))/i,
    answer: 'Ele habita para sempre [João 14:16-17]; o crente é templo do Espírito [1 Coríntios 6:19].',
  },
];

const ROTEIRO = [
  'O texto foi lido no contexto do capítulo e do livro?',
  'O sentido das palavras no original vem do uso na passagem, e não só da raiz?',
  'A conclusão está no texto, ou foi acrescentada?',
  'A aplicação preserva o sentido do texto?',
  'Está coerente com a sua base doutrinária e com a linha da Palavra da Fé?',
];

/**
 * Monta a seção "Conferência automática" para o fim do estudo sem IA.
 * `cited` são as referências citadas; `valid`, as que existem na tradução.
 */
export async function engineCheck(content: string, cited: string[], valid: string[]): Promise<string> {
  const lines: string[] = [];

  const ok = new Set(valid);
  const missing = cited.filter((c) => !ok.has(c));
  if (cited.length) {
    lines.push(
      missing.length
        ? `- ⚠️ ${tr('{a} de {b} referências conferidas na sua Bíblia. Não encontradas: {list}.', { a: valid.length, b: cited.length, list: missing.join(', ') })}`
        : `- ✅ ${cited.length === 1 ? tr('1 referência conferida na sua Bíblia.') : tr('{n} referências conferidas na sua Bíblia.', { n: cited.length })}`,
    );
  }

  const pack = await getDoctrinalPack().catch(() => null);
  if (!pack) {
    lines.push(`- ℹ️ ${tr('Nenhuma base doutrinária importada: o estudo usou só a Bíblia e as fontes do aplicativo.')}`);
  } else {
    const used = pack.guias.filter((g) => g.passos.some((s) => content.includes(`**${s.conceito}:**`)));
    lines.push(
      used.length
        ? `- ✅ ${tr('Sua base doutrinária entrou: {list}.', { list: used.map((g) => g.titulo).join('; ') })}`
        : `- ℹ️ ${tr('Nenhum guia da sua base trata diretamente deste assunto.')}`,
    );
  }

  const found = VETOED.filter((v) => v.pattern.test(content));
  if (found.length) {
    for (const v of found) {
      lines.push(`- ⚠️ Aparece "${v.label}", que você vetou. Confira se está sendo ensinado ou refutado. ${v.answer}`);
    }
  } else {
    lines.push(`- ✅ ${tr('Nenhum dos termos que você vetou aparece.')}`);
  }

  return [
    `## ${tr('Conferência automática')}`,
    `*${tr('Checagem do aparelho, sem IA. Não substitui o revisor doutrinário, que só existe com a IA.')}*`,
    lines.join('\n'),
    `**${tr('Para você revisar:')}**\n${ROTEIRO.map((q) => `- ${tr(q)}`).join('\n')}`,
  ].join('\n\n');
}
