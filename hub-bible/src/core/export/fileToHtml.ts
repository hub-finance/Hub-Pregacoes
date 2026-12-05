/**
 * Transformar em HTML um PDF ou Word já guardado no app (pedido do dono):
 * a mensagem do Gerador, a apostila do Curso, de Estudos, do Rhema ou da
 * Escola vira a mensagem em HTML por tópicos (com menu, "Próximo" e
 * cronômetro) ou a apostila A4, e passa a abrir no Modo Pregação e no Modo
 * Aula como qualquer HTML.
 *
 * O texto é o do autor, sem IA: só é reorganizado. O leitor de materiais lê
 * os títulos também pela letra (pedido do dono: os tópicos e os assuntos têm
 * de sair certinhos, como nas apostilas do Rhema) — no PDF, a letra maior é
 * tópico e a em negrito ou um tamanho abaixo é assunto; no Word, "Título 1" é
 * tópico e "Título 2" ou o parágrafo todo em negrito, assunto. Cada tópico
 * vira uma parte, com a etiqueta ("TÓPICO 2") separada do título; dentro
 * dele, os assuntos, parágrafos e listas. O original fica onde estava — o
 * HTML entra como um item novo na mesma aba.
 */
import { db } from '../db/db';
import type { Attachment } from '../db/types';
import { readMaterialFile } from '../data/materialImport';
import { fileBase, messageHtml, type Block, type HtmlFormat, type HtmlPalette, type HtmlTarget, type Message } from '../ai/assistantHtml';

/** "2. direção" (o leitor baixa as maiúsculas) volta a "2. Direção". */
const capitalize = (title: string) => title.replace(/^([\d\s.)–—-]*)(\p{Ll})/u, (_, lead: string, c: string) => lead + c.toUpperCase());

const BULLET = /^(?:[•·▪◦●○■□➢➤►\-–*]|\d{1,2}[.)]|[a-z][.)])\s+/;

/** Linha curta, sem ponto final, com cara de subtítulo. */
const looksLikeHeading = (line: string) =>
  line.length >= 3 &&
  line.length <= 80 &&
  !/[.,;!?]$/.test(line) &&
  /\p{L}/u.test(line) &&
  (line === line.toUpperCase() || /^\d+(\.\d+)*[.)]?\s+\S/.test(line));

/**
 * O texto de uma parte em blocos. O PDF quebra o parágrafo em linhas da
 * largura da página; aqui elas se juntam de novo, e o parágrafo termina onde
 * há linha em branco ou uma linha visivelmente mais curta que acaba em ponto.
 */
export function textToBlocks(text: string): Block[] {
  const lines = text.replace(/\r\n?/g, '\n').split('\n').map((l) => l.trim());
  const lengths = lines.filter((l) => l.length > 20).map((l) => l.length).sort((a, b) => a - b);
  const typical = lengths.length ? lengths[Math.floor(lengths.length * 0.8)] : 80;

  const blocks: Block[] = [];
  let para: string[] = [];
  let list: string[] = [];
  const flushPara = () => {
    if (para.length) {
      // "pala-" + "vra" na linha seguinte: a palavra volta inteira
      const joined = para.reduce((acc, l) => (/[a-zà-ú]-$/i.test(acc) ? acc.slice(0, -1) + l : acc ? `${acc} ${l}` : l), '');
      blocks.push(['p', joined.replace(/\s+/g, ' ').trim()]);
    }
    para = [];
  };
  const flushList = () => {
    if (list.length) blocks.push(['b', list]);
    list = [];
  };

  // linha curta, sem pontuação no fim: num PDF, quase sempre item de lista
  // cujo marcador ("•") não veio no texto
  const shortItem = (l: string | undefined) =>
    !!l && l.length < typical * 0.6 && !/[.,;:!?]$/.test(l) && /^\p{Lu}/u.test(l) && !looksLikeHeading(l);

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (!line) { flushPara(); flushList(); continue; }
    // assunto marcado pelo leitor (letra em negrito ou um nível abaixo do tópico)
    const subject = /^#{1,4}\s+(.+)$/.exec(line);
    if (subject) {
      flushPara();
      flushList();
      const t = subject[1].trim();
      blocks.push(['h', tidy(t)]);
      continue;
    }
    if (shortItem(line) && (shortItem(lines[i + 1]) || list.length) && (para.length === 0 || /[.!?:]$/.test(para[para.length - 1]))) {
      flushPara();
      list.push(line);
      continue;
    }
    if (BULLET.test(line) && !/^\d{1,2}[.)]\s+\p{Lu}[^.]{0,70}$/u.test(line)) {
      flushPara();
      list.push(line.replace(BULLET, ''));
      continue;
    }
    if (list.length && !para.length && /^\p{Ll}/u.test(line)) {
      // continuação do item da lista na linha de baixo
      list[list.length - 1] += ` ${line}`;
      continue;
    }
    flushList();
    if (!para.length && looksLikeHeading(line)) {
      blocks.push(['h', tidy(line)]);
      continue;
    }
    para.push(line);
    if (/[.!?:"”»)]$/.test(line) && line.length < typical * 0.8) flushPara();
  }
  flushPara();
  flushList();
  return blocks;
}

