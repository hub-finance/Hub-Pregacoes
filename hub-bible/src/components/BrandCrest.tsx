import { useId } from 'react';

/**
 * O brasão do Farol da Palavra: escudo com o farol sobre a Bíblia aberta e os
 * raios de luz, em traço dourado sobre azul-grafite (pedido do dono, a partir
 * de uma referência de identidade institucional em azul e ouro).
 *
 * O mesmo desenho está em `scripts/generate-icons.mjs`, que gera os ícones do
 * aplicativo; ao mudar um, mude o outro.
 */
interface Props {
  size?: number;
  /** Preenchimento do escudo. "none" deixa só o traço (marca-d'água). */
  fill?: string;
  className?: string;
  title?: string;
}

export function BrandCrest({ size = 40, fill = '#232A39', className, title }: Props) {
  const id = useId().replace(/:/g, '');
  const gold = `url(#crest-gold-${id})`;
  return (
    <svg
      width={size * (120 / 140)}
      height={size}
      viewBox="0 0 120 140"
      className={className}
      role={title ? 'img' : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <defs>
        <linearGradient id={`crest-gold-${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#E9CD8E" />
          <stop offset="1" stopColor="#B8893F" />
        </linearGradient>
      </defs>
      <path d="M60 6 L108 20 V62 C108 96 86 120 60 133 C34 120 12 96 12 62 V20 Z" fill={fill} stroke={gold} strokeWidth="3" />
      <path d="M60 14 L100 26 V62 C100 91 81 112 60 124 C39 112 20 91 20 62 V26 Z" fill="none" stroke={gold} strokeWidth="1.2" opacity=".75" />
      <g stroke={gold} strokeWidth="2.2" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M53 33 L60 25 L67 33 Z" fill={gold} />
        <rect x="54.5" y="33" width="11" height="10" rx="1" />
        <path d="M52 43 H68" />
        <path d="M55 43 L52.5 92 H67.5 L65 43" />
        <path d="M54.2 60 H65.8 M53.4 76 H66.6" />
        <path d="M51 38 L33 31 M51 41 L31 43 M69 38 L87 31 M69 41 L89 43" strokeWidth="1.6" opacity=".9" />
        <path d="M30 98 C40 94 52 95 60 100 C68 95 80 94 90 98 V110 C80 106 68 107 60 112 C52 107 40 106 30 110 Z" />
        <path d="M60 100 V112" />
      </g>
    </svg>
  );
}
