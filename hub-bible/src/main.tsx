import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { HashRouter } from 'react-router-dom';
import App from './App';
import { SettingsProvider } from './core/settings/SettingsContext';
import { ToastProvider } from './components/Toast';
import { applyPlatformCssVars } from './core/platform';
import { repairJoinedWords } from './core/db/db';
import { startSync } from './core/sync/syncAdapter';
import './styles/tokens.css';
import './styles/base.css';
import './styles/app.css';
import './styles/reader.css';
import './styles/assistant.css';
import './styles/institucional.css';
import './styles/preto.css';
import './styles/marinho.css';
import './styles/petroleo.css';
import './styles/bordo.css';
import './styles/paletas.css';
import './styles/shell.css';
import './styles/classico.css';
import './styles/estudo.css';
import { registerReaderFonts } from './styles/fonts';

registerReaderFonts();

applyPlatformCssVars();
repairJoinedWords();
startSync();

/**
 * HashRouter: o app precisa funcionar servido de subdiretório, de arquivo local
 * e dentro de um WebView Android — o hash evita qualquer dependência de
 * reescrita de rotas no servidor.
 */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <SettingsProvider>
      <ToastProvider>
        <HashRouter>
          <App />
        </HashRouter>
      </ToastProvider>
    </SettingsProvider>
  </StrictMode>,
);
