/**
 * O trabalho que nasce de uma conversa do assistente bíblico: um estudo
 * sistemático, uma mensagem ou um resumo.
 *
 * A IA redige o texto inteiro, corrido, e o pregador edita num campo só. O
 * documento sai daqui em PDF ou Word pelo mesmo gerador do Gerar e Exportar,
 * ou segue para o Gerador (mensagem), para o Rhema (estudo) ou para o próprio
 * Gerar e Exportar, onde ganha capa, tema e sumário.
 */

import { db, now, uid } from '../db/db';
import type { Revision } from './assistant';
import { escapeHtml } from '../backup';
import type { ExportCategory, ExportFormat, ExportLayout, SermonBlock, StudySection } from '../db/types';
import { newBlock } from '../data/sermonContent';
import { newStudy, saveDoc } from '../data/documents';
import { createExportDoc, getPreferredLayout, normalizeLayout } from '../data/exportDocs';
import { BASE_LAYOUT } from '../export/templates';
import { buildRenderDoc } from '../export/model';
import { renderBlob } from '../export/generate';
import { getMeta, getVerses } from '../bible/repository';
import { formatReference, parseReference } from '../bible/reference';
import type { AssistantMessage } from './assistant';
import { locale, t } from '../i18n';

/* ───────────────────────────── objetivos ───────────────────────────── */

/**
 * O id `mensagem` ficou por causa das conversas já salvas, mas o objetivo
 * agora é a **Folha de apoio** (pedido do pregador): o conteúdo de sempre,
 * sem a estrutura de pregação — sem introdução de púlpito, sem apelo.
 */
export type AssistantGoal = 'livre' | 'estudo' | 'mensagem' | 'pregacao' | 'resumo';

export const GOAL_LABEL: Record<AssistantGoal, string> = {
  livre: 'Pergunta livre',
  estudo: 'Estudo sistemático',
  mensagem: 'Folha de apoio',
  pregacao: 'Pregação',
  resumo: 'Resumo',
};

/** "Título do estudo", "Título da mensagem". */
export const GOAL_TITLE_LABEL: Record<AssistantGoal, string> = {
  livre: 'Título do estudo',
  estudo: 'Título do estudo',
  mensagem: 'Título da folha de apoio',
  pregacao: 'Título da pregação',
  resumo: 'Título do resumo',
};

/**
 * Como escrever o estudo e a folha (pedido do pregador): os estudos saíam
 * todos com a mesma cara — o molde preenchido na mesma ordem, a pergunta sem
 * resposta, todos os pontos com definição, grego, versículo e aplicação. A
 * pergunta decide a forma; o texto soa como um pastor ensinando pessoas.
 */
