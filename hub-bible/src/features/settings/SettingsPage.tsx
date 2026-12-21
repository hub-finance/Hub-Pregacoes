import { Link } from 'react-router-dom';
import { FONT_POINTS_MAX, FONT_POINTS_MIN, pointsToScale, scaleToPoints } from '../../core/settings/fontPoints';
import { useState } from 'react';
import { Icon } from '../../components/Icon';
import { TranslationManager } from './TranslationManager';
import { Sheet } from '../../components/Sheet';
import {
  ConfirmDialog,
  PageHeader,
  RangeInput,
  SelectInput,
  TextInput,
  Toggle,
} from '../../components/ui';
import { useToast } from '../../components/Toast';
import { useAsync } from '../../hooks';
import { LanguageToggle } from '../../components/LanguageToggle';
import { t as tr } from '../../core/i18n';
import { DEFAULT_SETTINGS, READER_FONT_OPTIONS, READER_STYLE_OPTIONS, useSettings, type ReaderFont, type ReaderStyle, type ThemeChoice } from '../../core/settings/SettingsContext';
import { BackupPanel } from './BackupPanel';
import { clearScriptureCache, clearUserData } from '../../core/db/db';
import { loadAvailableTranslations } from '../../core/bible/repository';
import { SyncPanel } from './SyncPanel';
import { AiConfigPanel } from './AiConfigPanel';
import { slugify } from '../../core/categories';
import { APP_VERSION, OWNER_NAME, SPECIAL_EDITION } from '../../core/edition';

/**
 * A versão que a tela mostra. O número depois do ponto é a compilação — o mesmo
 * do APK —, para que dê para olhar para o aparelho e saber se a atualização
 * entrou, em vez de deduzir pela tela.
 */

