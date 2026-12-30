import { HTML_MARK_BRIDGE } from './htmlMarkBridge';
import { canSpeak, speak, stopSpeaking } from '../../core/speech';
import { addDocMark, listDocMarks, recolorDocMark, removeDocMark } from '../../core/data/docMarks';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Sheet } from '../../components/Sheet';
import { useSettings } from '../../core/settings/SettingsContext';
import { Icon } from '../../components/Icon';
import { downloadBlob } from '../../core/share/share';
import { formatBytes } from '../../core/data/attachments';
import { isNativeApp } from '../../core/platform';
import { deliverFile } from '../../core/export/deliver';
import type { Attachment } from '../../core/db/types';
import { useRegisterSearch } from '../../app/SearchScope';
import {
  PdfTextIndex,
  searchRendered,
  type DocumentHit,
} from '../../core/data/documentSearch';
import { t } from '../../core/i18n';

/**
 * Exibe o arquivo importado com a formatação que ele já tem.
 *
 * PDF é desenhado página a página com o pdf.js — o mesmo motor do Firefox, que
 * respeita fontes, colunas e posicionamento do original. DOCX é renderizado com
 * as folhas de estilo do próprio documento, preservando títulos, negritos,
 * listas, tabelas e quebras de página.
 *
 * **As páginas são desenhadas só quando chegam perto da tela.** Uma apostila de
 * 60 páginas desenhada de uma vez ocuparia mais de meio gigabyte de memória e
 * derrubaria o aplicativo no tablet; aqui cada página vira imagem ao se
 * aproximar e é liberada ao se afastar, com a altura preservada para a rolagem
 * não saltar.
 *
 * As duas bibliotecas são carregadas sob demanda: quem nunca abre um arquivo
 * importado não paga por elas no primeiro carregamento.
 */
