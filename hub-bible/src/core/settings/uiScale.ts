/**
 * Tamanho geral da tela.
 *
 * Aumenta tudo de uma vez — menus, botões, textos e ícones — do mesmo jeito
 * que o "Tamanho da exibição" do Android: a janela de layout fica mais
 * estreita e o navegador a amplia para ocupar a tela. Assim as medidas
 * presas à tela (vh, vw, os pontos de quebra do layout) continuam coerentes,
 * o que `zoom` no CSS não garante.
 *
 * Funciona no Chrome do celular e do tablet e no aplicativo. No computador o
 * navegador ignora essa instrução; lá vale o zoom do próprio navegador.
 */

const BASE = 'width=device-width, initial-scale=1, viewport-fit=cover, maximum-scale=5';

let current = 1;
let listening = false;

function render(): void {
  const meta = document.querySelector('meta[name="viewport"]');
  if (!meta) return;
  if (current === 1) {
    meta.setAttribute('content', BASE);
    return;
  }
  // screen.width acompanha a rotação no Android; com a janela mais estreita,
  // o navegador amplia na proporção pedida
  const width = Math.max(240, Math.round(screen.width / current));
  meta.setAttribute(
    'content',
    `width=${width}, initial-scale=${current}, viewport-fit=cover, maximum-scale=${Math.max(5, current)}`,
  );
}

export function applyUiScale(scale: number): void {
  current = Number.isFinite(scale) && scale >= 0.8 && scale <= 1.6 ? scale : 1;
  render();
  if (!listening && typeof window !== 'undefined') {
    listening = true;
    // ao girar o aparelho, a largura muda e a conta precisa ser refeita
    screen.orientation?.addEventListener?.('change', () => setTimeout(render, 150));
    window.addEventListener('orientationchange', () => setTimeout(render, 150));
  }
}

/** O navegador aplica o ajuste? Telas de toque sim; o computador, não. */
export function uiScaleSupported(): boolean {
  return typeof matchMedia !== 'undefined' && matchMedia('(pointer: coarse)').matches;
}