/** Configurações — aparência, traduções, backup, privacidade e sobre. */
export default function SettingsPage() {
  const { settings, update, reset, categories } = useSettings();
  const { notify } = useToast();
  const translations = useAsync(() => loadAvailableTranslations(), []);

  const [confirmWipe, setConfirmWipe] = useState(false);
  const [categorySheet, setCategorySheet] = useState(false);
  const [newCategory, setNewCategory] = useState('');
  const [newColor, setNewColor] = useState('#8a6a2f');

  const options = (translations.data ?? []).map((t) => ({ value: t.id, label: `${t.name} (${t.abbrev})` }));

  return (
    <div className="page">
      <PageHeader title={tr("Configurações")} lead={tr("Ajuste o aplicativo ao seu jeito de ler e ministrar.")} />

      {/* ------------------------------ idioma ------------------------------ */}
      <section className="section" style={{ marginTop: 0 }}>
        <div className="section-head">
          <h2 className="section-title">{tr("Idioma · Language")}</h2>
        </div>
        <div className="card stack">
          <div className="row" style={{ gap: 'var(--sp-3)', flexWrap: 'wrap' }}>
            <LanguageToggle className="lang-toggle-lg" />
            <span className="small dim" style={{ flex: '1 1 14rem' }}>
              {tr('Toque na bandeira para trocar o idioma do aplicativo. A Bíblia escolhida não muda: você pode ler a King James com o app em português, ou a Almeida com o app em inglês.')}
            </span>
          </div>
        </div>
      </section>

      {/* ------------------------------ perfil ------------------------------ */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Perfil")}</h2>
        </div>
        <div className="card stack">
          <TextInput
            label={tr("Como devemos chamar você?")}
            value={settings.userName}
            onChange={(userName) => update({ userName })}
            placeholder={tr("Pr. João")}
          />
          <p className="small dim">
            {tr("Usado apenas na saudação da tela inicial. Nada é enviado para fora do dispositivo.")}
          </p>
        </div>
      </section>

      {/* ---------------------------- aparência ---------------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Aparência e leitura")}</h2>
        </div>
        <div className="card stack">
          <SelectInput
            label={tr("Tema")}
            value={settings.theme}
            onChange={(theme) => update({ theme: theme as ThemeChoice })}
            options={[
              { value: 'system', label: 'Seguir o sistema' },
              { value: 'estudo', label: 'Estudo (preto, azul-marinho e cinza)' },
              { value: 'classico', label: 'Clássico (branco, como a Bíblia impressa)' },
              { value: 'sepia', label: 'Sépia' },
              { value: 'ministerial', label: 'Ministerial (azul-marinho)' },
              { value: 'institucional', label: 'Institucional (claro com menu azul)' },
              { value: 'marinho', label: 'Marinho e ouro' },
              { value: 'bordo', label: 'Vinho e mel (cinza, vinho e amarelo mel)' },
              { value: 'indigo', label: 'Índigo noturno (índigo, lavanda e coral)' },
              { value: 'grafite', label: 'Grafite e menta (grafite, aço e verde menta)' },
              { value: 'preto', label: 'Preto (leitura à noite, com relevo)' },
              { value: 'amarelo', label: 'Preto e amarelo' },
              ...(SPECIAL_EDITION ? [{ value: 'petroleo', label: 'Petróleo e ouro (edição limitada)' }] : []),
            ]}
          />
          <Toggle
            label={tr("Alto contraste")}
            description={tr("Aumenta o contraste do texto e das bordas.")}
            checked={settings.contrast === 'high'}
            onChange={(on) => update({ contrast: on ? 'high' : 'normal' })}
          />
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
            onChange={(leading) => update({ leading })}
          />
          <RangeInput
            label={tr("Largura do texto")}
            value={settings.measure}
            min={28}
            max={100}
            step={1}
            suffix="rem"
            onChange={(measure) => update({ measure })}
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
            label={tr("Tipo de letra na leitura")}
            value={settings.readerFont}
            onChange={(v) => update({ readerFont: v as ReaderFont })}
            options={READER_FONT_OPTIONS}
          />
          <SelectInput
            label={tr("Tipo de letra no Assistente bíblico")}
            value={settings.assistantFont}
            onChange={(v) => update({ assistantFont: v as ReaderFont })}
            options={READER_FONT_OPTIONS}
          />
          <RangeInput
            label={tr("Tamanho da letra no Assistente bíblico e na aba Estudar")}
            value={Math.round((settings.assistantScale ?? 1) * 100)}
            min={85}
            max={160}
            step={5}
            suffix="%"
            onChange={(v) => update({ assistantScale: v / 100 })}
          />
          <SelectInput
            label={tr("Disposição dos versículos")}
            value={settings.verseLayout}
            onChange={(v) => update({ verseLayout: v as 'paragraph' | 'lines' })}
            options={[
              { value: 'paragraph', label: 'Texto corrido' },
              { value: 'lines', label: 'Um por linha' },
            ]}
          />
          <SelectInput
            label={tr("Alinhamento do texto")}
            value={settings.textAlign}
            onChange={(v) => update({ textAlign: v as 'left' | 'justify' })}
            options={[
              { value: 'left', label: 'À esquerda' },
              { value: 'justify', label: 'Justificado' },
            ]}
          />
          <SelectInput
            label={tr("Capitular do capítulo")}
            value={settings.dropCap ? 'on' : 'off'}
            onChange={(v) => update({ dropCap: v === 'on' })}
            options={[
              { value: 'on', label: 'Ativada' },
              { value: 'off', label: 'Desativada' },
            ]}
          />
          <div className="reader" style={{ padding: 0, margin: 0 }}>
            <p style={{ margin: 0 }}>
              <span className="verse-num">5</span>
              {tr("Eu sou a videira; vós sois as varas. Quem permanece em mim e eu nele, esse dá muito fruto.")}
            </p>
          </div>
        </div>
      </section>

      {/* ---------------------------- traduções ---------------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Traduções")}</h2>
        </div>
        <div className="card stack">
          <SelectInput
            label={tr("Tradução padrão")}
            value={settings.defaultTranslation}
            onChange={(defaultTranslation) => update({ defaultTranslation })}
            options={options.length ? options : [{ value: settings.defaultTranslation, label: 'Carregando…' }]}
          />
          <SelectInput
            label={tr("Disposição da comparação")}
            value={settings.compareLayout}
            onChange={(v) => update({ compareLayout: v as 'stacked' | 'columns' })}
            options={[
              { value: 'stacked', label: 'Empilhada' },
              { value: 'columns', label: 'Colunas' },
            ]}
          />
        </div>
        <div style={{ marginTop: 'var(--sp-3)' }}>
          <TranslationManager />
        </div>
      </section>

      {/* --------------------------- categorias ---------------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Categorias de marcação")}</h2>
          <button className="btn btn-sm" onClick={() => setCategorySheet(true)}>
            {tr("Nova categoria")}
          </button>
        </div>
        <div className="card">
          <div className="row row-wrap">
            {categories.map((c) => (
              <span key={c.id} className="chip">
                <span className="chip-dot" style={{ background: c.color }} aria-hidden="true" />
                {tr(c.label)}
                {settings.customCategories.some((x) => x.id === c.id) && (
                  <button
                    aria-label={`Remover ${c.label}`}
                    onClick={() =>
                      update({ customCategories: settings.customCategories.filter((x) => x.id !== c.id) })
                    }
                  >
                    <Icon name="close" size={14} />
                  </button>
                )}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ----------------------- backup e privacidade ----------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Backup e privacidade")}</h2>
        </div>
        <div className="card stack">
          <p className="small muted">
            {tr("Suas anotações, sermões e estudos ficam neste dispositivo, em banco local. Sem entrar numa conta em Sincronização, nada é enviado para servidores — e a cópia de segurança é a sua rede.")}
          </p>
          <BackupPanel />
          <div className="row row-wrap">
            <button
              className="btn btn-ghost"
              onClick={async () => {
                await clearScriptureCache();
                notify(tr("Texto bíblico local removido. Ele será baixado novamente quando necessário."));
              }}
            >
              {tr("Limpar texto bíblico baixado")}
            </button>
            <button className="btn btn-danger" onClick={() => setConfirmWipe(true)}>
              {tr("Excluir todos os meus dados")}
            </button>
          </div>
        </div>
      </section>

      {/* --------------------------- estudo guiado ----------------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("IA — chaves de API (ChatGPT, Claude, Gemini)")}</h2>
        </div>
        <div className="card stack">
          <AiConfigPanel />
        </div>
      </section>

      {/* ----------------------- sincronização ----------------------- */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Sincronização")}</h2>
        </div>
        <div className="card stack">
          <SyncPanel />
        </div>
      </section>

      {/* ------------------------------ sobre ------------------------------ */}
      <section className="section">
        <div className="section-head">
          <h2 className="section-title">{tr("Sobre")}</h2>
        </div>
        <div className="card stack">
          <div className="row">
            <span style={{ flex: 1 }}>{tr("Farol da Palavra")}</span>
            <span className="badge">v{APP_VERSION}</span>
          </div>
          {SPECIAL_EDITION && (
            <p className="small" style={{ margin: 0 }}>
              <b>{tr('Edição limitada')}</b>{OWNER_NAME ? ` — ${OWNER_NAME}` : ''}
            </p>
          )}
          <Link className="btn btn-sm" to="/novidades" style={{ alignSelf: 'flex-start' }}>
            {tr("Novidades — o que mudou")}
          </Link>
          <p className="small muted">
            {tr("Bíblia, estudo, devocional e sermões em um só lugar. Antes se chamava Hub Bible. Funciona offline e pode ser instalado na tela inicial do seu tablet ou celular.")}
          </p>
          <div>
            <p className="section-title" style={{ marginBottom: 'var(--sp-2)' }}>
              {tr("Direitos do texto bíblico")}
            </p>
            <ul className="stack small muted" style={{ gap: 6 }}>
              {(translations.data ?? []).map((t) => (
                <li key={t.id}>
                  <strong>{t.name}</strong> — {tr(t.license ?? '')}
                  {t.publisher ? ` · ${tr(t.publisher)}` : ''}
                </li>
              ))}
            </ul>
            <p className="small dim" style={{ marginTop: 'var(--sp-2)' }}>
              {tr("Traduções protegidas por direitos autorais não são distribuídas com o aplicativo.")}
            </p>
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => {
            reset();
            notify(tr("Configurações restauradas para o padrão."));
          }}>
            {tr("Restaurar configurações padrão")}
          </button>
        </div>
      </section>

      <Sheet
        open={categorySheet}
        title={tr("Nova categoria de marcação")}
        onClose={() => setCategorySheet(false)}
        footer={
          <>
            <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setCategorySheet(false)}>
              {tr("Cancelar")}
            </button>
            <button
              className="btn btn-primary"
              style={{ flex: 1 }}
              onClick={() => {
                const label = newCategory.trim();
                if (!label) return;
                const id = slugify(label);
                if (categories.some((c) => c.id === id)) {
                  notify(tr("Já existe uma categoria com esse nome."), 'error');
                  return;
                }
                update({
                  customCategories: [...settings.customCategories, { id, label, color: newColor }],
                });
                setNewCategory('');
                setCategorySheet(false);
                notify(tr("Categoria criada."));
              }}
            >
              {tr("Criar")}
            </button>
          </>
        }
      >
        <TextInput label={tr("Nome")} value={newCategory} onChange={setNewCategory} placeholder={tr("Missões")} />
        <label className="field">
          <span>{tr("Cor")}</span>
          <input
            type="color"
            value={newColor}
            onChange={(e) => setNewColor(e.target.value)}
            style={{ width: 72, height: 44, border: 'none', background: 'none' }}
          />
        </label>
      </Sheet>

      <ConfirmDialog
        open={confirmWipe}
        title={tr("Excluir todos os dados")}
        message={tr("Favoritos, anotações, marcações, sermões, Rhema, cursos, materiais e planos serão apagados deste dispositivo. Esta ação não pode ser desfeita.")}
        confirmLabel={tr("Excluir tudo")}
        onCancel={() => setConfirmWipe(false)}
        onConfirm={async () => {
          await clearUserData();
          update({ lastPosition: DEFAULT_SETTINGS.lastPosition });
          setConfirmWipe(false);
          notify(tr("Todos os dados pessoais foram excluídos."));
        }}
      />
    </div>
  );
}
