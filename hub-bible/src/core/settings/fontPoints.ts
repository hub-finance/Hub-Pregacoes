/**
 * Tamanho da letra da Bíblia em pontos, como no Word (10, 11, 12…), em vez
 * de porcentagem (pedido do dono). Por baixo continua guardado como escala
 * (`fontScale`), para não mudar nada de quem já ajustou: a escala 1 é a
 * letra de 1,075rem (17,2px), que dá 13 pontos.
 */
const BASE_PX = 17.2;
const PX_PER_PT = 4 / 3;

export const FONT_POINTS_MIN = 10;
export const FONT_POINTS_MAX = 24;

export const scaleToPoints = (scale: number): number =>
  Math.min(FONT_POINTS_MAX, Math.max(FONT_POINTS_MIN, Math.round((scale * BASE_PX) / PX_PER_PT)));

export const pointsToScale = (points: number): number => Number(((points * PX_PER_PT) / BASE_PX).toFixed(3));
