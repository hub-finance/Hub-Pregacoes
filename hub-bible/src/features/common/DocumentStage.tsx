import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Icon } from '../../components/Icon';
import { DocumentViewer } from './DocumentViewer';
import { SplitLayout } from './SplitLayout';
import { SermonTimer } from '../preaching/SermonTimer';
import { ScripturePane } from '../preaching/ScripturePane';
import { downloadBlob } from '../../core/share/share';
import { useSettings } from '../../core/settings/SettingsContext';
import type { Attachment } from '../../core/db/types';
import { t } from '../../core/i18n';

interface Props {
  title: string;
  attachment: Attachment;
  /** Cronômetro no alto — serve tanto para a pregação quanto para a aula. */
  timer?: boolean;
  /** Ligar a Bíblia ao lado já ao abrir. */
  splitByDefault?: boolean;
}

/**
 * Documento importado em tela cheia, com a Bíblia ao lado.
 *
 * É o palco compartilhado pelo Modo Pregação (sermão que veio pronto em
 * arquivo) e pelo Modo Aula do Rhema (apostila em PDF): Bíblia à esquerda,
 * documento à direita, e nada mais na tela.
 *
 * A moldura é a mais fina possível de propósito. O documento não tem barra
 * própria — o nome do arquivo e os controles de tamanho vivem na barra de
 * baixo, que já existe — porque cada faixa de cinza em volta é largura que
 * deixa de ser letra da apostila.
 */
