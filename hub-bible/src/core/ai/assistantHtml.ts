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
import modeloAula from '../export/modelo-aula-folha.html?raw';
import { escapeHtml } from '../backup';
import { newDevotional, newSermon, newStudy, saveDoc } from '../data/documents';
import { saveAttachment } from '../data/attachments';
import { getMeta, getVerses } from '../bible/repository';
import { formatReference, parseReference } from '../bible/reference';
import { GOAL_LABEL, splitTitle, type AssistantDocument } from './assistantDocument';
import type { AssistantMessage } from './assistant';
import type { Devotional, Sermon, Study } from '../db/types';

/**
 * topicos: um tópico por tela, como no Gerador; aula: a folha de apostila
 * corrida com os mesmos controles (o desenho da "Aula Pastoral" do dono);
 * a4: a página simples, para estudar e imprimir;
 * painel: o estudo com a cara do app no tema Marinho e ouro — capa
 * azul-marinho, tópicos em cartões brancos com a barra dourada (pedido do
 * dono, com as fotos do Início e do assistente como modelo). Tem cores
 * próprias: a escolha de cores não muda este formato.
 * analise: a mesma cara da tela de análise da Bíblia — letra sem serifa,
 * painel azul-claro com o filete azul à esquerda e títulos em azul (pedido
 * do dono, com a foto da análise como modelo). Também tem cores próprias.
 */
export type HtmlFormat = 'topicos' | 'aula' | 'a4' | 'painel' | 'analise';
/** Azul-marinho e dourado (o padrão) ou vermelho e preto. */
export type HtmlPalette = 'azul' | 'vermelho' | 'vinho' | 'escuro';

const COLORS: Record<HtmlPalette, { dark: string; accent: string; accentText: string; light: string; quote: string }> = {
  azul: { dark: '#1E2A3E', accent: '#B8892A', accentText: '#8A6A2F', light: '#F6F1E4', quote: '#F4F6FA' },
  vermelho: { dark: '#141414', accent: '#B3122E', accentText: '#8E1B26', light: '#F8E3E5', quote: '#F5F5F5' },
  vinho: { dark: '#6D2E46', accent: '#A26769', accentText: '#6D2E46', light: '#F5EDE0', quote: '#F5EDE0' },
  // escuro na tela; estas são as cores do impresso (preto e dourado no papel branco)
  escuro: { dark: '#111111', accent: '#B8892A', accentText: '#8A6A2F', light: '#F6F1E4', quote: '#F5F5F5' },
};

/** Marca no HTML: o PDF feito depois pelo app sai nas mesmas cores. */
const paletteMeta = (palette: HtmlPalette) => `<meta name="hub-paleta" content="${palette}">`;

/** Vermelho e preto no modelo de tópicos: as variáveis dele e os poucos tons fixos. */
/** Vinho e creme no modelo de tópicos. */
const WINE_TOPICS = `<style>
:root{--navy:#6D2E46;--blue:#8A4A63;--gold:#A26769;--goldl:#F5EDE0}
.top{background:#6D2E46}.box{background:#8A4A63}.lab{color:#ECE2D0}#tmr .big{color:#F2D9B8}
@media print{:root{--gold:#6D2E46;--goldl:#F5EDE0}}
</style>`;

/** Preto e dourado no modelo de tópicos (só na tela; impresso sai claro). */
const DARK_TOPICS = `<style>
@media screen{
:root{color-scheme:dark;--bg:#0F0F12;--soft:#18181D;--soft2:#202024;--ink:#E8E8EA;--mute:#9A9AA2;--navy:#F5C518;--blue:#F5C518;--gold:#F5C518;--goldl:#17171C}
.top{background:#000!important;border-bottom:1px solid #222}.box,.top .ib{background:#1E1E22!important;color:#F2F2F2!important}
.lab{color:#9A9AA2}#tmr .big{color:#F5C518}.ib{color:#F2F2F2}
.ib.gold,.top .ib.gold,#back,.tag{color:#111!important}
.top .ib.gold{background:#F5C518!important}
b,.fr,.qs p{color:#FFFFFF}.vs{color:#E9E2C8}.decl{background:#1A1A1F;color:#EEE}
.k.mark{background:#2A2410}.sheet{background:#0F0F12;color:#EEE}.bar{border-color:#222}
.chip b{color:#F5C518}
}
</style>`;