export const TEACHING_STYLE = [
  'ANTES DE ESCREVER:',
  '1. Veja o que o pregador quer: responder uma pergunta prática, explicar uma passagem, uma palavra ou uma doutrina. A pergunta decide a estrutura: as partes sugeridas são ingredientes, não uma ordem obrigatória, e dois estudos seguidos não precisam ter a mesma cara.',
  '2. Leia o capítulo inteiro do texto-base: quem fala, com quem fala e que problema está tratando.',
  '3. Resuma a mensagem numa única frase; tudo no texto serve a essa frase.',
  '4. Confira se cada versículo, no contexto dele, sustenta o que você afirma. O que não sustenta fica de fora.',
  'COMO ESCREVER (um pastor ensinando pessoas, não uma ficha de consulta):',
  '- Se o pedido é uma pergunta ("como saber se…", "o que fazer quando…"), responda já no começo, em duas ou três frases claras, e depois desenvolva. A pergunta tem de sair respondida.',
  '- Abra com uma cena, uma pergunta ou o conflito do próprio texto, nunca com uma definição.',
  '- A ideia cresce: cada ponto nasce do anterior e traz algo novo. Títulos dos pontos que digam algo.',
  '- Fale com "você" e "nós"; "o crente" só de vez em quando.',
  '- Varie o tamanho das frases, a abertura dos parágrafos e a forma dos pontos (sinais com o versículo de cada um, passos, perguntas de autoexame, comparação…). Parágrafos curtos. Lista só quando houver passos ou itens de verdade.',
  '- Uma ou duas ilustrações do cotidiano, no máximo. Nunca invente testemunhos, histórias nem fatos.',
  '- No máximo duas palavras do hebraico ou do grego, e só se mudarem o entendimento do texto.',
  "- Régua de leitura: um membro novo entende tudo, e um pastor aprende algo novo.",
  '- Cada ponto diz, em uma frase, por que importa: o que muda na vida de quem crê.',
  '- Responda à dúvida ou objeção que o ouvinte teria (por exemplo: "e se eu me examinar e achar falhas?") e mostre um equívoco comum de leitura do texto e por que não se sustenta — uma vez cada.',
  '- Referências no fim da frase, entre parênteses e com os colchetes por dentro: ([Romanos 5:1]). Várias juntas: ([Romanos 8:9]; [Gálatas 2:20]).',
  '- A obra consumada de Cristo atravessa o ensino; a seção sobre o que Cristo já fez mostra como isso muda a nossa resposta, sem virar um bloco solto.',
  '- Título curto, tirado da pergunta ou do tema ("Como saber se estou na fé"). Nunca o versículo inteiro como título.',
  'LINHA DA PALAVRA DA FÉ, no próprio ensino (nunca escreva "na perspectiva da Palavra da Fé"): obra consumada de Cristo, nova criação, justiça recebida, autoridade da Palavra e vida no Espírito; leve a crer no coração, declarar com a boca e agir conforme a Palavra. Mantenha o peso dos alertas bíblicos; não negue a dor, não culpe quem sofre e não trate a fé como fórmula para obrigar Deus a agir.',
  'EVITE: a construção "não é X, mas Y" mais de uma vez; repetir a mesma ideia com outras palavras; dar a todos os pontos a mesma sequência (definição, grego, versículo, aplicação); frases de efeito, clichês e linguagem de autoajuda.',
  'REVISÃO: releia como se fosse falar em voz alta; corte repetições e reescreva o que soar automático.',
].join('\n');

/** O que o objetivo pede da IA, conforme o Prompt Mestre (seção 16). */
export const GOAL_HINT: Record<AssistantGoal, string> = {
  livre: '',
  estudo:
    'OBJETIVO DO TRABALHO: estudo, que será exportado e usado para ensinar. NÃO ENGESSE: não existe molde. ' +
    'O que é obrigatório é responder bem ao pedido, com título curto e as partes ligadas num argumento só. ' +
    'Partes que costumam servir — use só as que o pedido pedir, na ordem que fizer sentido, com os títulos "## " que o assunto sugerir: ' +
    'texto-base; abertura; pontos (quantos o texto pedir); o que Cristo já fez e como isso muda a nossa resposta; ' +
    'perguntas que não se respondam só com "sim" ou "não"; declaração de fé e oração curtas. ' +
    'Sem seção de aplicação (pedido do pregador): a aplicação é dele. ' +
    'Uma pergunta simples pode virar poucos parágrafos; um estudo de passagem pode seguir o próprio texto, versículo a versículo.\n' + TEACHING_STYLE,
  mensagem:
    'OBJETIVO DO TRABALHO: folha de apoio — material para acompanhar a aula ou o estudo, entregue aos participantes. ' +
    'NÃO use estrutura de pregação: nada de introdução de sermão, apelo, chamada à frente, oração final nem frases de oratória. ' +
    'NÃO ENGESSE: não existe molde. O que é obrigatório é responder bem ao pedido, com título curto. ' +
    'Partes que costumam servir numa folha — use só as que o pedido pedir, na ordem que fizer sentido, com os títulos "## " que o assunto sugerir: ' +
    'texto-base; ideia central em uma frase; pontos (quantos o texto pedir); o que Cristo já fez e como isso muda a nossa resposta; ' +
    'perguntas para refletir que não se respondam só com "sim" ou "não"; declaração de fé curta. ' +
    'Sem seção de aplicação (pedido do pregador). ' +
    'Se quiser espaço para os participantes escreverem, termine com "## Para anotar", só o título — o aplicativo põe as linhas.\n' + TEACHING_STYLE,
  pregacao:
    'OBJETIVO DO TRABALHO: pregação (regra-mestra do pregador). A homilética organiza a interpretação correta para a ministração; ' +
    'o pregador continua autor da mensagem. Elementos da mensagem — todos têm lugar, mas sem molde rígido nem frases de efeito: ' +
    '## Tema (o assunto central); texto-base (a passagem principal, delimitada); título (a identidade da mensagem); ' +
    'introdução (apresenta o assunto); contextualização (situa o ouvinte no texto: autor, destinatários, momento, o que vem antes e depois); ' +
    'proposição (a verdade central, numa frase); desenvolvimento (os pontos que o próprio texto dá, cada um explicado a partir dele, ligados por transições); ' +
    'fundamentação (outros textos que confirmam, sem versículo solto); ilustrações (no máximo duas, do cotidiano, nunca inventadas como testemunho); ' +
    'aplicação (aqui ela entra: nasce da interpretação, concreta, sem fórmula); conclusão (reafirma a proposição); apelo (resposta prática e espiritual). ' +
    'Critérios: fidelidade ao texto, coerência doutrinária, progressão lógica, clareza, revelação de Cristo e da Nova Aliança, aplicação prática e convicção espiritual. ' +
    'Interprete antes de aplicar: a aplicação respeita o sentido original do texto.\n' + TEACHING_STYLE,
  resumo:
    'OBJETIVO DO TRABALHO: resumo. Condense o essencial em poucos pontos bem escolhidos, com títulos "## " curtos e as referências que sustentam cada ponto. ' +
    'Qualidade, não quantidade.',
};

