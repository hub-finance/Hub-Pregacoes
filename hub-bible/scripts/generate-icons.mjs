#!/usr/bin/env node
/**
 * Gera os ícones do aplicativo a partir do brasão (escudo com o farol sobre a
 * Bíblia aberta, dourado sobre azul-grafite) — o mesmo desenho de
 * `src/components/BrandCrest.tsx`; ao mudar um, mude o outro.
 *
 * Saída:
 *   public/icons/icon.svg, icon-192.png, icon-512.png, icon-maskable-512.png,
 *   apple-touch-icon.png (PWA);
 *   android/app/src/main/res/mipmap-*\/ic_launcher*.png e a cor de fundo do
 *   ícone adaptável (APK).
 *
 * Os PNG são desenhados pelo Chromium (Playwright), que não é dependência do
 * projeto: rode com NODE_PATH apontando para onde ele está e, se preciso,
 * CHROMIUM com o caminho do navegador.
 *   NODE_PATH=<pasta com playwright> node scripts/generate-icons.mjs
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ICONS = path.join(ROOT, 'public', 'icons');
const RES = path.join(ROOT, 'android', 'app', 'src', 'main', 'res');
const BG_TOP = '#2C3548';
const BG_BOTTOM = '#1B2130';

const crest = (fill) => `
  <defs><linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#E9CD8E"/><stop offset="1" stop-color="#B8893F"/></linearGradient></defs>
  <path d="M60 6 L108 20 V62 C108 96 86 120 60 133 C34 120 12 96 12 62 V20 Z" fill="${fill}" stroke="url(#gold)" stroke-width="3"/>
  <path d="M60 14 L100 26 V62 C100 91 81 112 60 124 C39 112 20 91 20 62 V26 Z" fill="none" stroke="url(#gold)" stroke-width="1.2" opacity=".75"/>
  <g stroke="url(#gold)" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
    <path d="M53 33 L60 25 L67 33 Z" fill="url(#gold)"/><rect x="54.5" y="33" width="11" height="10" rx="1"/><path d="M52 43 H68"/>
    <path d="M55 43 L52.5 92 H67.5 L65 43"/><path d="M54.2 60 H65.8 M53.4 76 H66.6"/>
    <path d="M51 38 L33 31 M51 41 L31 43 M69 38 L87 31 M69 41 L89 43" stroke-width="1.6" opacity=".9"/>
    <path d="M30 98 C40 94 52 95 60 100 C68 95 80 94 90 98 V110 C80 106 68 107 60 112 C52 107 40 106 30 110 Z"/><path d="M60 100 V112"/>
  </g>`;

/**
 * O ícone: o brasão centrado. `scale` é a altura do brasão em relação ao lado
 * (o ícone adaptável do Android corta as bordas, então ali ele é menor);
 * `radius` arredonda o fundo; `bg` false deixa o fundo transparente.
 */
function iconSvg({ scale = 0.74, radius = 0.22, bg = true } = {}) {
  const h = 512 * scale;
  const w = h * (120 / 140);
  const x = (512 - w) / 2;
  const y = (512 - h) / 2;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" role="img" aria-label="Farol da Palavra">
  <defs><linearGradient id="bg" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="${BG_TOP}"/><stop offset="1" stop-color="${BG_BOTTOM}"/></linearGradient></defs>
  ${bg ? `<rect width="512" height="512" rx="${512 * radius}" fill="url(#bg)"/>` : ''}
  <svg x="${x}" y="${y}" width="${w}" height="${h}" viewBox="0 0 120 140">${crest(bg ? '#232A39' : '#232A39')}</svg>
</svg>`;
}

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

async function main() {
  fs.writeFileSync(path.join(ICONS, 'icon.svg'), iconSvg());
  const browser = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const page = await browser.newPage();
  const png = async (svg, size, out) => {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(
      `<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`,
    );
    await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  };
  // PWA
  await png(iconSvg(), 192, path.join(ICONS, 'icon-192.png'));
  await png(iconSvg(), 512, path.join(ICONS, 'icon-512.png'));
  await png(iconSvg({ radius: 0, scale: 0.6 }), 512, path.join(ICONS, 'icon-maskable-512.png'));
  await png(iconSvg({ radius: 0 }), 180, path.join(ICONS, 'apple-touch-icon.png'));
  // Android: ícone comum, redondo e a frente do ícone adaptável (área segura ≈ 66%)
  const sizes = { mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 };
  for (const [dpi, s] of Object.entries(sizes)) {
    const dir = path.join(RES, `mipmap-${dpi}`);
    await png(iconSvg(), s, path.join(dir, 'ic_launcher.png'));
    await png(iconSvg({ radius: 0.5, scale: 0.66 }), s, path.join(dir, 'ic_launcher_round.png'));
    await png(iconSvg({ bg: false, scale: 0.6 }), Math.round(s * 2.25), path.join(dir, 'ic_launcher_foreground.png'));
  }
  fs.writeFileSync(
    path.join(RES, 'values', 'ic_launcher_background.xml'),
    `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${BG_BOTTOM}</color>\n</resources>\n`,
  );
  await browser.close();
  console.log('ícones gerados');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