const RED_TOPICS = `<style>
:root{--navy:#141414;--blue:#8E1B26;--gold:#B3122E;--goldl:#F8E3E5}
.top{background:#141414}.box{background:#2b2b2b}.lab{color:#c9c9c9}#tmr .big{color:#ff7b8a}
@media print{:root{--gold:#B3122E;--goldl:#F5F5F5}}
</style>`;
export type HtmlTarget = 'estudos' | 'sermoes' | 'cursos' | 'rhema' | 'escola';

export type Block =
  | ['p' | 'h' | 'fr' | 'txt', string]
  | ['b', string[]]
  | ['vs', [string, string]];

export interface Topic {
  etiqueta: string;
  titulo: string;
  blocos: Block[];
}

export interface Message {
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

/**
 * A meta de tempo do Modo Pregação (o "45 min ▾" do Gerador), para o
 * cronômetro da mensagem já abrir nela. Livre = 0; sem nada salvo, 40.
 */
export function preachingMinutes(): number {
  try {
    const saved = JSON.parse(localStorage.getItem('hub-bible:appearance') ?? '{}');
    if (saved.preachingMinutes === null) return 0;
    const m = Number(saved.preachingMinutes);
    return Number.isFinite(m) && m > 0 && m <= 240 ? Math.round(m) : 40;
  } catch {
    return 40;
  }
}

/** O cronômetro do modelo abre na meta do app, e ela aparece na lista. */
function withMinutes(html: string, minutes: number): string {
  let out = html
    .replace('store("mp-meta")??40', () => `store("mp-meta")??${minutes}`)
    .replace('<option selected>40</option>', '<option>40</option>');
  if (minutes && !new RegExp(`<option>${minutes}</option>`).test(out)) {
    out = out.replace('<option value="0">Livre</option>', `<option>${minutes}</option><option value="0">Livre</option>`);
  }
  out = minutes === 0
    ? out.replace('<option value="0">Livre</option>', '<option value="0" selected>Livre</option>')
    : out.replace(`<option>${minutes}</option>`, `<option selected>${minutes}</option>`);
  return out;
}

function topicsHtml(message: Message, palette: HtmlPalette): string {
  const html = withMinutes(modeloTopicos, preachingMinutes())
    .replace('__TITULO__', () => escapeHtml(message.titulo))
    .replace('__MENSAGEM__', () => scriptJson(message));
  const extra = paletteMeta(palette) + (palette === 'vermelho' ? RED_TOPICS : palette === 'vinho' ? WINE_TOPICS : palette === 'escuro' ? DARK_TOPICS : '');
  return html.replace('</head>', () => `${extra}\n</head>`);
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
/** A apostila A4 no escuro (só na tela). */
const A4_DARK = `@media screen{html{background:#050506}body{color:#E8E8EA}.folha{background:#0F0F12}
h1,h2{color:#F5C518!important}h3,cite{color:#F5C518!important}h1{border-color:#F5C518}h2{border-color:#F5C518}
.destaque{background:#17171C}blockquote{background:#18181D;border-color:#F5C518}blockquote p{color:#E9E2C8}
strong{color:#fff}li::marker{color:#F5C518}}`;

function a4Html(message: Message, palette: HtmlPalette): string {
  const c = COLORS[palette];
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
${paletteMeta(palette)}
<style>
@page{size:A4;margin:18mm 16mm}
*{box-sizing:border-box}
html{background:#fff}
body{margin:0;color:#1d2433;font:400 1rem/1.6 'Source Sans 3','Source Sans Pro',Calibri,'Segoe UI',Roboto,Arial,sans-serif}
.folha{max-width:210mm;margin:0 auto;padding:16mm}
h1{color:${c.dark};font-size:2em;line-height:1.2;margin:0 0 .9em;padding-bottom:.35em;border-bottom:3px solid ${c.accent}}
h2{color:${c.dark};font-size:1.35em;line-height:1.25;margin:1.4em 0 .5em;padding-left:.6em;border-left:4px solid ${c.accent};break-after:avoid}
h3{color:${c.accentText};font-size:1.1em;margin:1em 0 .4em;break-after:avoid}
p{margin:0 0 .75em}
ul{margin:0 0 .8em;padding-left:1.4em}
li{margin-bottom:.3em}
li::marker{color:${c.accent}}
.destaque{background:${c.light};border-radius:6px;padding:.6em .9em}
blockquote{margin:.8em 0 1em;padding:.7em 1em;background:${c.quote};border-left:4px solid ${c.accent};border-radius:0 6px 6px 0;break-inside:avoid}
blockquote p{margin:0;font-style:italic}
cite{display:block;margin-top:.4em;font-style:normal;font-weight:700;font-size:.85em;color:${c.accentText}}
@media screen and (max-width:700px){.folha{padding:18px 16px}html{font-size:106%}}
@media print{.folha{padding:0;max-width:none}}
${palette === 'escuro' ? A4_DARK : ''}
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

/* ───────────── Painel — o estudo com a cara do app (marinho e ouro) ───────────── */

/**
 * Um tópico por cartão. O h2 leva a etiqueta escondida atrás de um travessão
 * (o leitor do app monta o menu pelo texto do h2), e o bloco JSON
 * `script#mensagem` vai junto para o PDF e o Modo Pregação lerem os tópicos
 * do jeito certo.
 */
function painelHtml(message: Message, origin: string): string {
  const card = (blocks: Block[], head = '') =>
    `<section class="card">${head}${blocks.map(blockHtml).join('\n')}</section>`;
  const topics = message.topicos.map((t) =>
    card(t.blocos, `<h2>${t.etiqueta ? `<span class="kicker">${escapeHtml(t.etiqueta)}</span><span class="sep"> — </span>` : ''}${escapeHtml(t.titulo)}</h2>`));
  const body = [message.abertura.length ? card(message.abertura) : '', ...topics].filter(Boolean).join('\n');
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(message.titulo)}</title>
${paletteMeta('azul')}
<style>
@page{size:A4;margin:14mm 12mm}
*{box-sizing:border-box}
html{background:#EEF2F7;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;color:#14243F;font:400 1.04rem/1.65 'Source Sans 3','Source Sans Pro',Calibri,'Segoe UI',Roboto,Arial,sans-serif}
.capa{position:relative;overflow:hidden;color:#fff;padding:44px 24px 40px;border-radius:0 0 28px 28px;
background:radial-gradient(1.5px 1.5px at 78% 22%,#fff8 50%,transparent),radial-gradient(1px 1px at 88% 58%,#fff7 50%,transparent),
radial-gradient(1.2px 1.2px at 64% 74%,#fff6 50%,transparent),radial-gradient(120% 90% at 85% 100%,#1d3f6e 0%,transparent 60%),
linear-gradient(160deg,#12305A 0%,#0B1F3D 55%,#081730 100%)}
.capa-in{max-width:46rem;margin:0 auto}
.capa .origem{margin:0 0 10px;color:#D9B46A;font-weight:700;font-size:.78rem;letter-spacing:.2em;text-transform:uppercase}
h1{margin:0;font-size:2rem;line-height:1.2;font-weight:700;letter-spacing:-.01em}
.capa .fio{width:64px;height:3px;margin-top:18px;border-radius:2px;background:linear-gradient(90deg,#E2C27E,#B8892A)}
main{max-width:46rem;margin:0 auto;padding:22px 16px 48px;display:flex;flex-direction:column;gap:18px}
.card{background:#fff;border:1px solid #DCE3EE;border-left:4px solid #B8892A;border-radius:22px;padding:20px 22px;box-shadow:0 6px 18px rgba(16,35,66,.06)}
h2{margin:0 0 .6em;color:#8A6A2F;font-size:1.32rem;line-height:1.3;font-weight:700;break-after:avoid}
h2 .kicker{display:block;margin-bottom:4px;color:#B8892A;font-size:.72rem;letter-spacing:.18em;text-transform:uppercase}
h2 .sep{display:none}
h3{margin:1.1em 0 .4em;color:#12305A;font-size:1.1rem;break-after:avoid}
p{margin:0 0 .8em}
.card>:last-child{margin-bottom:0}
strong{color:#0B1F3D}
ul{margin:0 0 .9em;padding-left:1.3em}
li{margin-bottom:.35em}
li::marker{color:#B8892A}
blockquote{margin:.9em 0 1em;padding:.8em 1em;background:#F4F6FA;border-left:4px solid #B8892A;border-radius:0 14px 14px 0;break-inside:avoid}
blockquote p{margin:0;font-style:italic;color:#1D2F4F}
cite{display:block;margin-top:.45em;font-style:normal;font-weight:700;font-size:.86em;letter-spacing:.03em;color:#8A6A2F}
.destaque{margin:.9em 0;padding:.85em 1em;color:#fff;font-weight:600;border-radius:14px;border-left:4px solid #D9B46A;background:linear-gradient(160deg,#12305A,#0B1F3D)}
.destaque strong{color:#F0D79C}
.refs{color:#8A6A2F;font-weight:600}
@media (min-width:760px){.capa{padding:56px 32px 52px;border-radius:0 0 32px 32px}h1{font-size:2.4rem}main{padding:28px 24px 64px}.card{padding:26px 30px}}
@media print{html{background:#fff}.capa{border-radius:0 0 18px 18px}main{padding:16px 0 0}.card{box-shadow:none;break-inside:auto}}
</style>
</head>
<body>
<div class="capa"><div class="capa-in">
${origin ? `<p class="origem">${escapeHtml(origin)}</p>` : ''}<h1>${escapeHtml(message.titulo)}</h1>
<div class="fio"></div>
</div></div>
<main>
${body}
</main>
<script type="application/json" id="mensagem">${scriptJson(message)}</script>
</body>
</html>
`;
}

/* ───────────── Análise — como a tela de análise da Bíblia ───────────── */

function analiseHtml(message: Message, origin: string): string {
  const topics = message.topicos.map((t) =>
    `<section>\n<h2>${t.etiqueta ? `<span class="kicker">${escapeHtml(t.etiqueta)}</span><span class="sep"> — </span>` : ''}${escapeHtml(t.titulo)}</h2>\n${t.blocos.map(blockHtml).join('\n')}\n</section>`);
  const intro = message.abertura.length ? `<section>\n${message.abertura.map(blockHtml).join('\n')}\n</section>` : '';
  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(message.titulo)}</title>
${paletteMeta('azul')}
<style>
@page{size:A4;margin:16mm 14mm}
*{box-sizing:border-box}
html{background:#fff;-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;color:#17263D;font:400 1.06rem/1.7 'Source Sans 3','Source Sans Pro',Calibri,'Segoe UI',Roboto,Arial,sans-serif}
.folha{max-width:48rem;margin:0 auto;padding:28px 20px 56px}
.origem{margin:0 0 4px;color:#55657D;font-size:1rem}
h1{margin:0 0 18px;color:#17263D;font-size:1.7rem;line-height:1.25;font-weight:700}
.painel{background:#EEF2F8;border-left:4px solid #2361A6;border-radius:14px;padding:20px 22px}
section+section{margin-top:1.4em}
h2{margin:0 0 .5em;color:#1B4E88;font-size:1.32rem;line-height:1.3;font-weight:600;break-after:avoid}
h2 .kicker{display:block;margin-bottom:2px;color:#2361A6;font-size:.74rem;font-weight:700;letter-spacing:.16em;text-transform:uppercase}
h2 .sep{display:none}
h3{margin:1em 0 .35em;color:#2361A6;font-size:1.1rem;font-weight:600;break-after:avoid}
p{margin:0 0 .8em}
section>:last-child{margin-bottom:0}
strong,b{color:#17263D;font-weight:700}
ul{margin:0 0 .9em;padding-left:1.3em}
li{margin-bottom:.35em}
li::marker{color:#2361A6}
blockquote{margin:.8em 0 1em;padding:.7em 1em;background:#fff;border-left:3px solid #2361A6;border-radius:0 10px 10px 0;break-inside:avoid}
blockquote p{margin:0;font-style:italic}
cite{display:block;margin-top:.4em;font-style:normal;font-weight:700;font-size:.86em;color:#1B4E88}
.destaque{margin:.8em 0;padding:.7em 1em;background:#E5EEFA;border-radius:10px}
.refs{color:#1B4E88;font-weight:600}
@media (max-width:600px){.folha{padding:18px 12px 40px}.painel{padding:16px 14px}}
@media print{.folha{padding:0;max-width:none}}
</style>
</head>
<body>
<main class="folha">
${origin ? `<p class="origem">${escapeHtml(origin)}</p>` : ''}<h1>${escapeHtml(message.titulo)}</h1>
<div class="painel">
${[intro, ...topics].filter(Boolean).join('\n')}
</div>
</main>
<script type="application/json" id="mensagem">${scriptJson(message)}</script>
</body>
</html>
`;
}

/* ───────────── Aula — folha de apostila (desenho do dono) ───────────── */

/** Cores da folha: o modelo nasce em vinho e creme; as outras sobrepõem. */
const AULA_COLORS: Record<HtmlPalette, string> = {
  vinho: '',
  // a folha nasce escura (D.escuro) e o botão ◐ troca; no claro, o azul e dourado
  escuro: '',
  azul: `<style>
:root{--red:#1E2A3E;--red2:#B8892A;--gray:#F4F6FA;--bg:#E6EAF1}
.ib,.mq{background:#34476a}.lab{color:#cdd6e4}#tmr.over .big{color:#e8c46a}
.v:before{background:#B8892A}.mk.here{background:#FBF6EA;box-shadow:0 0 0 3px #B8892A}
.drawer a.cur,.x{background:#EEF1F6!important}
</style>`,
  vermelho: `<style>
:root{--red:#B3122E;--red2:#B3122E;--gray:#F5F5F5;--bg:#E9E9E9}
.top{background:#141414}.ib,.mq{background:#2b2b2b}.lab{color:#cfcfcf}#tmr.over .big{color:#ff7b8a}
.ib.gold,.mq.on{background:#fff;color:#141414}#bn.gold,#back,.pbar{background:#B3122E}
.v:before{background:#B3122E}.mk.here{background:#FBEFF1}.drawer a.cur,.x{background:#F4F4F4!important}
</style>`,
};

// no claro, a folha escura usa o azul e dourado
AULA_COLORS.escuro = AULA_COLORS.azul;

/** Texto com **negrito** no HTML da folha (o modelo insere como HTML). */
const aulaRich = (text: string) => escapeHtml(text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>');

interface AulaBlock {
  t: 'p' | 'h2' | 'h3' | 'v' | 'li' | 'note' | 'attr';
  h: string;
  ref?: string;
  lv?: number;
}

function aulaBlocks(blocks: Block[]): AulaBlock[] {
  return blocks.flatMap((b): AulaBlock[] => {
    switch (b[0]) {
      case 'p': return [{ t: 'p', h: aulaRich(b[1]) }];
      case 'h': return [{ t: 'h3', h: escapeHtml(b[1]) }];
      case 'fr': return [{ t: 'note', h: aulaRich(b[1]) }];
      case 'txt': return [{ t: 'attr', h: aulaRich(b[1]) }];
      case 'b': return b[1].map((i) => ({ t: 'li' as const, h: aulaRich(i), lv: 1 }));
      case 'vs': return [{ t: 'v', h: `<i>“${escapeHtml(b[1][0])}”</i>`, ref: escapeHtml(b[1][1]) }];
    }
  });
}

const slugOf = (title: string) =>
  `${title.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40) || 'aula'}-${Date.now().toString(36)}`;

function aulaHtml(message: Message, palette: HtmlPalette, origin: string): string {
  const dados = {
    slug: slugOf(message.titulo),
    titulo: message.titulo,
    modulo: '',
    kicker: '',
    selo: '',
    fonte: origin,
    meta: preachingMinutes() || 40,
    escuro: palette === 'escuro',
    blocos: [
      ...aulaBlocks(message.abertura),
      ...message.topicos.flatMap((t) => [
        { t: 'h2' as const, h: escapeHtml([t.etiqueta, t.titulo].filter(Boolean).join(' — ')) },
        ...aulaBlocks(t.blocos),
      ]),
    ],
  };
  return modeloAula
    .replace('__TITULO__', () => escapeHtml(message.titulo))
    .replace('__DADOS__', () => scriptJson(dados))
    .replace('</head>', () => `${paletteMeta(palette)}${AULA_COLORS[palette]}\n</head>`);
}

/**
 * `origin`: a linha pequena acima do título na folha ("Estudo", "Gerador"…),
 * no lugar do nome do curso que o modelo trazia.
 */
export function messageHtml(message: Message, format: HtmlFormat, palette: HtmlPalette = 'azul', origin = ''): string {
  if (format === 'aula') return aulaHtml(message, palette, origin);
  if (format === 'painel') return painelHtml(message, origin);
  if (format === 'analise') return analiseHtml(message, origin);
  return format === 'a4' ? a4Html(message, palette) : topicsHtml(message, palette);
}

export const fileBase = (title: string) =>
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
  palette: HtmlPalette = 'azul',
): Promise<File> {
  const message = await buildMessage(doc, messages, translation);
  // a linha pequena acima do título da folha: o tipo de trabalho
  const html = messageHtml(message, format, palette, GOAL_LABEL[doc.goal] ?? '');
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
  if (target === 'cursos') {
    const course: Devotional = { ...newDevotional(), title, category: 'Curso' };
    const attachment = await saveAttachment(course.id, file);
    await saveDoc('devotional', { ...course, attachmentId: attachment.id, attachmentFormat: attachment.format });
    return `/cursos/${course.id}`;
  }
  const shelf = target === 'rhema' ? {} : target === 'escola'
    ? { shelf: 'escola' as const, category: 'Escola de Ministros' }
    : { shelf: 'estudos' as const, category: 'Estudos' };
  const study: Study = { ...newStudy(), ...shelf, title };
  const attachment = await saveAttachment(study.id, file);
  await saveDoc('study', { ...study, attachmentId: attachment.id, attachmentFormat: attachment.format });
  return `/${target}/${study.id}`;
}
