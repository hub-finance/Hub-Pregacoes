import markUrl from '../assets/farol-mark.png';
import markAzulUrl from '../assets/farol-mark-azul.png';
import markAmareloUrl from '../assets/farol-mark-amarelo.png';
import markMentaUrl from '../assets/farol-mark-menta.png';
import markLavandaUrl from '../assets/farol-mark-lavanda.png';
import { useSettings } from '../core/settings/SettingsContext';

/**
 * A marca do Farol da Palavra: o farol antigo, o mesmo desenho, só com as
 * cores da identidade nova (dourado sobre azul-grafite). Pedido do dono.
 *
 * A imagem sai de `scripts/generate-icons.mjs`, que recolore o original e
 * gera também os ícones do aplicativo.
 *
 * Nos temas pretos o dourado parecia marrom sobre o preto (o dono não gostou):
 * ali o farol acompanha o destaque do tema — azul no Preto, amarelo no Preto e
 * amarelo.
 */
interface Props {
  /** Altura em px. */
  size?: number;
  className?: string;
  title?: string;
}

// proporção do recorte gerado (448 × 402)
const RATIO = 448 / 402;

const MARK_BY_THEME: Record<string, string> = { preto: markAzulUrl, ministerial: markAzulUrl, estudo: markAzulUrl, amarelo: markAmareloUrl, bordo: markAmareloUrl, grafite: markMentaUrl, indigo: markLavandaUrl };

export function BrandCrest({ size = 40, className, title }: Props) {
  const { resolvedTheme } = useSettings();
  return (
    <img
      src={MARK_BY_THEME[resolvedTheme] ?? markUrl}
      width={Math.round(size * RATIO)}
      height={size}
      className={className}
      alt={title ?? ''}
      aria-hidden={title ? undefined : true}
      draggable={false}
    />
  );
}
