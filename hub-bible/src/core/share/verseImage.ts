/**
 * Gera a imagem de compartilhamento (texto + referência + nome do app) em
 * <canvas>, sem dependências externas — funciona offline e no WebView Android.
 */
import farolMark from '../../assets/farol-mark.png';

/**
 * Cor do farol em marca d'água (pedido do dono: o farol na imagem, na cor que
 * a pessoa escolher). Cada cor repinta o desenho do farol do app mantendo
 * luz e sombra, para não virar um borrão.
 * "Realce" acompanha a cor de destaque do fundo escolhido.
 */
export const VERSE_MARKS = {
  // a força de cada cor foi acertada olhando a imagem: o ouro só parece ouro
  // quase opaco (transparente sobre o azul vira cinza); o branco, bem leve
  dourado: { label: 'Dourado', color: '#c99a3e', alpha: 0.75 },
  realce: { label: 'Cor do realce', color: 'accent', alpha: 0.6 },
  branco: { label: 'Branco', color: '#ffffff', alpha: 0.3 },
  prata: { label: 'Prata', color: '#b8c0cc', alpha: 0.42 },
  preto: { label: 'Preto', color: '#16181d', alpha: 0.4 },
  nenhum: { label: 'Sem farol', color: 'none', alpha: 0 },
} as const;

export type VerseMark = keyof typeof VERSE_MARKS;
export const VERSE_MARK_IDS = Object.keys(VERSE_MARKS) as VerseMark[];

export const VERSE_FORMATS = {
  quadrado: { label: 'Quadrado', width: 1080, height: 1080 },
  story: { label: 'Story', width: 1080, height: 1920 },
} as const;

export type VerseFormat = keyof typeof VERSE_FORMATS;

/**
 * Fundos disponíveis para a imagem do versículo.
 *
 * O fundo não é enfeite: a imagem vai para o WhatsApp e para o status, onde
 * dividirá a tela com outras. Cada opção é uma dupla de cores da mesma família,
 * com o texto e o realce já escolhidos para ler bem em cima dela — não são
 * cores soltas que o usuário combina por conta e erra.
 */
export const VERSE_BACKGROUNDS = {
  dark: { label: 'Noite', bg: ['#12151b', '#1d232e'], fg: '#f1f3f7', accent: '#d7b174', dim: '#98a1b0' },
  light: { label: 'Papel', bg: ['#fbf9f6', '#f0eae0'], fg: '#1b1a17', accent: '#8a6a2f', dim: '#6d675f' },
  sepia: { label: 'Sépia', bg: ['#f7edda', '#eadcc0'], fg: '#3f321f', accent: '#8c5a24', dim: '#7b6a4d' },
  marinho: { label: 'Marinho e ouro', bg: ['#071c31', '#143a63'], fg: '#ffffff', accent: '#cea965', dim: '#a9b8cc' },
  amarelo: { label: 'Preto e amarelo', bg: ['#0a0a0b', '#1c1c20'], fg: '#f2f2f3', accent: '#f5b800', dim: '#a5a5ad' },
  azul: { label: 'Azul', bg: ['#0e1a2b', '#1b3a5c'], fg: '#e8eef7', accent: '#7cbcee', dim: '#a2b8d2' },
  oliveira: { label: 'Oliveira', bg: ['#12201a', '#1d362b'], fg: '#e9f2ec', accent: '#8fc9a4', dim: '#9db3a6' },
  purpura: { label: 'Púrpura', bg: ['#1c1230', '#2e1d48'], fg: '#f0eaf8', accent: '#c39ce8', dim: '#b0a3c4' },
  vinho: { label: 'Vinho', bg: ['#25121a', '#3d1d2b'], fg: '#f7e9ed', accent: '#e099ac', dim: '#c2a2ac' },
} as const;

export type VerseBackground = keyof typeof VERSE_BACKGROUNDS;

export const VERSE_BACKGROUND_IDS = Object.keys(VERSE_BACKGROUNDS) as VerseBackground[];

export interface VerseImageOptions {
  text: string;
  reference: string;
  translation?: string;
  background?: VerseBackground;
  mark?: VerseMark;
  format?: VerseFormat;
  width?: number;
  height?: number;
}

function wrap(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = word;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const hex = (c: string): [number, number, number] => {
  const n = parseInt(c.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: number[], b: number[], t: number) => a.map((v, i) => Math.round(v + (b[i] - v) * t));

let markImage: Promise<HTMLImageElement> | null = null;
function loadMark(): Promise<HTMLImageElement> {
  markImage ??= new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => {
      markImage = null;
      reject(new Error('Imagem do farol indisponível.'));
    };
    img.src = farolMark;
  });
  return markImage;
}