/* ───────────────────────────── documento ───────────────────────────── */

/**
 * Um texto só, corrido, em Markdown simples: o pregador pediu que as partes
 * não fiquem soltas — introdução, pontos e conclusão formam um argumento.
 */
export interface AssistantDocument {
  title: string;
  goal: AssistantGoal;
  text: string;
  /** Versão anterior, para desfazer a última mudança da IA. */
  previousText?: string;
  /** Referências do texto conferidas na tradução em uso. */
  validRefs: string[];
  /** Acrescenta ao fim os versículos citados, com o texto da tradução em uso. */
  includeVerses: boolean;
  /** Feito sem IA: as respostas juntas, para o pregador costurar. */
  manual?: boolean;
  /** Parecer do revisor doutrinário sobre o texto que a IA redigiu ou ajustou. */
  revision?: Revision;
  /** Quantas respostas da conversa já estão no texto: as que vierem depois entram no fim. */
  answers?: number;
  updatedAt: number;
}

/** De uma pergunta livre, o que se leva para fora é um estudo. */
export const documentGoal = (goal: AssistantGoal): AssistantGoal => (goal === 'livre' ? 'estudo' : goal);

/** Tira a linha "# Título" do começo do texto da IA e devolve as duas partes. */
export function splitTitle(text: string): { title: string; body: string } {
  const m = /^\s*#\s+(.+?)\s*#*\s*\n/.exec(text);
  if (!m) return { title: '', body: text.trim() };
  return { title: m[1].replace(/\*\*/g, '').trim(), body: text.slice(m[0].length).trim() };
}

/** Aviso que abre cada estudo montado sem IA — no documento, fica uma vez só. */
const ENGINE_NOTE = /^\*Montado com os dados do seu aparelho[^\n]*\*\s*$/m;

/** Sem IA: as respostas da conversa, na ordem, num texto só. */
const answerPart = (m: AssistantMessage, asSection: boolean): string => {
  const { title: t, body } = splitTitle(m.content);
  const clean = body.replace(ENGINE_NOTE, '').trim();
  return asSection && t ? `## ${t}\n\n${clean}` : clean;
};

