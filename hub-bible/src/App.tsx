import { Fragment, Suspense, lazy, useEffect } from 'react';
import { removeConcordanceLeftovers } from './core/legacyCleanup';
import { separateImportedPsalmTitles } from './core/bible/psalmTitles';
import { forgetMemoryCache } from './core/bible/repository';
import { Navigate, Route, Routes, useParams } from 'react-router-dom';
import { AppLayout } from './app/AppLayout';
import { UpdatePrompt } from './app/UpdatePrompt';
import { WhatsNewPrompt } from './app/WhatsNewPrompt';
import { Spinner } from './components/ui';
import HomePage from './features/home/HomePage';
import BiblePage from './features/bible/BiblePage';
import { autoBackupIfDue } from './core/backupStore';
import { ensurePersistenceQuietly } from './core/storage';
import { unregisterServiceWorkerInApp } from './core/platform';
import { useSettings } from './core/settings/SettingsContext';
import { registerAiProvider } from './core/ai/provider';
import { createProvider } from './core/ai/chatProvider';

registerAiProvider(createProvider());

/**
 * Rotas. Os módulos ministeriais são carregados sob demanda para manter o
 * primeiro carregamento leve — a Bíblia abre imediatamente.
 */
const SearchPage = lazy(() => import('./features/search/SearchPage'));
const WhatsNewPage = lazy(() => import('./features/whatsnew/WhatsNewPage'));
const FavoritesPage = lazy(() => import('./features/favorites/FavoritesPage'));
const NotesPage = lazy(() => import('./features/notes/NotesPage'));
const SermonsPage = lazy(() => import('./features/sermons/SermonsPage'));
const SermonEditorPage = lazy(() => import('./features/sermons/SermonEditorPage'));
const RhemaPage = lazy(() => import('./features/rhema/RhemaPage'));
const RhemaEditorPage = lazy(() => import('./features/rhema/RhemaEditorPage'));
const EscolaPage = lazy(() => import('./features/rhema/EscolaPage'));
const EstudosPage = lazy(() => import('./features/studies/EstudosPage'));
const ClassPage = lazy(() => import('./features/common/ClassPage'));
const CoursesPage = lazy(() => import('./features/courses/CoursesPage'));
const CourseEditorPage = lazy(() => import('./features/courses/CourseEditorPage'));
const PlansPage = lazy(() => import('./features/plans/PlansPage'));
const PlanDetailPage = lazy(() => import('./features/plans/PlanDetailPage'));
const DashboardPage = lazy(() => import('./features/dashboard/DashboardPage'));
const SettingsPage = lazy(() => import('./features/settings/SettingsPage'));
const GuidesPage = lazy(() => import('./features/guides/GuidesPage'));
const HelpPage = lazy(() => import('./features/help/HelpPage'));
const PreachingPage = lazy(() => import('./features/preaching/PreachingPage'));
const DictionaryPage = lazy(() => import('./features/dictionary/DictionaryPage'));
const ExportPage = lazy(() => import('./features/export/ExportPage'));
const ExportEditorPage = lazy(() => import('./features/export/ExportEditorPage'));
const AssistantPage = lazy(() => import('./features/assistant/AssistantPage'));

/** Os devocionais agora vivem na aba Cursos: os endereços antigos continuam abrindo. */
function LegacyDevotionalRedirect() {
  const { id } = useParams();
  return <Navigate to={`/cursos/${id}`} replace />;
}

/**
 * Cópia automática no aparelho, uma vez a cada poucos dias.
 *
 * Roda depois do primeiro desenho e sem bloquear nada: não é um recurso que o
 * usuário está esperando, é uma rede embaixo dele. Falhar em silêncio é o
 * comportamento certo — um aviso de erro aqui só assustaria sem ajudar.
 */
