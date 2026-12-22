#!/usr/bin/env node
/**
 * Gera os ícones do aplicativo a partir do farol antigo
 * (`scripts/icon-source/farol-antigo.png`): o mesmo desenho, no mesmo
 * formato, só com as cores da identidade nova — o farol, os fachos e as
 * ondas em dourado sobre azul-grafite. Pedido do dono: "o farol antigo, o
 * mesmo, só mudei as cores".
 *
 * Como recolore: o fundo azul do original quase não tem vermelho, e o farol,
 * os fachos e as ondas são claros. O vermelho de cada ponto vira a opacidade
 * e o brilho vira o tom, do dourado escuro ao dourado claro. Assim a janela,
 * a porta e o vão entre as ondas ficam vazados, como no original.
 *
 * Saída:
 *   src/assets/farol-mark.png (o farol sem fundo: menu e painel), e as
 *   variantes -azul, -amarelo, -menta e -lavanda, dos temas que não usam o dourado;
 *   public/icons/icon-192.png, icon-512.png, icon-maskable-512.png,
 *   apple-touch-icon.png (PWA);
 *   android/app/src/main/res/mipmap-*\/ic_launcher*.png e a cor de fundo do
 *   ícone adaptável (APK).
 *
 * Os PNG são desenhados pelo Chromium (Playwright), que não é dependência do
 * projeto: rode com NODE_PATH apontando para onde ele está e, se preciso,
 * CHROMIUM com o caminho do navegador.
 *   NODE_PATH=<pasta com playwright> node scripts/generate-icons.mjs
 *
 * Com `--especial`, gera só os ícones Android da edição limitada (farol
 * branco sobre vermelho-vinho, escolha do dono) em `android/icones-especial/`;
 * o workflow da edição limitada copia essa pasta por cima de `res/`.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE = path.join(ROOT, 'scripts', 'icon-source', 'farol-antigo.png');
const ICONS = path.join(ROOT, 'public', 'icons');
const MARK = path.join(ROOT, 'src', 'assets', 'farol-mark.png');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const ESPECIAL = process.argv.includes('--especial');
const RES_OUT = ESPECIAL ? path.join(ROOT, 'android', 'icones-especial') : RES;
// a edição limitada usa um vinho chapado, sem degradê
const BG_TOP = ESPECIAL ? '#7B0F26' : '#2C3548';
const BG_BOTTOM = ESPECIAL ? '#7B0F26' : '#1B2130';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const b64 = (file) => `data:image/png;base64,${fs.readFileSync(file).toString('base64')}`;
const fromDataUrl = (url) => Buffer.from(url.split(',')[1], 'base64');

async function main() {
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const page = await browser.newPage();
  await page.setContent('<html><body></body></html>');

  // 1) o farol recolorido, sem fundo, no tamanho do original (512)
  const recolor = (src, D, L) => page.evaluate(async ({ src, D, L }) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const W = img.width;
    const H = img.height;
    const c = document.createElement('canvas');
    c.width = W;
    c.height = H;
    const ctx = c.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const data = ctx.getImageData(0, 0, W, H);
    const px = data.data;
    // só o que está dentro do quadrado arredondado azul do original, com
    // folga: a borda clara dos cantos viraria um risco dourado
    const inside = (x, y) => {
      const [x0, y0, x1, y1, r] = [28, 24, 483, 487, 124];
      if (x < x0 || x > x1 || y < y0 || y > y1) return false;
      const cx = Math.min(Math.max(x, x0 + r), x1 - r);
      const cy = Math.min(Math.max(y, y0 + r), y1 - r);
      return Math.hypot(x - cx, y - cy) <= r;
    };
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        const i = (y * W + x) * 4;
        const [r, g, b] = [px[i], px[i + 1], px[i + 2]];
        const a = inside(x, y) ? Math.max(0, Math.min(1, (r - 12) / 200)) : 0;
        const t = Math.max(0, Math.min(1, ((r + g + b) / 3 - 60) / 180));
        for (let k = 0; k < 3; k++) px[i + k] = Math.round(D[k] + (L[k] - D[k]) * t);
        px[i + 3] = Math.round(255 * a);
      }
    }
    ctx.putImageData(data, 0, 0);
    return c.toDataURL('image/png');
  }, { src, D, L });
  // dourado escuro → dourado claro: a cor da marca
  const markFull = ESPECIAL
    ? await recolor(b64(SOURCE), [226, 222, 222], [255, 255, 255])
    : await recolor(b64(SOURCE), [184, 137, 63], [247, 230, 182]);

  // 2) a marca para o menu e o painel: recortada em volta do desenho
  const crop = (src) => page.evaluate(async (src) => {
    const img = new Image();
    img.src = src;
    await img.decode();
    const [x, y, w, h] = [34, 56, 448, 402];
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    c.getContext('2d').drawImage(img, x, y, w, h, 0, 0, w, h);
    return c.toDataURL('image/png');
  }, src);
  if (!ESPECIAL) {
  fs.mkdirSync(path.dirname(MARK), { recursive: true });
  fs.writeFileSync(MARK, fromDataUrl(await crop(markFull)));
  // nos temas pretos o dourado vira marrom sobre o preto (o dono não gostou):
  // o farol acompanha o destaque do tema — azul no Preto, amarelo no Preto e amarelo
  for (const [name, D, L] of [
    ['azul', [74, 112, 178], [206, 224, 252]],
    ['amarelo', [226, 168, 0], [255, 230, 120]],
    ['menta', [32, 168, 112], [178, 245, 214]],
    ['lavanda', [128, 124, 176], [232, 231, 246]],
  ]) {
    fs.writeFileSync(MARK.replace('.png', `-${name}.png`), fromDataUrl(await crop(await recolor(b64(SOURCE), D, L))));
  }
  }

  /**
   * O ícone: o quadrado arredondado do original, agora em grafite, com o
   * farol na mesma posição. `scale` encolhe o farol (o ícone adaptável do
   * Android e o maskable cortam as bordas); `radius` arredonda o fundo;
   * `bg` false deixa o fundo transparente.
   */
  const icon = (size, { scale = 1, radius = 0.22, bg = true } = {}) =>
    page.evaluate(
      async ({ src, size, scale, radius, bg, top, bottom }) => {
        const img = new Image();
        img.src = src;
        await img.decode();
        const c = document.createElement('canvas');
        c.width = size;
        c.height = size;
        const ctx = c.getContext('2d');
        if (bg) {
          const g = ctx.createLinearGradient(0, 0, size * 0.35, size);
          g.addColorStop(0, top);
          g.addColorStop(1, bottom);
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.roundRect(0, 0, size, size, size * radius);
          ctx.fill();
        }
        // no original o quadrado azul vai de (20,16) a (491,495): ele passa
        // a ocupar o ícone todo, e o farol acompanha
        const k = (size / 472) * scale;
        const cx = 255.5;
        const cy = 255.5;
        ctx.imageSmoothingQuality = 'high';
        ctx.setTransform(k, 0, 0, k, size / 2 - cx * k, size / 2 - cy * k);
        ctx.drawImage(img, 0, 0);
        return c.toDataURL('image/png');
      },
      { src: markFull, size, scale, radius, bg, top: BG_TOP, bottom: BG_BOTTOM },
    );
  const write = async (file, size, opts) => fs.writeFileSync(file, fromDataUrl(await icon(size, opts)));


  // PWA
  if (!ESPECIAL) {
  await write(path.join(ICONS, 'icon-192.png'), 192);
  await write(path.join(ICONS, 'icon-512.png'), 512);
  await write(path.join(ICONS, 'icon-maskable-512.png'), 512, { radius: 0, scale: 0.8 });
  await write(path.join(ICONS, 'apple-touch-icon.png'), 180, { radius: 0 });
  }
  // Android: ícone comum, redondo e a frente do ícone adaptável (área segura ≈ 66%)
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [dpi, s] of Object.entries(sizes)) {
    const dir = path.join(RES_OUT, `mipmap-${dpi}`);
    fs.mkdirSync(dir, { recursive: true });
    await write(path.join(dir, 'ic_launcher.png'), s);
    await write(path.join(dir, 'ic_launcher_round.png'), s, { radius: 0.5, scale: 0.86 });
    await write(path.join(dir, 'ic_launcher_foreground.png'), Math.round(s * 2.25), { bg: false, scale: 0.66 });
  }
  fs.writeFileSync(
    (fs.mkdirSync(path.join(RES_OUT, 'values'), { recursive: true }), path.join(RES_OUT, 'values', 'ic_launcher_background.xml')),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG_BOTTOM}</color>\n</resources>\n`,
  );
  await browser.close();
  console.log('ícones gerados');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