export function documentFromAnswers(title: string, goal: AssistantGoal, messages: AssistantMessage[]): AssistantDocument {
  const answers = messages.filter((m) => m.role === 'assistant');
  const first = splitTitle(answers[0]?.content ?? '');
  // a primeira resposta dá o título; as seguintes viram partes do mesmo texto
  const parts = answers.map((m, i) => answerPart(m, i > 0));
  return {
    answers: answers.length,
    title: first.title || title || GOAL_LABEL[documentGoal(goal)],
    goal: documentGoal(goal),
    text: parts.join('\n\n'),
    validRefs: [...new Set(answers.flatMap((m) => m.validRefs ?? []))],
    // o estudo sem IA já traz os versículos no corpo; o da IA só cita a referência
    includeVerses: answers.some((m) => m.engine !== 'aparelho'),
    manual: true,
    updatedAt: now(),
  };
}

/** Um trecho do começo da resposta, para saber se ela já está no texto. */
function opening(m: AssistantMessage): string {
  const line = answerPart(m, false).split('\n').map((l) => l.trim()).find((l) => l.length >= 20) ?? '';
  return line.slice(0, 60);
}

/**
 * O documento é montado na primeira vez que se abre; o que a conversa ganhou
 * depois (outro estudo, outra pergunta) entra no fim, como parte nova, sem
 * mexer no que o pregador já editou. Devolve null quando não há nada novo.
 */
export function withNewAnswers(doc: AssistantDocument, messages: AssistantMessage[]): AssistantDocument | null {
  const answers = messages.filter((m) => m.role === 'assistant');
  let fresh: AssistantMessage[];
  if (doc.answers !== undefined) {
    fresh = answers.slice(doc.answers);
  } else if (doc.manual) {
    // documentos de antes desta contagem: a resposta entra se o começo dela não está no texto
    fresh = answers.filter((m) => { const o = opening(m); return o !== '' && !doc.text.includes(o); });
  } else {
    // texto redigido pela IA: só o que chegou depois da última mudança
    fresh = answers.filter((m) => m.at > doc.updatedAt);
  }
  if (fresh.length === 0) {
    return doc.answers === answers.length ? null : { ...doc, answers: answers.length };
  }
  const added = fresh.map((m) => answerPart(m, true)).join('\n\n');
  return {
    ...doc,
    text: doc.text.trim() ? `${doc.text.trim()}\n\n${added}` : added,
    previousText: doc.text,
    validRefs: [...new Set([...doc.validRefs, ...fresh.flatMap((m) => m.validRefs ?? [])])],
    includeVerses: doc.includeVerses || fresh.some((m) => m.engine !== 'aparelho'),
    revision: undefined,
    answers: answers.length,
    updatedAt: now(),
  };
}

/* ─────────────────────── markdown → blocos do app ─────────────────────── */

/** Negrito e itálico viram marcação; referências perdem os colchetes. */
/**
 * As fontes dos arquivos não têm letras hebraicas nem gregas (sairiam como
 * quadradinhos): no arquivo fica a transliteração, que vem sempre junto.
 */
const ORIGINAL_SCRIPT = /[\u0590-\u05FF\uFB1D-\uFB4F\u0370-\u03FF\u1F00-\u1FFF]+[\u0590-\u05FF\u0370-\u03FF\u1F00-\u1FFF\s\u0300-\u036F]*/g;
const withoutOriginalScript = (text: string) =>
  text.replace(ORIGINAL_SCRIPT, '').replace(/\*\*\s*\*\*\s*/g, '').replace(/\(\s*\)/g, '').replace(/ {2,}/g, ' ');

function inlineHtml(text: string): string {
  return escapeHtml(withoutOriginalScript(text).replace(/\[([^\]]+)\]/g, '$1'))
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1<em>$2</em>');
}