interface Area {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Folga deixada em volta do texto, em pontos.
 *
 * O suficiente para a letra não encostar na borda da tela, e nada além disso:
 * cada ponto aqui é largura que sai do tamanho da letra.
 */
const TRIM_PADDING = 5;

/**
 * Onde está o texto dentro da página.
 *
 * Uma apostila em A4 gasta perto de um quarto da largura com margem branca.
 * Exibindo a folha inteira numa coluna estreita, essa margem come o tamanho da
 * letra. Medindo onde o texto realmente começa e termina, a mesma coluna passa
 * a mostrar só o que se lê — e a letra cresce na mesma proporção.
 *
 * Devolve `null` quando cortar seria arriscado: página sem texto, ou com o
 * texto ocupando pouco espaço (capa, página de abertura, folha com imagem
 * grande), onde o que está fora do bloco de texto provavelmente importa.
 */
async function contentBox(
  page: { getTextContent: () => Promise<{ items: unknown[] }> },
  natural: { width: number; height: number },
): Promise<Area | null> {
  try {
    const content = await page.getTextContent();
    let left = Infinity;
    let right = -Infinity;
    let bottom = Infinity;
    let top = -Infinity;

    for (const raw of content.items) {
      const item = raw as { transform?: number[]; width?: number; height?: number; str?: string };
      if (!item.transform || !item.str?.trim()) continue;
      const x = item.transform[4];
      const y = item.transform[5];
      left = Math.min(left, x);
      right = Math.max(right, x + (item.width ?? 0));
      // a linha de base fica acima do fundo da letra: desce um pouco
      bottom = Math.min(bottom, y - (item.height ?? 10) * 0.3);
      top = Math.max(top, y + (item.height ?? 10));
    }
    if (!Number.isFinite(left) || !Number.isFinite(top)) return null;

    const x = Math.max(0, left - TRIM_PADDING);
    const width = Math.min(natural.width, right + TRIM_PADDING) - x;
    const y = Math.max(0, bottom - TRIM_PADDING);
    const height = Math.min(natural.height, top + TRIM_PADDING) - y;

    // texto ocupando pouco da folha: o que sobra em volta costuma ser desenho
    if (width < natural.width * 0.55 || height < natural.height * 0.3) return null;
    return { x, y, width, height };
  } catch {
    return null;
  }
}

interface Props {
  attachment: Attachment;
  /**
   * Sem moldura e sem barra própria: a página ocupa a coluna inteira.
   * É como o documento aparece na pregação e na aula, onde cada pixel de
   * largura vira tamanho de letra e a barra de baixo já traz os controles.
   */
  dense?: boolean;
  /** Ampliação vinda de fora (modo `dense`). Sem ela, o visualizador controla. */
  zoom?: number;
  /** Aparar as margens brancas da página. */
  trim?: boolean;
  /** Número de páginas, para quem exibe essa informação em outro lugar. */
  onPages?: (pages: number) => void;
}

export function DocumentViewer({ attachment, dense, zoom: outerZoom, trim, onPages }: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [message, setMessage] = useState('');
  const [pages, setPages] = useState(0);
  const [ownZoom, setOwnZoom] = useState(1);
  const zoom = outerZoom ?? ownZoom;
  const [hostWidth, setHostWidth] = useState(0);

  /* Busca dentro do material. Fica aqui, e não na tela que abre o documento,
     porque é aqui que se sabe onde cada página foi parar. */
  const indexRef = useRef<PdfTextIndex | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<Array<DocumentHit & { node?: HTMLElement }>>([]);
  const [searching, setSearching] = useState(false);
  const isHtml = attachment.format === 'html';
  const frameRef = useRef<HTMLIFrameElement | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfNote, setPdfNote] = useState('');
  /* Leitura em voz alta: o "Ouvir" da barra lê a mensagem toda; a barra do
     marca-texto, só o trecho. As duas usam a mesma voz, e cada leitura nova
     encerra a anterior — o número diz qual é a atual. */
  const speakSeq = useRef(0);
  const [readingAll, setReadingAll] = useState(false);
  const toggleReadAll = () => {
    if (readingAll) {
      speakSeq.current++;
      setReadingAll(false);
      void stopSpeaking();
      return;
    }
    setPdfNote('');
    frameRef.current?.contentWindow?.postMessage({ type: 'hub-read-all' }, '*');
  };
  const navigate = useNavigate();
  const { settings } = useSettings();
  // a meta do Modo Pregação (Livre = 0): o cronômetro da mensagem abre nela
  const minutes = settings.preachingMinutes ?? 0;
  // PDF e Word viram mensagem em HTML (o texto é o do autor, sem IA)
  const canHtml = attachment.format === 'pdf' || attachment.format === 'docx';
  const [htmlOpen, setHtmlOpen] = useState(false);
  const [htmlBusy, setHtmlBusy] = useState(false);
  const [htmlError, setHtmlError] = useState('');
  const [htmlPalette, setHtmlPalette] = useState<'azul' | 'vermelho' | 'vinho' | 'escuro'>('azul');
  const makeHtml = async (format: 'topicos' | 'aula' | 'a4' | 'painel' | 'analise') => {
    setHtmlBusy(true);
    setHtmlError('');
    try {
      const { attachmentToHtmlFile, targetOf } = await import('../../core/export/fileToHtml');
      const { saveHtmlTo } = await import('../../core/ai/assistantHtml');
      const { target, title } = await targetOf(attachment);
      const file = await attachmentToHtmlFile(attachment, format, title, htmlPalette);
      const path = await saveHtmlTo(target, title || file.name.replace(/\.html$/, ''), file);
      setHtmlOpen(false);
      navigate(path);
    } catch (err) {
      setHtmlError(err instanceof Error ? err.message : t("Não foi possível transformar o arquivo."));
    } finally {
      setHtmlBusy(false);
    }
  };

  /** A mensagem em HTML vira PDF pelo app: funciona também no APK, onde o
      Android não imprime páginas da web. */
  const htmlToPdf = async () => {
    setPdfBusy(true);
    setPdfNote('');
    try {
      const { htmlMessagePdf } = await import('../../core/export/htmlMessage');
      const { blob, title } = await htmlMessagePdf(await attachment.blob.text());
      const safe = title.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Mensagem';
      setPdfNote(await deliverFile(blob, `${safe}.pdf`));
    } catch (err) {
      setPdfNote((err as Error).message || t("Não foi possível gerar o PDF."));
    } finally {
      setPdfBusy(false);
    }
  };

