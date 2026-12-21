/**
 * Gera `public/manual.html`, o manual em página única, a partir dos mesmos
 * tópicos da Ajuda (`src/features/help/topics.ts`).
 *
 * Antes o manual era escrito à mão e ficou meses atrás da Ajuda. Agora roda a
 * cada `npm run build`: mudou a Ajuda, mudou o manual. Usa sempre a edição
 * completa, que é a do site.
 *
 * Uso: node scripts/build-manual.mjs
 */
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = join(root, 'public/manual.html');
const outEn = join(root, 'public/manual-en.html');

const load = async (entry) => {
const bundled = await build({
  entryPoints: [join(root, entry)],
  bundle: true,
  write: false,
  format: 'esm',
  platform: 'neutral',
  define: { __HUB_EDITION__: '"completa"', __HUB_BUILD__: '"0"', __HUB_SPECIAL__: 'false', __HUB_OWNER__: '""' },
  logLevel: 'silent',
});
const code = bundled.outputFiles[0].text;
return import(`data:text/javascript;base64,${Buffer.from(code).toString('base64')}`);
};
const { TOPICS } = await load('src/features/help/topics.ts');
// a mesma página em inglês, para quem usa o app com a bandeira dos EUA
const { TOPICS_EN } = await load('src/features/help/topics-en.ts');

const esc = (t) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const slug = (t) =>
  t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// o estilo do manual continua o mesmo: é lido do arquivo atual
const current = readFileSync(out, 'utf8');
const style = current.slice(current.indexOf('<style>'), current.indexOf('</style>') + '</style>'.length);

const step = (s) =>
  typeof s === 'string'
    ? `<li>${esc(s)}</li>`
    : `<li>${esc(s.text)} <a class="no-print" href="./index.html#${esc(s.to)}">${esc(s.label)} →</a></li>`;

const render = (topics, L) => {
const sections = topics.map((t, i) => `
<section id="${slug(t.title)}">
  <h2><span class="num">${i + 1}</span>${esc(t.title)}</h2>
  <ol class="steps">
    ${t.steps.map(step).join('\n    ')}
  </ol>
</section>`).join('\n');

return `<!doctype html>
<html lang="${L.lang}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${L.name} — ${L.title}</title>
<meta name="description" content="${L.desc}" />
<!-- Gerado por scripts/build-manual.mjs a partir de src/features/help/topics.ts. Não edite à mão. -->
${style}
</head>
<body>
<div class="wrap">

<div class="back-bar no-print">
  <a href="./index.html#/ajuda">${L.back}</a>
</div>

<header class="cover">
  <div class="brand">
    <div class="brand-mark">FP</div>
    <div>
      <div class="brand-name">${L.name}</div>
      <div class="brand-sub">${L.sub}</div>
    </div>
  </div>
  <h1>${L.title}</h1>
  <p class="lead">
    ${L.lead}
  </p>
</header>

<nav class="toc">
  <h2>${L.toc}</h2>
  <ol>
    ${topics.map((t) => `<li><a href="#${slug(t.title)}">${esc(t.title)}</a></li>`).join('\n    ')}
  </ol>
</nav>
${sections}

<footer>
  ${L.footer}
</footer>

</div>
</body>
</html>
`;
};

const PT = {
  lang: 'pt-BR', name: 'Farol da Palavra', title: 'Manual de uso', sub: 'Bíblia e ministério',
  desc: 'Manual completo do Farol da Palavra: o mesmo conteúdo da Ajuda do aplicativo, em uma página.',
  back: '← Voltar ao aplicativo', toc: 'Neste manual',
  lead: `Tudo o que o aplicativo faz, explicado passo a passo — o mesmo conteúdo da Ajuda.
    Guarde, imprima ou envie para quem for usar o Farol da Palavra com você.`,
  footer: `<p>
    <strong>Farol da Palavra</strong> — Bíblia e ministério. Aplicativo instalável, sem cadastro e sem
    servidor: seus dados ficam no seu aparelho.
  </p>
  <p class="no-print">
    Para guardar em PDF: use a opção <strong>Imprimir</strong> do navegador e escolha
    “Salvar como PDF”.
  </p>`,
};
const EN = {
  lang: 'en', name: 'Lighthouse of the Word', title: 'User guide', sub: 'Bible and ministry',
  desc: 'The complete Lighthouse of the Word guide: the same content as the in-app Help, on one page.',
  back: '← Back to the app', toc: 'In this guide',
  lead: `Everything the app does, explained step by step — the same content as the Help screen.
    Keep it, print it or send it to whoever will use Lighthouse of the Word with you.`,
  footer: `<p>
    <strong>Lighthouse of the Word</strong> — Bible and ministry. An installable app, with no sign-up required:
    your data stays on your device.
  </p>
  <p class="no-print">
    To keep it as a PDF: use your browser's <strong>Print</strong> option and choose
    “Save as PDF”.
  </p>`,
};
writeFileSync(out, render(TOPICS, PT));
writeFileSync(outEn, render(TOPICS_EN, EN));
console.log(`manual.html e manual-en.html: ${TOPICS.length} tópicos, ${TOPICS.reduce((n, t) => n + t.steps.length, 0)} passos`);