function useAutoBackup() {
  const { settings } = useSettings();
  useEffect(() => {
    /* Antes de tudo: pedir ao navegador que não descarte estes dados sozinho.
       É barato, é silencioso, e é a diferença entre "o Android liberou espaço"
       e "sumiram os sermões". */
    ensurePersistenceQuietly();

    // a Concordância saiu do app: liberar o espaço que ela ocupava no aparelho
    void removeConcordanceLeftovers();
    // a ARA importada antes desta versão tinha o título do salmo no versículo 1
    void separateImportedPsalmTitles().then((n) => { if (n) forgetMemoryCache(); });

    /* No aplicativo empacotado, tirar do caminho qualquer service worker que
       tenha sobrado de uma versão anterior. Ele serviria telas antigas por cima
       dos arquivos novos do pacote — e recarregar é a única forma de a tela
       atual passar a vir do lugar certo. */
    void unregisterServiceWorkerInApp().then((precisaRecarregar) => {
      if (precisaRecarregar) window.location.reload();
    });

    const timer = window.setTimeout(() => {
      void autoBackupIfDue(settings).catch(() => undefined);
    }, 8000);
    return () => window.clearTimeout(timer);
    // só na montagem: a cópia é periódica, não reage a cada ajuste
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}

export default function App() {
  useAutoBackup();
  const { settings } = useSettings();
  return (
    /* trocar a bandeira redesenha o app inteiro, para todo texto sair no
       idioma novo de uma vez */
    <Fragment key={settings.language ?? 'pt'}>
      <Routes>
        {/* Modo Pregação ocupa a tela inteira, sem o shell do app. */}
        <Route
          path="/pregacao/*"
          element={
            <Suspense fallback={<Spinner />}>
              {/* rotas aninhadas: sem elas `/pregacao/:id` casa apenas com o
                  coringa e o parâmetro `id` chega vazio ao Modo Pregação */}
              <Routes>
                <Route path="" element={<PreachingPage />} />
                <Route path=":id" element={<PreachingPage />} />
              </Routes>
            </Suspense>
          }
        />
        {/* Modo Aula — a apostila do Rhema em tela cheia, mesma regra. */}
        <Route
          path="/aula/*"
          element={
            <Suspense fallback={<Spinner />}>
              <Routes>
                <Route path=":id" element={<ClassPage />} />
                <Route path="*" element={<Navigate to="/rhema" replace />} />
              </Routes>
            </Suspense>
          }
        />
        <Route
          path="*"
          element={
            <AppLayout>
              <Suspense fallback={<Spinner />}>
                <Routes>
                  <Route path="/" element={<HomePage />} />
                  <Route path="/biblia" element={<BiblePage />} />
                  <Route path="/biblia/:book/:chapter" element={<BiblePage />} />
                  <Route path="/busca" element={<SearchPage />} />
                  <Route path="/favoritos" element={<FavoritesPage />} />
                  <Route path="/anotacoes" element={<NotesPage />} />
                  <Route path="/sermoes" element={<SermonsPage />} />
                  <Route path="/sermoes/:id" element={<SermonEditorPage />} />
                  <Route path="/rhema" element={<RhemaPage />} />
                  <Route path="/rhema/:id" element={<RhemaEditorPage />} />
                  <Route path="/escola" element={<EscolaPage />} />
                  <Route path="/escola/:id" element={<RhemaEditorPage />} />
                  {/* endereços antigos continuam abrindo: o módulo mudou de
                      nome, não de conteúdo */}
                  {/* /estudos era o endereço antigo do Rhema; agora é a aba
                      Estudos. Um link antigo para um estudo continua abrindo:
                      o editor é o mesmo, e o "voltar" segue a aba do estudo. */}
                  <Route path="/estudos" element={<EstudosPage />} />
                  <Route path="/estudos/:id" element={<RhemaEditorPage />} />
                  <Route path="/cursos" element={<CoursesPage />} />
                  <Route path="/cursos/:id" element={<CourseEditorPage />} />
                  <Route path="/devocionais" element={<Navigate to="/cursos" replace />} />
                  <Route path="/devocionais/:id" element={<LegacyDevotionalRedirect />} />
                  <Route path="/dicionario" element={<DictionaryPage />} />
                  {/* a Concordância saiu do app: links antigos caem na Busca */}
                  <Route path="/concordancia" element={<Navigate to="/busca" replace />} />
                  <Route path="/guias" element={<GuidesPage />} />
                  <Route path="/assistente" element={<AssistantPage />} />
                  <Route path="/biblioteca" element={<Navigate to="/rhema" replace />} />
                  <Route path="/biblioteca/material/:id" element={<Navigate to="/rhema" replace />} />
                  <Route path="/exportar" element={<ExportPage />} />
                  <Route path="/exportar/:id" element={<ExportEditorPage />} />
                  <Route path="/planos" element={<PlansPage />} />
                  <Route path="/planos/:id" element={<PlanDetailPage />} />
                  <Route path="/painel" element={<DashboardPage />} />
                  <Route path="/config" element={<SettingsPage />} />
                  <Route path="/ajuda" element={<HelpPage />} />
                  <Route path="/novidades" element={<WhatsNewPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
              </Suspense>
            </AppLayout>
          }
        />
      </Routes>
      <UpdatePrompt />
      <WhatsNewPrompt />
    </Fragment>
  );
}