export function DocumentStage({ title, attachment, timer = true, splitByDefault = false }: Props) {
  const navigate = useNavigate();
  const { settings, update } = useSettings();
  const [split, setSplit] = useState(splitByDefault);
  const [pages, setPages] = useState(0);
  // o tamanho e o corte de margem ficam gravados: ajusta-se uma vez, e a
  // próxima apostila já abre do jeito que este pregador lê
  const zoom = settings.docZoom;
  const setZoom = (next: (z: number) => number) => update({ docZoom: next(zoom) });

  /* ----------------------------- a barra de baixo -------------------------- */
  /* Ela existe para os poucos segundos em que se ajusta alguma coisa; o resto
     do tempo é material na tela. Some sozinha depois de um tempo parada e
     volta com um toque no documento — com uma alça fina, sempre visível, para
     que ninguém fique preso sem saber como sair. */
  const [chromeState, setChrome] = useState(true);
  /* Mensagem em HTML: o toque dentro dela fica com ela e não chega aqui, então
     a barra nunca voltaria (o pregador ficou sem o botão da Bíblia ao lado).
     Com HTML a barra fica sempre à vista, fixa embaixo; a mensagem já tem os
     controles dela em cima. */
  const isHtml = attachment.format === 'html';
  const chrome = chromeState || isHtml;
  const letterInMessage = (dir: '+' | '-') =>
    document.querySelector<HTMLIFrameElement>('iframe.doc-html-frame')?.contentWindow?.postMessage(`hub-letra${dir}`, '*');
  const hideTimer = useRef<number | undefined>(undefined);

  const hideChrome = useCallback(() => {
    window.clearTimeout(hideTimer.current);
    setChrome(false);
  }, []);

  const keepChrome = useCallback(() => {
    setChrome(true);
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => setChrome(false), 3000);
  }, []);

  useEffect(() => {
    keepChrome();
    return () => window.clearTimeout(hideTimer.current);
  }, [keepChrome]);

  // sair pelo teclado, para quem usa o tablet com teclado acoplado
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') navigate(-1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [navigate]);

  /* Toque simples no documento alterna a barra. Arrastar (rolar) e demorar não
     contam: senão a barra piscaria a cada rolagem de página. */
  const touch = useRef({ x: 0, y: 0, at: 0 });

  // mantém a tela ligada enquanto se prega ou se ensina, quando o aparelho deixa
  useEffect(() => {
    let sentinel: { release: () => Promise<void> } | null = null;
    const nav = navigator as Navigator & {
      wakeLock?: { request: (type: 'screen') => Promise<never> };
    };
    nav.wakeLock
      ?.request('screen')
      .then((lock) => (sentinel = lock))
      .catch(() => undefined);
    return () => {
      void sentinel?.release().catch(() => undefined);
    };
  }, []);

  return (
    <div
      className="preach doc-mode"
      style={{ '--preach-scale': settings.preachingScale } as React.CSSProperties}
    >
      {timer && <SermonTimer />}
      {/* `divided` é o que coloca as duas colunas lado a lado; sem a classe, a
          Bíblia caía acima do documento mesmo em tela larga */}
      <SplitLayout divided={split} left={<ScripturePane />}>
        <div
          className={`preach-stage split doc-stage${isHtml ? " is-html" : ""}`}
          style={{ justifyContent: 'flex-start' }}
          onPointerDown={(e) => {
            touch.current = { x: e.clientX, y: e.clientY, at: Date.now() };
          }}
          onPointerUp={(e) => {
            const moved = Math.hypot(e.clientX - touch.current.x, e.clientY - touch.current.y);
            if (moved > 8 || Date.now() - touch.current.at > 400) return;
            if (chrome) hideChrome();
            else keepChrome();
          }}
          /* começou a ler: a barra sai na hora, sem esperar o tempo correr.
             `Capture` porque o evento de rolagem não sobe do filho que rola. */
          onScrollCapture={hideChrome}
          onWheel={hideChrome}
        >
          <DocumentViewer
            attachment={attachment}
            dense
            zoom={zoom}
            trim={settings.trimMargins}
            onPages={setPages}
          />
        </div>
      </SplitLayout>
      {/* alça: o fio que diz "há uma barra aqui" quando ela está recolhida */}
      <button
        className={`preach-bar-handle${chrome ? ' away' : ''}`}
        onClick={keepChrome}
        aria-label={t("Mostrar os controles")}
        aria-expanded={chrome}
      />

      <div className={`preach-bar${chrome ? '' : ' hidden'}`} onPointerDown={keepChrome}>
        <button className="icon-btn" onClick={() => navigate(-1)} aria-label={t("Sair")}>
          <Icon name="close" />
        </button>
        <span className="small dim truncate" style={{ flex: 1, padding: '0 var(--sp-2)' }}>
          {title || attachment.name}
          {pages ? ` · ${pages} ${t('pág')}` : ''}
        </span>
        {/* na mensagem HTML, A−/A+ mudam a letra dela (pela ponte do quadro) */}
        <button
          className="icon-btn"
          onClick={() => (isHtml ? letterInMessage('-') : setZoom((z) => Math.max(0.5, Number((z - 0.15).toFixed(2)))))}
          aria-label={isHtml ? t("Diminuir a letra da mensagem") : t("Diminuir a página")}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>A-</span>
        </button>
        <button
          className="icon-btn"
          onClick={() => (isHtml ? letterInMessage('+') : setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2)))))}
          aria-label={isHtml ? t("Aumentar a letra da mensagem") : t("Aumentar a página")}
        >
          <span style={{ fontWeight: 700, fontSize: '0.9rem' }}>A+</span>
        </button>
        {!isHtml && (<>
        <button
          className={`icon-btn${settings.trimMargins ? ' active' : ''}`}
          onClick={() => update({ trimMargins: !settings.trimMargins })}
          aria-label={
            settings.trimMargins ? t("Mostrar as margens da página") : t("Aparar as margens da página")
          }
          aria-pressed={settings.trimMargins}
          title={t("Aparar as margens brancas")}
        >
          <Icon name="crop" />
        </button>
        </>)}
        <button
          className="icon-btn"
          onClick={() => downloadBlob(attachment.blob, attachment.name)}
          aria-label={t("Baixar o arquivo original")}
        >
          <Icon name="download" />
        </button>
        <button
          className={`icon-btn preach-split-toggle${split ? ' active' : ''}`}
          onClick={() => setSplit((v) => !v)}
          aria-label={split ? t("Fechar a Bíblia ao lado") : t("Abrir a Bíblia ao lado")}
          aria-pressed={split}
        >
          <Icon name="split" />
        </button>
      </div>
    </div>
  );
}