function markdownToBlocks(text: string, subheadings: string[]): SermonBlock[] {
  const blocks: SermonBlock[] = [];
  let para: string[] = [];
  let list: { ordered: boolean; items: string[] } | null = null;
  let quote: string[] = [];
  const flushPara = () => {
    if (para.length) blocks.push(newBlock('text', `<p>${inlineHtml(para.join(' '))}</p>`));
    para = [];
  };
  const flushList = () => {
    if (list) {
      const tag = list.ordered ? 'ol' : 'ul';
      blocks.push(newBlock('list', `<${tag}>${list.items.map((i) => `<li>${inlineHtml(i)}</li>`).join('')}</${tag}>`));
    }
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) blocks.push(newBlock('highlight', `<p>${inlineHtml(quote.join(' '))}</p>`));
    quote = [];
  };
  const flushAll = () => { flushPara(); flushList(); flushQuote(); };

  for (const raw of text.replace(/\r\n?/g, '\n').split('\n')) {
    const line = raw.trim();
    let m: RegExpExecArray | null;
    if (!line) { flushAll(); continue; }
    if ((m = /^(#{1,4})\s+(.+?)\s*#*$/.exec(line))) {
      flushAll();
      const block = newBlock('section', escapeHtml(m[2].replace(/\*\*/g, '')));
      if (m[1].length >= 3) subheadings.push(block.id);
      blocks.push(block);
    } else if (/^([-*_]\s*){3,}$/.test(line)) {
      flushAll();
    } else if ((m = /^(?:[-*•]|(\d+)[.)])\s+(.*)$/.exec(line))) {
      flushPara(); flushQuote();
      const ordered = !!m[1];
      if (!list || list.ordered !== ordered) { flushList(); list = { ordered, items: [] }; }
      list.items.push(m[2]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      quote.push(m[1]);
    } else {
      flushList(); flushQuote();
      para.push(line);
    }
  }
  flushAll();
  return blocks;
}

/** Referências citadas no texto, na ordem em que aparecem. */
function citedReferences(text: string, valid: Set<string>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of text.matchAll(/\[([^\]]+)\]/g)) {
    const ref = m[1].trim();
    if (!valid.has(ref) || seen.has(ref)) continue;
    seen.add(ref);
    out.push(ref);
  }
  return out;
}

export interface DocumentContent {
  blocks: SermonBlock[];
  subheadings: string[];
  /** O texto tinha "Para anotar": o arquivo leva as linhas para escrever. */
  notes?: boolean;
}

/** A seção de anotar: o arquivo desenha as linhas no lugar do que a IA escreveu ali. */
const NOTES_HEADING = /^#{1,4}\s+(?:para anotar|anota[çc][õo]es|for your notes|notes)\s*#*\s*$/i;

