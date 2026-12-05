import markUrl from '../assets/farol-mark.png';

/**
 * A marca do Farol da Palavra: o farol antigo, o mesmo desenho, só com as
 * cores da identidade nova (dourado sobre azul-grafite). Pedido do dono.
 *
 * A imagem sai de `scripts/generate-icons.mjs`, que recolore o original e
 * gera também os ícones do aplicativo.
 */
interface Props {
  /** Altura em px. */
  size?: number;
  className?: string;
  title?: string;
}

// proporção do recorte gerado (452 × 434)
const RATIO = 452 / 434;

export function BrandCrest({ size = 40, className, title }: Props) {
  return (
    <img
      src={markUrl}
      width={Math.round(size * RATIO)}
      height={size}
      className={className}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      draggable={false}
    />
  );
}
