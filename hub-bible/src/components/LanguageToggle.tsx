import { useSettings } from '../core/settings/SettingsContext';
import type { Lang } from '../core/i18n';

/**
 * Bandeiras desenhadas em SVG, e não emoji: o emoji de bandeira não aparece
 * em todo aparelho (no Windows vira "BR"/"US"), e o desenho fica igual em
 * todos os temas.
 */
export function FlagIcon({ lang, size = 22 }: { lang: Lang; size?: number }) {
  const w = Math.round(size * 1.45);
  if (lang === 'pt') {
    return (
      <svg width={w} height={size} viewBox="0 0 29 20" aria-hidden="true" className="flag-ico">
        <rect width="29" height="20" rx="2.5" fill="#009b3a" />
        <path d="M14.5 2.6 26 10 14.5 17.4 3 10z" fill="#fedf00" />
        <circle cx="14.5" cy="10" r="4.6" fill="#002776" />
        <path d="M10.1 8.9c2.9-.5 6.2.1 8.7 1.7" stroke="#fff" strokeWidth="1" fill="none" />
      </svg>
    );
  }
  const stripes = [];
  for (let i = 0; i < 7; i++) {
    stripes.push(<rect key={i} y={(i * 20) / 6.5} width="29" height={20 / 13} fill="#b22234" />);
  }
  return (
    <svg width={w} height={size} viewBox="0 0 29 20" aria-hidden="true" className="flag-ico">
      <defs>
        <clipPath id="flag-us-clip">
          <rect width="29" height="20" rx="2.5" />
        </clipPath>
      </defs>
      <g clipPath="url(#flag-us-clip)">
        <rect width="29" height="20" fill="#fff" />
        {stripes}
        <rect width="12.4" height={(20 / 13) * 7} fill="#3c3b6e" />
        {[1.7, 4.1, 6.5, 8.9].map((y, r) =>
          [1.8, 4.6, 7.4, 10.2].map((x) => (
            <circle key={`${r}-${x}`} cx={r % 2 ? x + 1.2 : x} cy={y} r="0.55" fill="#fff" />
          )),
        )}
      </g>
    </svg>
  );
}

/**
 * As duas bandeiras lado a lado: um toque troca o idioma de todo o app.
 * A Bíblia escolhida não muda — o idioma é só o da interface.
 */
export function LanguageToggle({ className = '' }: { className?: string }) {
  const { settings, update } = useSettings();
  const lang: Lang = settings.language ?? 'pt';
  const options: { value: Lang; label: string }[] = [
    { value: 'pt', label: 'Português' },
    { value: 'en', label: 'English' },
  ];
  return (
    <div className={`lang-toggle ${className}`} role="radiogroup" aria-label="Idioma / Language">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={lang === o.value}
          aria-label={o.label}
          title={o.label}
          className={`lang-flag${lang === o.value ? ' on' : ''}`}
          onClick={() => lang !== o.value && update({ language: o.value })}
        >
          <FlagIcon lang={o.value} />
        </button>
      ))}
    </div>
  );
}