function withoutNotesSection(text: string): { text: string; notes: boolean } {
  const lines = text.split('\n');
  const out: string[] = [];
  let skipping = false;
  let notes = false;
  for (const line of lines) {
    if (NOTES_HEADING.test(line.trim())) { skipping = true; notes = true; continue; }
    if (skipping && /^#{1,4}\s+/.test(line.trim())) skipping = false;
    if (!skipping) out.push(line);
  }
  return { text: out.join('\n'), notes };
}

export { parenthesizeRefs } from './refStyle';
import { parenthesizeRefs } from './refStyle';

/** O documento nos blocos do app — os mesmos do Gerador e do Gerar e Exportar. */
export async function documentContent(
  doc: AssistantDocument,
  messages: AssistantMessage[],
  translation: string,
): Promise<DocumentContent> {
  const subheadings: string[] = [];
  // o arquivo é do pregador: sem faixa "Preparado com…" no alto (pedido dele).
  // Dentro do app, cada resposta continua com o selo "Comentário da IA".
  const blocks: SermonBlock[] = [];
  const { text: body, notes } = withoutNotesSection(splitTitle(doc.text).body || doc.text);
  blocks.push(...markdownToBlocks(parenthesizeRefs(body), subheadings));

  if (doc.includeVerses) {
    const valid = new Set([...doc.validRefs, ...messages.flatMap((m) => m.validRefs ?? [])]);
    const refs = citedReferences(doc.text, valid).slice(0, 40);
    const quotes: SermonBlock[] = [];
    const meta = await getMeta(translation).catch(() => null);
    const label = meta?.shortName ?? meta?.name ?? translation;
    for (const ref of refs) {
      const parsed = parseReference(ref);
      if (!parsed) continue;
      const rows = await getVerses({
        translation,
        book: parsed.book,
        chapter: parsed.chapter,
        verse: parsed.verse ?? 1,
        verseEnd: parsed.verse ? parsed.verseEnd : undefined,
      }).catch(() => []);
      if (!rows.length) continue;
      const text = rows.length === 1 ? rows[0].text : rows.map((r) => `${r.verse} ${r.text}`).join(' ');
      const block = newBlock('scripture', `<p>${escapeHtml(text)}</p>`);
      block.reference = `${formatReference(parsed)} (${label})`;
      quotes.push(block);
    }
    if (quotes.length) blocks.push(newBlock('section', 'Textos bíblicos citados'), ...quotes);
  }
  return { blocks, subheadings, notes };
}

/* ─────────────────────────────── saídas ─────────────────────────────── */

const fileBase = (title: string) =>
  title
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .slice(0, 80)
    .trim() || 'Documento';

export async function exportDocument(
  doc: AssistantDocument,
  messages: AssistantMessage[],
  translation: string,
  format: ExportFormat,
  author: string,
): Promise<{ blob: Blob; filename: string }> {
  const { blocks, subheadings, notes } = await documentContent(doc, messages, translation);
  const preferred = await getPreferredLayout().catch(() => null);
  const layout: ExportLayout = normalizeLayout({
    ...BASE_LAYOUT,
    ...(preferred ?? {}),
    cover: false,
    toc: false,
    // a folha de apoio sai com linhas para escrever
    notesSpace: notes || doc.goal === 'mensagem' || !!preferred?.notesSpace,
    subtitle: GOAL_LABEL[doc.goal],
    author: preferred?.author || author,
    dateLabel: new Date().toLocaleDateString(locale()),
  });
  const render = buildRenderDoc({
    title: doc.title,
    content: blocks,
    structure: { pageBreaks: [], subheadings, instructorOnly: [] },
    layout,
  });
  try {
    const blob = await renderBlob(render, format);
    return { blob, filename: `${fileBase(doc.title)}.${format}` };
  } catch (err) {
    const message = (err as Error)?.message ?? String(err);
    if (/fetch|network|Fonte/i.test(message)) {
      throw new Error(t('Não foi possível carregar as fontes do PDF. Abra o app com internet uma vez para que ele as guarde.'));
    }
    throw new Error(t('Não foi possível gerar o arquivo: {erro}', { erro: message }));
  }
}

const plainText = (text: string) =>
  text
    .replace(/^#{1,4}\s+/gm, '')
    .replace(/\*\*([^*]+)\*\*/g, '$1')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1$2')
    .replace(/\[([^\]]+)\]/g, '$1')
    .trim();

/** Vira um estudo no Rhema: uma seção livre por parte "## ". Devolve o id. */
export async function sendToStudy(doc: AssistantDocument): Promise<string> {
  const sections: StudySection[] = [];
  let title = 'Introdução';
  let lines: string[] = [];
  const push = () => {
    const text = plainText(lines.join('\n'));
    if (text) sections.push({ id: uid('sec_'), kind: 'livre', title, text });
    lines = [];
  };
  for (const line of (splitTitle(doc.text).body || doc.text).split('\n')) {
    const m = /^\s{0,3}#{1,2}\s+(.+?)\s*#*\s*$/.exec(line);
    if (m) { push(); title = m[1].replace(/\*\*/g, ''); } else lines.push(line);
  }
  push();
  const study = { ...newStudy(), title: doc.title, sections, tags: ['assistente'] };
  await saveDoc('study', study);
  return study.id;
}

/** Abre no Gerar e Exportar, para escolher capa, tema e sumário. Devolve o id. */
export async function sendToExport(doc: AssistantDocument, messages: AssistantMessage[], translation: string): Promise<string> {
  const { blocks, subheadings } = await documentContent(doc, messages, translation);
  // a folha de apoio vai para o modelo com espaço para anotar
  const [category, model]: [ExportCategory, string] = doc.goal === 'mensagem'
    ? ['estudo', 'pequenos-grupos']
    : ['estudo', 'tematico'];
  const created = await createExportDoc({ category, model, sourceKind: 'blank', title: doc.title });
  const structure = { pageBreaks: [], subheadings, instructorOnly: [] };
  await db.exportDocs.update(created.id, {
    content: blocks,
    original: blocks.map((b) => ({ ...b })),
    structure,
    originalStructure: { ...structure, subheadings: [...subheadings] },
    updatedAt: now(),
  });
  return created.id;
}
