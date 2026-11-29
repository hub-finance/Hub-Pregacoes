/**
 * "Gerar em HTML": o documento do assistente vira uma mensagem em HTML,
 * pronta para abrir no Modo Pregação ou no Modo Aula (pedido do dono).
 *
 * Dois formatos:
 * - **tópicos**: o mesmo modelo das mensagens do Gerador (menu, "Próximo",
 *   marcar onde parou, cronômetro). O conteúdo vai no bloco JSON
 *   `script#mensagem`, que o próprio modelo desenha;
 * - **apostila A4**: uma página corrida para estudar e imprimir, com a letra
 *   oficial dos arquivos (Source Sans 3).
 *
 * Os versículos saem da Bíblia do aparelho, nunca da IA, e só os que o
 * assistente já conferiu. Por decisão do dono, o resultado vai para Estudos,
 * a não ser que ele escolha outra aba.
 */
import modeloTopicos from '../export/modelo-mensagem-topicos.html?raw';
import { escapeHtml } from '../backup';
import { newSermon, newStudy, saveDoc } from '../data/documents';
import { saveAttachment } from '../data/attachments';
import { getMeta, getVerses } from '../bible/repository';
import { formatReference, parseReference } from '../bible/reference';
import { splitTitle, type AssistantDocument } from './assistantDocument';
import type { AssistantMessage } from './assistant';
import type { Sermon, Study } from '../db/types';

export type HtmlFormat = 'topicos' | 'a4';
export type HtmlTarget = 'estudos' | 'sermoes' | 'rhema' | 'escola';

type Block =
  | ['p' | 'h' | 'fr' | 'txt', string]
  | ['b', string[]]
  | ['vs', [string, string]];

interface Topic {
  etiqueta: string;
  titulo: string;
  blocos: Block[];
}

interface Message {
  titulo: string;
  abertura: Block[];
  topicos: Topic[];
}

/** Letras hebraicas e gregas: no arquivo fica a transliteração, que vem junto. */
const ORIGINAL_SCRIPT = /[֐-׿יִ-ﭏͰ-Ͽἀ-῿]+[֐-׿Ͱ-Ͽἀ-῿\s̀-ͯ]*/g;

/** Texto limpo para o modelo: mantém **negrito**, tira itálico e colchetes. */
const clean = (text: string) =>
  text
    .replace(ORIGINAL_SCRIPT, '')
    .replace(/\(\s*\)/g, '')
    .replace(/\[([^\]]+)\]/g, '$1')
    .replace(/(^|[^*])\*([^*\s][^*]*)\*/g, '$1$2')
    .replace(/ {2,}/g, ' ')
    .trim();

const plain = (text: string) => clean(text).replace(/\*\*/g, '');