  /* A lupa do alto da tela abre esta busca. Só enquanto o material está
     desenhado: numa apostila que falhou não há o que procurar. */
  useRegisterSearch(() => setSearchOpen(true), !dense && status === 'ready' && attachment.format !== 'html');

  /**
   * Procura o termo e leva ao trecho.
   *
   * No PDF o texto vem do próprio arquivo, página a página, porque as páginas
   * só viram imagem ao chegarem perto da tela. Em Word e apresentação o
   * conteúdo já está desenhado, e aí quem responde é o texto da tela.
   *
   * A busca começa depois de uma pausa na digitação: numa apostila de sessenta
   * páginas, procurar a cada letra é procurar seis vezes o que se queria uma.
   */
  useEffect(() => {
    const termo = query.trim();
    if (!searchOpen || termo.length < 2) {
      setHits([]);
      setSearching(false);
      return;
    }

    let cancelado = false;
    setSearching(true);
    const timer = window.setTimeout(() => {
      void (async () => {
        const index = indexRef.current;
        if (index) {
          await index.search(
            termo,
            (parciais) => {
              // mostrar o que já se achou enquanto o resto é lido
              if (!cancelado) setHits([...parciais]);
            },
            () => cancelado,
          );
        } else if (hostRef.current) {
          if (!cancelado) setHits(searchRendered(hostRef.current, termo));
        }
        if (!cancelado) setSearching(false);
      })();
    }, 300);

    return () => {
      cancelado = true;
      window.clearTimeout(timer);
    };
  }, [query, searchOpen, status]);

