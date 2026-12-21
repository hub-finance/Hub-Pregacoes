import { Sheet } from '../../components/Sheet';
import { FONT_POINTS_MAX, FONT_POINTS_MIN, pointsToScale, scaleToPoints } from '../../core/settings/fontPoints';
import { Icon, type IconName } from '../../components/Icon';
import { RangeInput, SelectInput } from '../../components/ui';
import { SPECIAL_EDITION } from '../../core/edition';
import { MEASURE_PRESETS, READER_FONT_OPTIONS, READER_STYLE_OPTIONS, useSettings, type ReaderFont, type ReaderStyle, type ThemeChoice } from '../../core/settings/SettingsContext';
import { t as tr } from '../../core/i18n';

/** Ajustes de leitura (seção 6): fonte, espaçamento, largura, tema e layout. */
export function ReaderSettingsSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { settings, update } = useSettings();

  const themes: Array<{ id: ThemeChoice; label: string; icon: IconName }> = [
    { id: 'estudo', label: 'Estudo', icon: 'sun' as const },
    { id: 'classico', label: 'Clássico', icon: 'sun' as const },
    { id: 'sepia', label: 'Sépia', icon: 'sepia' as const },
    { id: 'ministerial', label: 'Ministerial', icon: 'moon' as const },
    { id: 'marinho', label: 'Marinho e ouro', icon: 'sun' as const },
    { id: 'bordo', label: 'Vinho e mel', icon: 'sun' as const },
    { id: 'indigo', label: 'Índigo noturno', icon: 'moon' as const },
    { id: 'grafite', label: 'Grafite e menta', icon: 'moon' as const },
    { id: 'preto', label: 'Preto', icon: 'moon' as const },
    { id: 'amarelo', label: 'Preto e amarelo', icon: 'moon' as const },
    { id: 'institucional', label: 'Institucional', icon: 'sun' as const },
    ...(SPECIAL_EDITION ? [{ id: 'petroleo' as const, label: 'Petróleo e ouro', icon: 'sun' as const }] : []),
    { id: 'system', label: 'Sistema', icon: 'settings' as const },
  ];

  return (
    <Sheet open={open} title={tr("Leitura")} onClose={onClose}>
      <div>
        <p className="section-title" style={{ marginBottom: 'var(--sp-2)' }}>
          {tr("Tema")}
        </p>
        <div className="grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)', gap: 'var(--sp-2)' }}>
          {themes.map((t) => (
            <button
              key={t.id}
              className={`quick${settings.theme === t.id ? ' active' : ''}`}
              style={{
                minHeight: 74,
                borderColor: settings.theme === t.id ? 'var(--accent)' : undefined,
                background: settings.theme === t.id ? 'var(--accent-soft)' : undefined,
              }}
              onClick={() => update({ theme: t.id })}
            >
              <span className="ico">
                <Icon name={t.icon} size={22} />
              </span>
              <span>{tr(t.label)}</span>
            </button>
          ))}
        </div>
      </div>

      <RangeInput
        label={tr("Tamanho da fonte")}
        value={scaleToPoints(settings.fontScale)}
        min={FONT_POINTS_MIN}
        max={FONT_POINTS_MAX}
        step={1}
        suffix=" pt"
        onChange={(v) => update({ fontScale: pointsToScale(v) })}
      />
      <RangeInput
        label={tr("Espaçamento entre linhas")}
        value={settings.leading}
        min={1.4}
        max={2.4}
        step={0.05}
        onChange={(v) => update({ leading: v })}
      />
      <div className="field">
        <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-2)' }}>
          {tr("Largura do texto")}
        </span>
        <div className="row row-wrap" style={{ gap: 'var(--sp-2)' }}>
          {MEASURE_PRESETS.map((preset) => (
            <button
              key={preset.value}
              className={`chip${settings.measure === preset.value ? ' active' : ''}`}
              onClick={() => update({ measure: preset.value })}
            >
              {tr(preset.label)}
            </button>
          ))}
        </div>
      </div>
      <RangeInput
        label={tr("Ajuste fino da largura")}
        value={settings.measure}
        min={28}
        max={100}
        step={1}
        suffix="rem"
        onChange={(v) => update({ measure: v })}
      />

      <SelectInput
        label={tr("Estilo do texto bíblico")}
        value={settings.readerStyle ?? 'tema'}
        onChange={(v) =>
          update(
            // com o estilo vem a letra do assistente; dá para trocar logo abaixo
            v !== 'tema' && (settings.readerStyle ?? 'tema') === 'tema'
              ? { readerStyle: v as ReaderStyle, readerFont: 'source' }
              : { readerStyle: v as ReaderStyle },
          )
        }
        options={READER_STYLE_OPTIONS}
      />
      <SelectInput
        label={tr("Tipo de letra")}
        value={settings.readerFont}
        onChange={(v) => update({ readerFont: v as ReaderFont })}
        options={READER_FONT_OPTIONS}
      />
      <SelectInput
        label={tr("Disposição dos versículos")}
        value={settings.verseLayout}
        onChange={(v) => update({ verseLayout: v as 'paragraph' | 'lines' })}
        options={[
          { value: 'paragraph', label: 'Texto corrido (parágrafo)' },
          { value: 'lines', label: 'Um versículo por linha' },
        ]}
      />
      <SelectInput
        label={tr("Alinhamento do texto")}
        value={settings.textAlign}
        onChange={(v) => update({ textAlign: v as 'left' | 'justify' })}
        options={[
          { value: 'left', label: 'À esquerda (margem irregular)' },
          { value: 'justify', label: 'Justificado' },
        ]}
      />
      <SelectInput
        label={tr("Capitular do capítulo")}
        value={settings.dropCap ? 'on' : 'off'}
        onChange={(v) => update({ dropCap: v === 'on' })}
        options={[
          { value: 'on', label: 'Número grande abrindo o texto' },
          { value: 'off', label: 'Sem capitular' },
        ]}
      />
      <SelectInput
        label={tr("Leitura imersiva")}
        value={settings.immersiveReading ? 'on' : 'off'}
        onChange={(v) => update({ immersiveReading: v === 'on' })}
        options={[
          { value: 'on', label: 'Só o texto — as barras voltam a um toque' },
          { value: 'off', label: 'Barras sempre à vista' },
        ]}
      />
      <SelectInput
        label={tr("Trocar de capítulo deslizando")}
        value={settings.swipeChapters === false ? 'off' : 'on'}
        onChange={(v) => update({ swipeChapters: v === 'on' })}
        options={[
          { value: 'on', label: 'Ligado — deslize o dedo ou a caneta para os lados' },
          { value: 'off', label: 'Desligado — só pelos botões' },
        ]}
      />
      <SelectInput
        label={tr("Leitura contínua")}
        value={settings.continuousReading ? 'on' : 'off'}
        onChange={(v) => update({ continuousReading: v === 'on' })}
        options={[
          { value: 'on', label: 'Ligada — role e o próximo capítulo vem em seguida' },
          { value: 'off', label: 'Desligada — um capítulo por vez' },
        ]}
      />
      <SelectInput
        label={tr("Contraste")}
        value={settings.contrast}
        onChange={(v) => update({ contrast: v as 'normal' | 'high' })}
        options={[
          { value: 'normal', label: 'Normal' },
          { value: 'high', label: 'Alto contraste' },
        ]}
      />
    </Sheet>
  );
}