/** O farol no tamanho pedido, repintado tom a tom na cor escolhida. */
async function markCanvas(color: string, height: number): Promise<HTMLCanvasElement> {
  const img = await loadMark();
  const c = document.createElement('canvas');
  c.height = Math.round(height);
  c.width = Math.round((img.naturalWidth / img.naturalHeight) * c.height);
  const ctx = c.getContext('2d')!;
  ctx.drawImage(img, 0, 0, c.width, c.height);
  const base = hex(color);
  const lum = (base[0] * 299 + base[1] * 587 + base[2] * 114) / 1000;
  // a sombra e a luz do desenho original viram dois tons da cor escolhida
  const dark = lum > 200 ? mix(base, [0, 0, 0], 0.3) : mix(base, [0, 0, 0], 0.45);
  const light = lum < 40 ? mix(base, [255, 255, 255], 0.25) : mix(base, [255, 255, 255], 0.55);
  const data = ctx.getImageData(0, 0, c.width, c.height);
  const px = data.data;
  for (let i = 0; i < px.length; i += 4) {
    if (!px[i + 3]) continue;
    const t = Math.min(1, Math.max(0, ((px[i] + px[i + 1] + px[i + 2]) / 3 - 90) / 150));
    const rgb = mix(dark, light, t);
    px[i] = rgb[0];
    px[i + 1] = rgb[1];
    px[i + 2] = rgb[2];
  }
  ctx.putImageData(data, 0, 0);
  return c;
}

export async function renderVerseImage(options: VerseImageOptions): Promise<Blob> {
  const format = VERSE_FORMATS[options.format ?? 'quadrado'];
  const width = options.width ?? format.width;
  const height = options.height ?? format.height;
  const story = height > width * 1.3;
  const palette = VERSE_BACKGROUNDS[options.background ?? 'dark'];
  const mark = VERSE_MARKS[options.mark ?? 'dourado'];

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas indisponível neste dispositivo.');

  // fundo
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, palette.bg[0]);
  gradient.addColorStop(1, palette.bg[1]);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);

  // brilho decorativo
  const glow = ctx.createRadialGradient(width * 0.82, height * 0.14, 0, width * 0.82, height * 0.14, width * 0.5);
  glow.addColorStop(0, `${palette.accent}33`);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, width, height);

  // o farol em marca d'água, no canto de baixo, atrás do texto
  if (mark.color !== 'none') {
    try {
      const art = await markCanvas(mark.color === 'accent' ? palette.accent : mark.color, story ? height * 0.34 : height * 0.56);
      ctx.save();
      // no quadrado o farol fica atrás do texto: mais leve, para não atrapalhar a leitura
      ctx.globalAlpha = mark.alpha * (story ? 1 : 0.7);
      ctx.drawImage(art, width - art.width * 0.82, height - art.height - height * (story ? 0.07 : 0.035));
      ctx.restore();
    } catch {
      /* sem a imagem do farol, a imagem sai sem a marca */
    }
  }

  const margin = width * 0.11;
  const maxWidth = width - margin * 2;

  // texto bíblico — reduz a fonte até caber com folga
  const serif = 'Georgia, "Times New Roman", serif';
  let fontSize = Math.round(width * 0.062);
  let lines: string[] = [];
  for (; fontSize > width * 0.026; fontSize -= 2) {
    ctx.font = `${fontSize}px ${serif}`;
    lines = wrap(ctx, `“${options.text}”`, maxWidth);
    if (lines.length * fontSize * 1.42 < (story ? width * 1.05 : height * 0.56)) break;
  }

  const lineHeight = fontSize * 1.42;
  const blockHeight = lines.length * lineHeight;
  let y = (height - blockHeight) / 2 - height * 0.03;

  ctx.fillStyle = palette.fg;
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  for (const line of lines) {
    ctx.fillText(line, margin, y);
    y += lineHeight;
  }

  // filete
  y += lineHeight * 0.35;
  ctx.fillStyle = palette.accent;
  ctx.fillRect(margin, y, width * 0.09, 4);

  // referência
  y += lineHeight * 0.55;
  ctx.font = `600 ${Math.round(width * 0.034)}px system-ui, sans-serif`;
  ctx.fillStyle = palette.accent;
  ctx.fillText(options.reference.toUpperCase(), margin, y);

  if (options.translation) {
    y += width * 0.05;
    ctx.font = `${Math.round(width * 0.024)}px system-ui, sans-serif`;
    ctx.fillStyle = palette.dim;
    ctx.fillText(options.translation, margin, y);
  }

  // assinatura do aplicativo
  ctx.font = `600 ${Math.round(width * 0.023)}px system-ui, sans-serif`;
  ctx.fillStyle = palette.dim;
  ctx.textAlign = 'center';
  ctx.fillText('FAROL DA PALAVRA', width / 2, height - margin * 0.72);

  return await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('Não foi possível gerar a imagem.'))),
      'image/png',
      0.95,
    );
  });
}
