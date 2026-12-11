import { useEffect, type RefObject } from 'react';

/**
 * Deslizar o dedo (ou a caneta) para os lados no texto troca de capítulo:
 * para a esquerda, o próximo; para a direita, o anterior. Pedido do dono, que
 * lê no tablet. Os botões "Anterior" e "Próximo" continuam.
 *
 * Só conta um gesto claramente horizontal e rápido, para não atrapalhar o que
 * já existe: rolar a página, tocar no versículo, selecionar texto. O mouse não
 * entra (no computador há as setas do teclado); o gesto que começa rente à
 * borda é ignorado, porque ali o Android usa o "voltar".
 */
const MIN_DISTANCE = 80; // px na horizontal
const MAX_DURATION = 700; // ms
const EDGE = 28; // px rentes à borda da tela

export function useChapterSwipe(
  ref: RefObject<HTMLElement>,
  onPrev: () => void,
  onNext: () => void,
  enabled: boolean,
) {
  useEffect(() => {
    if (!enabled) return;
    // escuta no documento e confere, na hora do toque, se ele começou no texto:
    // o elemento do texto é recriado quando o capítulo carrega
    const el = document;
    let start: { x: number; y: number; t: number } | null = null;

    // eventos de toque, e não de ponteiro: o navegador cancela o ponteiro assim
    // que começa a rolar, e o toque chega ao fim mesmo assim. A caneta do
    // tablet também gera toque; o mouse não.
    const down = (e: TouchEvent) => {
      if (e.touches.length !== 1) {
        start = null; // dois dedos é zoom, não troca de capítulo
        return;
      }
      const reader = ref.current;
      // na leitura contínua os capítulos vizinhos também valem
      const onNeighbor = !!(e.target as Element | null)?.closest?.('.reader-neighbor');
      if (!reader || !(reader.contains(e.target as Node) || onNeighbor)) {
        start = null;
        return;
      }
      const t = e.touches[0];
      if (t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
      // as colunas de comparação rolam para os lados: ali o gesto é delas
      const cols = (e.target as HTMLElement).closest?.('.compare-columns') as HTMLElement | null;
      if (cols && cols.scrollWidth > cols.clientWidth) return;
      start = { x: t.clientX, y: t.clientY, t: e.timeStamp };
    };
    const up = (e: TouchEvent) => {
      const s = start;
      start = null;
      const t = e.changedTouches[0];
      if (!s || !t || e.touches.length) return;
      const dx = t.clientX - s.x;
      const dy = t.clientY - s.y;
      if (Math.abs(dx) < MIN_DISTANCE || Math.abs(dx) < Math.abs(dy) * 2) return;
      if (e.timeStamp - s.t > MAX_DURATION) return;
      // quem está selecionando texto não quer mudar de capítulo
      if (window.getSelection()?.toString()) return;
      if (dx < 0) onNext();
      else onPrev();
    };
    const cancel = () => {
      start = null;
    };
    el.addEventListener('touchstart', down, { passive: true });
    el.addEventListener('touchend', up, { passive: true });
    el.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', down);
      el.removeEventListener('touchend', up);
      el.removeEventListener('touchcancel', cancel);
    };
  }, [ref, onPrev, onNext, enabled]);
}