/** Nomes que seguem com maiúscula quando o título em MAIÚSCULAS é baixado. */
const PROPER = /\b(deus|jesus|cristo|senhor|esp[ií]rito santo|esp[ií]rito|b[ií]blia|israel|jerusal[eé]m|igreja|pai|filho|trindade|palavra de deus)\b/giu;
const keepProper = (t: string) =>
  t.replace(PROPER, (w) => w.replace(/(^|\s)(\p{Ll})/gu, (_, sp: string, c: string) => sp + c.toUpperCase()));

/** Título em maiúsculas vira "Primeira maiúscula"; o resto fica como o autor escreveu. */
const tidy = (t: string) => capitalize(t === t.toUpperCase() && /\p{Lu}{3}/u.test(t) ? keepProper(t.toLowerCase()) : t);

/**
 * "Tópico 2 — Direção", "LIÇÃO 3: A fé", "1. Provisão", "II – A graça": a
 * etiqueta ("TÓPICO 2", "LIÇÃO 3", "TÓPICO 1", "TÓPICO II") sai do título,
 * como nas apostilas. Sem nome depois do número, o título fica inteiro.
 */
export function splitTopicTitle(raw: string): { etiqueta: string; titulo: string } {
  const t = raw.trim().replace(/\s+/g, ' ');
  const named = /^(t[oó]pico|cap[ií]tulo|li[cç][aã]o|m[oó]dulo|parte|aula|unidade|se[cç][aã]o)\s+([\divxlc]+)\s*[—–:.-]?\s*(.*)$/i.exec(t);
  if (named && named[3]) return { etiqueta: `${named[1]} ${named[2]}`.toUpperCase(), titulo: tidy(named[3]) };
  const numbered = /^(\d{1,2}|[IVXLC]{1,5})\s*[.)º°–—-]\s*(\S.*)$/.exec(t);
  if (numbered) return { etiqueta: `TÓPICO ${numbered[1]}`, titulo: tidy(numbered[2]) };
  return { etiqueta: '', titulo: tidy(t) };
}

/** O arquivo guardado no app como mensagem: título e tópicos. */
export async function attachmentToMessage(attachment: Attachment, title?: string): Promise<Message> {
  const file = new File([attachment.blob], attachment.name, { type: attachment.mime });
  const read = await readMaterialFile(file, undefined, true);
  const topicos = read.parts
    .map((p) => {
      const { etiqueta, titulo } = splitTopicTitle(p.title);
      return { etiqueta, titulo: titulo || 'Parte', blocos: textToBlocks(p.text) };
    })
    .filter((t) => t.blocos.length);
  if (!topicos.length) throw new Error('Não foi possível ler o texto deste arquivo. Se for um PDF escaneado (foto da página), ele não tem texto para transformar.');
  // a primeira parte sem etiqueta, antes de tópicos numerados, é o nome do
  // documento com a introdução: vira a abertura da mensagem, e o nome, o
  // título (quando a aba não deu um)
  const first = topicos[0];
  const lead =
    topicos.length > 1 && !first.etiqueta && topicos.slice(1).every((t) => t.etiqueta) ? first : null;
  const leadTitle = lead && !/^introdu[cç][aã]o$/i.test(lead.titulo) ? lead.titulo : '';
  const titulo = (title || leadTitle || read.title).trim() || 'Mensagem';
  // a primeira parte com o mesmo nome da mensagem também é a abertura
  const key = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\W+/g, '');
  const abertura = lead || (topicos.length > 1 && key(first.titulo) === key(titulo)) ? topicos.shift()!.blocos : [];
  return { titulo, abertura, topicos };
}

/** De que aba é o documento dono do arquivo: o HTML vai para a mesma. */
export async function targetOf(attachment: Attachment): Promise<{ target: HtmlTarget; title: string }> {
  const sermon = await db.sermons.get(attachment.docId);
  if (sermon) return { target: 'sermoes', title: sermon.title };
  const course = await db.devotionals.get(attachment.docId);
  if (course) return { target: 'cursos', title: course.title };
  const study = await db.studies.get(attachment.docId);
  if (study) {
    const target: HtmlTarget = study.shelf === 'estudos' ? 'estudos' : study.shelf === 'escola' ? 'escola' : 'rhema';
    return { target, title: study.title };
  }
  return { target: 'estudos', title: '' };
}

export async function attachmentToHtmlFile(attachment: Attachment, format: HtmlFormat, title?: string, palette: HtmlPalette = 'azul'): Promise<File> {
  const message = await attachmentToMessage(attachment, title);
  return new File([messageHtml(message, format, palette)], `${fileBase(message.titulo)}.html`, { type: 'text/html' });
}