  /** Rola até o achado. No PDF, até a página; nos demais, até o parágrafo. */
  const goTo = (hit: DocumentHit & { node?: HTMLElement }) => {
    const alvo =
      hit.node ??
      hostRef.current?.querySelector<HTMLElement>(`.doc-page-slot[data-page="${hit.page}"]`);
    alvo?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  /**
   * A largura da coluna manda no tamanho da página — e ela muda: ao arrastar a
   * divisão da tela, ao girar o tablet. Redesenhar a cada pixel travaria o
   * arrasto, então a medida só vale depois que o movimento para.
   */
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let timer: number | undefined;
    const observer = new ResizeObserver(([entry]) => {
      const width = Math.round(entry.contentRect.width);
      window.clearTimeout(timer);
      timer = window.setTimeout(() => {
        setHostWidth((previous) => (Math.abs(previous - width) > 16 ? width : previous));
      }, 200);
    });
    observer.observe(host);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const host = hostRef.current;
    if (!host) return;

    host.innerHTML = '';
    setStatus("loading");
    setPages(0);
    const cleanups: Array<() => void> = [];

    (async () => {
      try {
        if (attachment.format === 'html') {
          /* A mensagem em HTML roda como foi feita (tópicos, menu, cronômetro),
             num quadro isolado: os scripts dela funcionam, mas sem acesso aos
             dados do app. O pedido de impressão chega por mensagem, porque o
             quadro isolado não deixa o app chamar a impressão dele. */
          const html = await attachment.blob.text();
          if (cancelled) return;
          // ponte com o app: imprimir e a letra (A−/A+ da barra do Modo
          // Pregação). Com os botões de letra da própria mensagem (#fsp/#fsm do
          // Modo Púlpito), usa eles; numa página comum, muda a letra da página.
          const bridge =
            // título e tópicos do modelo Modo Púlpito crescem com a letra (--fs)
            // (só nele: a folha de apostila já mede tudo em em)
            '<style>@media screen{html:has(#deck) .kick{font-size:clamp(calc(var(--fs)*1.35),calc(var(--fs)*.9 + 2.4vw),calc(var(--fs)*2.1))}' +
            'html:has(#deck) h2{font-size:clamp(calc(var(--fs)*1.15),calc(var(--fs)*.8 + 1.8vw),calc(var(--fs)*1.7))}' +
            'html:has(#deck) .tag{font-size:calc(var(--fs)*.68)}}</style>' +
            // a meta do cronômetro da mensagem segue a do Modo Pregação do app
            // na folha de apostila a meta são botões (40, 45, 50): toca no certo
            `<script>(function(){var v="${minutes}",q=document.getElementById("mq");` +
            'if(q&&v!=="0"){var b=q.querySelector(\'[data-m="\'+v+\'"]\');if(!b){b=document.createElement("button");b.className="mq";b.dataset.m=v;b.textContent=v;q.appendChild(b)}b.click();return;}' +
            'var m=document.getElementById("meta");if(!m)return;' +
            'if(![].some.call(m.options,function(o){return o.value===v})){var o=document.createElement("option");o.value=o.textContent=v;m.insertBefore(o,m.lastElementChild)}' +
            'm.value=v;m.dispatchEvent(new Event("change"));})();<\/script>' +
            '<script>(function(){var s=1;function letra(d){var b=document.getElementById(d>0?"fsp":"fsm");' +
            'if(b){b.click();return;}s=Math.max(0.6,Math.min(2.2,s+d*0.1));document.documentElement.style.fontSize=(s*100)+"%";}' +
            'addEventListener("message",function(e){if(e.data==="hub-imprimir"){try{print()}catch(_){}}' +
            'else if(e.data==="hub-letra+")letra(1);else if(e.data==="hub-letra-")letra(-1);});})();<\/script>';
          const frame = document.createElement('iframe');
          frame.className = 'doc-html-frame';
          frame.title = attachment.name;
          frame.setAttribute('sandbox', 'allow-scripts allow-modals allow-popups');
          const tail = bridge + HTML_MARK_BRIDGE;
          frame.srcdoc = /<\/body>/i.test(html) ? html.replace(/<\/body>/i, `${tail}</body>`) : html + tail;
          /* Marca-texto: as marcas ficam no banco do app, não no arquivo. Só
             se aceita o que vem deste quadro, e cada pedido é conferido. */
          const onMark = (e: MessageEvent) => {
            if (!frame.contentWindow || e.source !== frame.contentWindow) return;
            const data = e.data as { type?: string; mark?: Record<string, unknown>; id?: unknown; color?: unknown } | null;
            if (!data || typeof data !== 'object') return;
            const id = attachment.id;
            if (data.type === 'hub-marks-ready') {
              void listDocMarks(id).then((marks) => frame.contentWindow?.postMessage({ type: 'hub-marks', marks }, '*'));
            } else if (data.type === 'hub-mark-add' && data.mark) {
              void addDocMark(id, data.mark);
            } else if (data.type === 'hub-mark-color') {
              void recolorDocMark(id, data.id, data.color);
            } else if (data.type === 'hub-mark-del') {
              void removeDocMark(id, data.id);
            } else if (data.type === 'hub-speak') {
              const text = typeof (data as { text?: unknown }).text === 'string' ? (data as { text: string }).text.slice(0, 20000) : '';
              // uma leitura parada pode terminar depois que outra começou: só a última avisa
              const seq = ++speakSeq.current;
              setReadingAll(false);
              const done = (error?: string) => {
                if (seq === speakSeq.current) frame.contentWindow?.postMessage({ type: 'hub-speak-end', error }, '*');
              };
              speak(text).then(
                () => done(),
                () => done(t("Este aparelho não tem voz para ler em voz alta.")),
              );
            } else if (data.type === 'hub-speak-all') {
              const text = typeof (data as { text?: unknown }).text === 'string' ? (data as { text: string }).text.slice(0, 200000) : '';
              if (!text.trim()) return;
              // se o trecho selecionado estava sendo lido, a barra dele volta ao normal
              frame.contentWindow?.postMessage({ type: 'hub-speak-end' }, '*');
              const seq = ++speakSeq.current;
              setReadingAll(true);
              speak(text).then(
                () => seq === speakSeq.current && setReadingAll(false),
                () => {
                  if (seq !== speakSeq.current) return;
                  setReadingAll(false);
                  setPdfNote(t("Este aparelho não tem voz para ler em voz alta."));
                },
              );
            } else if (data.type === 'hub-speak-stop') {
              speakSeq.current++;
              void stopSpeaking();
            }
          };
          window.addEventListener('message', onMark);
          cleanups.push(() => {
            window.removeEventListener('message', onMark);
            speakSeq.current++;
            setReadingAll(false);
            void stopSpeaking();
          });
          host.appendChild(frame);
          frameRef.current = frame;
          cleanups.push(() => {
            frameRef.current = null;
          });
        } else if (attachment.format === 'pdf') {
          // a versão 4 é a que roda em Chrome de Android mais antigo; as
          // seguintes usam recursos de JavaScript que nem todo aparelho tem
          const pdfjs = await import('pdfjs-dist');
          const workerUrl = (await import('pdfjs-dist/build/pdf.worker.min.mjs?url')).default;
          pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

          const buffer = await attachment.blob.arrayBuffer();
          const doc = await pdfjs.getDocument({ data: buffer }).promise;
          if (cancelled) {
            void doc.destroy();
            return;
          }
          setPages(doc.numPages);
          onPages?.(doc.numPages);
          /* O índice guarda o texto já extraído: sem ele, cada letra digitada
             na busca releria a apostila inteira. */
          indexRef.current = new PdfTextIndex(doc);
          cleanups.push(() => {
            indexRef.current = null;
            void doc.destroy();
          });

          // largura disponível vira a escala: o documento ocupa a coluna toda.
          // Em `dense` não sobra folga nenhuma nas laterais — é o que dá à
          // apostila a largura que a moldura estava consumindo.
          const gutter = dense ? 0 : 8;
          const available = Math.max(240, (hostWidth || host.clientWidth || 640) - gutter);
          const width = available * zoom;
          const first = await doc.getPage(1);
          const base = first.getViewport({ scale: 1 });
          // acima de 2 a nitidez não melhora a olho nu e a memória dobra
          const density = Math.min(window.devicePixelRatio || 1, 2);
          const drawing = new Set<number>();

          const draw = async (slot: HTMLElement, n: number) => {
            if (drawing.has(n) || slot.querySelector('canvas')) return;
            drawing.add(n);
            try {
              const page = await doc.getPage(n);
              const natural = page.getViewport({ scale: 1 });
              const box = trim ? await contentBox(page, natural) : null;
              const area = box ?? { x: 0, y: 0, width: natural.width, height: natural.height };
              const scale = (width / area.width) * density;
              // desloca o desenho para que a área de texto comece no canto do
              // quadro; o resto da folha fica fora do canvas
              const viewport = page.getViewport({
                scale,
                offsetX: -area.x * scale,
                offsetY: -(natural.height - area.y - area.height) * scale,
              });
              const canvas = document.createElement('canvas');
              canvas.className = 'doc-page';
              canvas.width = Math.round(area.width * scale);
              canvas.height = Math.round(area.height * scale);
              canvas.style.width = '100%';
              canvas.style.height = 'auto';
              // quanto a letra cresceu por causa do corte — 1 significa página
              // inteira. Serve para conferir o corte sem abrir o código.
              canvas.dataset.fit = (natural.width / area.width).toFixed(2);
              const ctx = canvas.getContext('2d');
              if (!ctx) return;
              await page.render({ canvasContext: ctx, viewport }).promise;
              if (cancelled) return;
              slot.replaceChildren(canvas);
              slot.dataset.drawn = 'true';
              page.cleanup();
            } catch {
              // uma página com problema não pode impedir a leitura das outras
            } finally {
              drawing.delete(n);
            }
          };

          const release = (slot: HTMLElement) => {
            const canvas = slot.querySelector('canvas');
            if (!canvas) return;
            // guarda a altura que a página tinha: sem isso a rolagem salta ao
            // liberar uma página que ficou acima da tela
            slot.style.minHeight = `${canvas.getBoundingClientRect().height}px`;
            canvas.width = 0;
            canvas.height = 0;
            canvas.remove();
            delete slot.dataset.drawn;
          };

          const observer = new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                const slot = entry.target as HTMLElement;
                const n = Number(slot.dataset.page);
                if (entry.isIntersecting) void draw(slot, n);
                else release(slot);
              }
            },
            { rootMargin: '900px 0px' },
          );
          cleanups.push(() => observer.disconnect());

          // altura de reserva: a proporção da primeira página serve para todas
          const sample = trim ? await contentBox(first, base) : null;
          const ratio = sample
            ? sample.height / sample.width
            : base.height / base.width;
          const placeholder = width * ratio;
          for (let n = 1; n <= doc.numPages; n++) {
            const slot = document.createElement('div');
            slot.className = 'doc-page-slot';
            slot.dataset.page = String(n);
            // sem limite de largura: com A+ a página passa da coluna e o
            // painel rola de lado. Era o `max-width: 100%` que fazia o botão
            // de aumentar não surtir efeito nenhum.
            slot.style.width = `${width}px`;
            slot.style.minHeight = `${placeholder}px`;
            host.appendChild(slot);
            observer.observe(slot);
          }
        } else if (attachment.format === 'pptx') {
          // A apresentação é reconstruída a partir do arquivo: o desenho fica
          // próximo do original, mas não é o PowerPoint desenhando. Quem quiser
          // fidelidade total salva como PDF, que o visualizador exibe idêntico.
          const { init } = await import('pptx-preview');
          // o A+/A- vale aqui também: o slide é desenhado na largura pedida
          const available = (hostWidth || host.clientWidth || 960) - (dense ? 0 : 8);
          const width = Math.max(320, available * zoom);
          const previewer = init(host, { width, height: Math.round((width * 9) / 16) });

          /* Antes de desenhar, tirar do manifesto as partes que ele declara e o
             arquivo não traz. É uma sujeira comum em apresentações que trocaram
             de modelo, e o desenhista para na primeira que não encontra. */
          const { repairPptx } = await import('../../core/data/pptxRepair');
          const { buffer } = await repairPptx(await attachment.blob.arrayBuffer());
          if (cancelled) return;

          await previewer.preview(buffer);
          if (cancelled) return;

          /* O desenhista de apresentações não reclama quando não entende o
             arquivo: termina sem erro nenhum e deixa o quadro vazio. Sem esta
             conferência, a tela dava tudo por certo e não mostrava nada — nem
             slide, nem aviso, nem caminho de saída. Contar os slides é a única
             forma de saber se ele fez alguma coisa. */
          if (!host.querySelector('.pptx-preview-slide-wrapper')) {
            throw new Error(
              t("O aplicativo não conseguiu redesenhar esta apresentação. ") +
                t("No PowerPoint, abra o arquivo e use \"Salvar como\" escolhendo PDF: ") +
                t("o PDF é exibido aqui exatamente como no original."),
            );
          }
        } else {
          const { renderAsync } = await import('docx-preview');
          const buffer = await attachment.blob.arrayBuffer();
          if (cancelled) return;
          await renderAsync(buffer, host, undefined, {
            className: 'docx',
            inWrapper: true,
            ignoreWidth: false,
            ignoreHeight: true,
            breakPages: true,
            experimental: true,
          });
        }
        if (!cancelled) setStatus("ready");
      } catch (err) {
        if (cancelled) return;
        /* Limpar o que ficou pela metade: escondido, o quadro vazio continua
           ocupando a altura que reservou, e o aviso apareceria empurrado para
           longe do arquivo a que se refere. */
        host.innerHTML = '';
        setMessage((err as Error).message || t("Não foi possível abrir o arquivo."));
        setStatus("error");
      }
    })();

    return () => {
      cancelled = true;
      cleanups.forEach((run) => run());
    };
    // `onPages` não entra: mudá-lo não muda o que está desenhado
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attachment, zoom, hostWidth, trim, dense]);

  return (
    <div className={`doc-viewer${dense ? ' dense' : ''}`}>
      {!dense && (
      <div className="doc-viewer-bar">
        <Icon name={attachment.format === 'pdf' ? 'print' : 'note'} size={18} className="dim" />
        <span className="truncate" style={{ flex: 1, fontSize: '0.86rem', fontWeight: 550 }}>
          {attachment.name}
        </span>
        <span className="small dim mono-num">
          {pages ? `${pages} ${t('pág')} · ` : ''}
          {formatBytes(attachment.size)}
        </span>
        {/* mensagem em HTML: tem A−/A+ e menu próprios; aqui ficam imprimir e PDF */}
        {isHtml && !isNativeApp() && (
          <button
            className="btn btn-sm"
            onClick={() => frameRef.current?.contentWindow?.postMessage('hub-imprimir', '*')}
            aria-label={t("Imprimir a mensagem")}
          >
            <Icon name="print" size={16} />
            <span>{t("Imprimir")}</span>
          </button>
        )}
        {isHtml && canSpeak() && (
          <button
            className={`btn btn-sm${readingAll ? ' btn-primary' : ''}`}
            onClick={toggleReadAll}
            aria-label={readingAll ? t("Parar a leitura") : t("Ouvir a mensagem inteira em voz alta")}
            aria-pressed={readingAll}
          >
            <Icon name={readingAll ? 'stop' : 'volume'} size={16} />
            <span>{readingAll ? t('Parar') : t('Ouvir')}</span>
          </button>
        )}
        {isHtml && (
          <button className="btn btn-sm" onClick={htmlToPdf} disabled={pdfBusy} aria-label={t("Gerar PDF da mensagem")}>
            <Icon name="download" size={16} />
            <span>{pdfBusy ? t("Gerando…") : 'PDF'}</span>
          </button>
        )}
        {/* A busca vem antes do zoom: numa apostila de sessenta páginas, achar
            o trecho é o que se faz primeiro. */}
        {!isHtml && (<>
        <button
          className={`icon-btn${searchOpen ? ' active' : ''}`}
          onClick={() => {
            setSearchOpen((open) => !open);
            if (searchOpen) setQuery('');
          }}
          aria-label={t("Procurar neste material")}
          aria-pressed={searchOpen}
        >
          <Icon name="search" size={18} />
        </button>
        <button
          className="icon-btn"
          onClick={() => setOwnZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2))))}
          aria-label={t("Diminuir")}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>A-</span>
        </button>
        <button
          className="icon-btn"
          onClick={() => setOwnZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
          aria-label={t("Aumentar")}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>A+</span>
        </button>
        </>)}
        {canHtml && (
          <button className="btn btn-sm" onClick={() => setHtmlOpen(true)} aria-label={t("Transformar em HTML")}>
            <Icon name="layers" size={16} />
            <span>{t("HTML")}</span>
          </button>
        )}
        <button
          className="icon-btn"
          onClick={() => downloadBlob(attachment.blob, attachment.name)}
          aria-label={t("Baixar arquivo original")}
        >
          <Icon name="download" size={18} />
        </button>
      </div>
      )}

      <Sheet open={htmlOpen} title={t("Transformar em HTML")} onClose={() => !htmlBusy && setHtmlOpen(false)}>
        <div className="stack">
          <p className="small dim" style={{ margin: 0 }}>
            {t("O texto do arquivo vira uma mensagem em HTML, que abre no Modo Pregação e no Modo Aula com a Bíblia ao lado. Os títulos viram tópicos. O original continua aqui; o HTML entra como um item novo nesta mesma aba.")}
          </p>
          <div className="row row-wrap" role="radiogroup" aria-label={t("Cores")} style={{ gap: 'var(--sp-2)' }}>
            {([['azul', t("Azul e dourado")], ['vermelho', t("Vermelho e preto")], ['vinho', t("Vinho e creme")], ['escuro', t("Preto e dourado (escuro)")]] as const).map(([value, label]) => (
              <button
                key={value}
                className={`chip${htmlPalette === value ? ' active' : ''}`}
                role="radio"
                aria-checked={htmlPalette === value}
                onClick={() => setHtmlPalette(value)}
              >
                {label}
              </button>
            ))}
          </div>
          <button className="btn btn-primary" disabled={htmlBusy} onClick={() => makeHtml('topicos')}>
            {htmlBusy ? t("Transformando…") : t("Mensagem por tópicos (como em Sermões)")}
          </button>
          <button className="btn" disabled={htmlBusy} onClick={() => makeHtml('aula')}>
            {t("Aula — folha de apostila (com tópicos e cronômetro)")}
          </button>
          <button className="btn" disabled={htmlBusy} onClick={() => makeHtml('a4')}>
            {t("Apostila em página A4")}
          </button>
          <button className="btn" disabled={htmlBusy} onClick={() => makeHtml('painel')}>
            {t("Estudo no estilo do app (azul-marinho e dourado)")}
          </button>
          <button className="btn" disabled={htmlBusy} onClick={() => makeHtml('analise')}>
            {t("Estudo como na tela de análise (azul-claro, letra sem serifa)")}
          </button>
          {htmlError && <p className="small" style={{ color: 'var(--danger)', margin: 0 }}>{htmlError}</p>}
        </div>
      </Sheet>

      {/* O painel de busca fica logo abaixo da barra, colado ao arquivo a que
          se refere, e some junto com ela no modo sem moldura. */}
      {!dense && searchOpen && (
        <div className="doc-search">
          <div className="search-field">
            <Icon name="search" size={18} className="dim" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Procurar neste material")}
              aria-label={t("Procurar neste material")}
            />
            {query && (
              <button className="icon-btn" onClick={() => setQuery('')} aria-label={t("Limpar")}>
                <Icon name="close" size={16} />
              </button>
            )}
          </div>

          {query.trim().length >= 2 && (
            <p className="small dim" style={{ margin: 'var(--sp-2) 0 0' }}>
              {searching
                ? t('Procurando… {n} até agora', { n: hits.length })
                : hits.length
                  ? `${hits.length} ${hits.length === 1 ? 'trecho encontrado' : 'trechos encontrados'}`
                  : t("Nada encontrado neste material.")}
            </p>
          )}

          {hits.length > 0 && (
            <ol className="doc-hits">
              {hits.map((hit, i) => (
                <li key={i}>
                  <button onClick={() => goTo(hit)}>
                    {hit.page && <span className="doc-hit-page">{t("pág.")} {hit.page}</span>}
                    <span className="doc-hit-text">
                      {hit.snippet.slice(0, hit.at)}
                      <mark>{hit.snippet.slice(hit.at, hit.at + hit.length)}</mark>
                      {hit.snippet.slice(hit.at + hit.length)}
                    </span>
                  </button>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}

      {status === 'loading' && (
        <p className="small dim center" style={{ padding: 'var(--sp-5)' }}>
          {t("Abrindo o documento…")}
        </p>
      )}
      {status === 'error' && (
        <div className="notice" style={{ margin: 'var(--sp-4)', borderColor: 'var(--danger)' }}>
          <Icon name="warning" size={20} style={{ flex: 'none', color: 'var(--danger)' }} />
          <div>
            <strong>{t("Não foi possível exibir este arquivo.")}</strong>
            <p className="small" style={{ marginTop: 4 }}>{message}</p>
            <button
              className="btn btn-sm"
              style={{ marginTop: 'var(--sp-3)' }}
              onClick={() => downloadBlob(attachment.blob, attachment.name)}
            >
              {t("Baixar o original")}
            </button>
          </div>
        </div>
      )}

      {pdfNote && !dense && <p className="small dim" style={{ margin: 'var(--sp-2) var(--sp-3)' }} role="status">{pdfNote}</p>}

      {/* nunca escondido com `display: none`: elemento escondido mede zero, e
          era por isso que a página saía sempre com a largura de reserva (640px)
          em vez da largura real da coluna. Vazio, ele não ocupa nada. */}
      <div
        className={`doc-viewer-host is-${attachment.format}`}
        ref={hostRef}
        style={{ visibility: status === 'ready' ? 'visible' : 'hidden' }}
      />
    </div>
  );
}