/** O texto do documento em tópicos, na ordem em que foi escrito. */
function parseMarkdown(body: string): { abertura: Block[]; topicos: Topic[]; refsOf: Map<Block, string[]> } {
  const lines = body.replace(/\r\n?/g, '\n').split('\n');
  // o nível que separa os tópicos: ## se houver; senão ###
  const topicLevel = lines.some((l) => /^##\s/.test(l.trim())) ? 2 : 3;
  const abertura: Block[] = [];
  const topicos: Topic[] = [];
  const refsOf = new Map<Block, string[]>();
  let target = abertura;
  let para: string[] = [];
  let list: string[] | null = null;
  let quote: string[] = [];

  const refs = (raw: string) => [...raw.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim());
  const push = (block: Block, raw: string) => {
    target.push(block);
    refsOf.set(block, refs(raw));
  };
  const flushPara = () => {
    if (para.length) push(['p', clean(para.join(' '))], para.join(' '));
    para = [];
  };
  const flushList = () => {
    if (list?.length) push(['b', list.map(clean)], list.join(' '));
    list = null;
  };
  const flushQuote = () => {
    if (quote.length) push(['fr', clean(quote.join(' '))], quote.join(' '));
    quote = [];
  };
  const flush = () => { flushPara(); flushList(); flushQuote(); };

  for (const raw of lines) {
    const line = raw.trim();
    let m: RegExpExecArray | null;
    if (!line) { flush(); continue; }
    if ((m = /^(#{1,6})\s+(.+?)\s*#*$/.exec(line))) {
      flush();
      const level = m[1].length;
      if (level <= topicLevel) {
        const topic: Topic = { etiqueta: '', titulo: plain(m[2]), blocos: [] };
        topicos.push(topic);
        target = topic.blocos;
      } else {
        push(['h', plain(m[2])], m[2]);
      }
    } else if (/^([-*_]\s*){3,}$/.test(line)) {
      flush();
    } else if ((m = /^(?:[-*•]|\d+[.)])\s+(.*)$/.exec(line))) {
      flushPara(); flushQuote();
      (list ??= []).push(m[1]);
    } else if ((m = /^>\s?(.*)$/.exec(line))) {
      flushPara(); flushList();
      quote.push(m[1]);
    } else {
      flushList(); flushQuote();
      para.push(line);
    }
  }
  flush();
  if (!topicos.length) {
    // texto sem títulos: um tópico só, com tudo
    topicos.push({ etiqueta: '', titulo: 'Estudo', blocos: abertura.splice(0) });
  }
  return { abertura, topicos, refsOf };
}

/**
 * O documento do assistente como mensagem: títulos, parágrafos, listas e,
 * logo depois de onde são citados pela primeira vez, os versículos com o
 * texto da Bíblia do aparelho.
 */
export async function buildMessage(
  doc: AssistantDocument,
  messages: AssistantMessage[],
  translation: string,
): Promise<Message> {
  const { title, body } = splitTitle(doc.text);
  const { abertura, topicos, refsOf } = parseMarkdown(body || doc.text);

  if (doc.includeVerses) {
    const valid = new Set([...doc.validRefs, ...messages.flatMap((m) => m.validRefs ?? [])]);
    const meta = await getMeta(translation).catch(() => null);
    const label = meta?.shortName ?? meta?.name ?? translation;
    const seen = new Set<string>();
    let count = 0;
    const withVerses = async (blocks: Block[]) => {
      const out: Block[] = [];
      for (const block of blocks) {
        out.push(block);
        for (const ref of refsOf.get(block) ?? []) {
          if (!valid.has(ref) || seen.has(ref) || count >= 40) continue;
          seen.add(ref);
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
          out.push(['vs', [text, `${formatReference(parsed)} (${label})`]]);
          count++;
        }
      }
      return out;
    };
    abertura.splice(0, abertura.length, ...(await withVerses(abertura)));
    for (const t of topicos) t.blocos = await withVerses(t.blocos);
  }
  return { titulo: title || doc.title || 'Estudo', abertura, topicos };
}

/** JSON seguro dentro de <script>: nada fecha a tag antes da hora. */
const scriptJson = (value: unknown) => JSON.stringify(value).replace(/</g, '\\u003c');

function topicsHtml(message: Message): string {
  return modeloTopicos
    .replace('__TITULO__', () => escapeHtml(message.titulo))
    .replace('__MENSAGEM__', () => scriptJson(message));
}

const rich = (text: string) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');

function blockHtml(block: Block): string {
  switch (block[0]) {
    case 'p': return `<p>${rich(block[1])}</p>`;
    case 'h': return `<h3>${rich(block[1])}</h3>`;
    case 'fr': return `<p class="destaque">${rich(block[1])}</p>`;
    case 'txt': return `<p class="refs">${rich(block[1])}</p>`;
    case 'b': return `<ul>${block[1].map((i) => `<li>${rich(i)}</li>`).join('')}</ul>`;
    case 'vs': return `<blockquote><p>${escapeHtml(block[1][0])}</p><cite>${escapeHtml(block[1][1])}</cite></blockquote>`;
  }
}

/** A apostila: página A4 corrida, com h1 e h2 (o app faz deles o menu). */
function a4Html(message: Message): string {
  const body = [
    `<h1>${escapeHtml(message.titulo)}</h1>`,
    ...message.abertura.map(blockHtml),
    ...message.topicos.flatMap((t) => [
      `<h2>${escapeHtml([t.etiqueta, t.titulo].filter(Boolean).join(' — '))}</h2>`,
      ...t.blocos.map(blockHtml),
    ]),
  ].join('\n');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(message.titulo)}</title>
<style>
@page{size:A4;margin:18mm 16mm}
*{box-sizing:border-box}
html{background:#fff}
body{margin:0;color:#1d2433;font:400 12pt/1.6 'Source Sans 3','Source Sans Pro',Calibri,'Segoe UI',Roboto,Arial,sans-serif}
.folha{max-width:210mm;margin:0 auto;padding:16mm}
h1{color:#1E2A3E;font-size:24pt;line-height:1.2;margin:0 0 14pt;padding-bottom:8pt;border-bottom:3px solid #B8892A}
h2{color:#1E2A3E;font-size:16pt;line-height:1.25;margin:22pt 0 8pt;padding-left:10pt;border-left:4px solid #B8892A;break-after:avoid}
h3{color:#8A6A2F;font-size:13pt;margin:14pt 0 6pt;break-after:avoid}
p{margin:0 0 9pt}
ul{margin:0 0 10pt;padding-left:20pt}
li{margin-bottom:4pt}
li::marker{color:#B8892A}
.destaque{background:#F6F1E4;border-radius:6pt;padding:8pt 12pt}
blockquote{margin:10pt 0 12pt;padding:9pt 13pt;background:#F4F6FA;border-left:4px solid #B8892A;border-radius:0 6pt 6pt 0;break-inside:avoid}
blockquote p{margin:0;font-style:italic}
cite{display:block;margin-top:5pt;font-style:normal;font-weight:700;font-size:10pt;color:#8A6A2F}
@media screen and (max-width:700px){.folha{padding:18px 16px}body{font-size:17px}}
@media print{.folha{padding:0;max-width:none}}
</style>
</head>
<body>
<main class="folha">
${body}
</main>
</body>
</html>
`;
}

export function messageHtml(message: Message, format: HtmlFormat): string {
  return format === 'a4' ? a4Html(message) : topicsHtml(message);
}

const fileBase = (title: string) =>
  title
    .normalize('NFC')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80) || 'Estudo';

/** O arquivo .html, para baixar ou guardar numa aba. */
export async function assistantHtmlFile(
  doc: AssistantDocument,
  messages: AssistantMessage[],
  translation: string,
  format: HtmlFormat,
): Promise<File> {
  const message = await buildMessage(doc, messages, translation);
  const html = messageHtml(message, format);
  return new File([html], `${fileBase(message.titulo)}.html`, { type: 'text/html' });
}

/**
 * Guarda o HTML como um item novo da aba escolhida, igual a um arquivo
 * importado, e devolve o endereço para abrir.
 */
export async function saveHtmlTo(target: HtmlTarget, title: string, file: File): Promise<string> {
  if (target === 'sermoes') {
    const sermon: Sermon = { ...newSermon(), title };
    const attachment = await saveAttachment(sermon.id, file);
    await saveDoc('sermon', { ...sermon, attachmentId: attachment.id, attachmentFormat: attachment.format });
    return `/sermoes/${sermon.id}`;
  }
  const shelf = target === 'rhema' ? {} : target === 'escola'
    ? { shelf: 'escola' as const, category: 'Escola de Ministros' }
    : { shelf: 'estudos' as const, category: 'Estudos' };
  const study: Study = { ...newStudy(), ...shelf, title };
  const attachment = await saveAttachment(study.id, file);
  await saveDoc('study', { ...study, attachmentId: attachment.id, attachmentFormat: attachment.format });
  return `/${target}/${study.id}`;
}
