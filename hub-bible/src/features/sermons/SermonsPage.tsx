import { useNavigate } from 'react-router-dom';
import { DocList } from '../common/DocList';
import { newSermon, saveDoc } from '../../core/data/documents';
import {
  ACCEPTED_EXTENSIONS,
  ACCEPTED_MIME,
  detectFormat,
  extractTitle,
  saveAttachment,
} from '../../core/data/attachments';
import type { Sermon } from '../../core/db/types';
import { t } from '../../core/i18n';

/** Organizador de sermões — seção 13 da especificação. */
export default function SermonsPage() {
  const navigate = useNavigate();

  /**
   * Sermão que já veio pronto em PDF ou Word: o arquivo entra inteiro e é
   * exibido como está. O título nasce do nome do arquivo e pode ser trocado.
   */
  const importFile = async (file: File) => {
    const { baseName, format } = detectFormat(file);
    // o título de dentro do documento vence o nome do arquivo
    const title = (await extractTitle(file, format)) || baseName || file.name;
    const sermon: Sermon = { ...newSermon(), title };
    const attachment = await saveAttachment(sermon.id, file);
    await saveDoc('sermon', {
      ...sermon,
      attachmentId: attachment.id,
      attachmentFormat: attachment.format,
    });
    navigate(`/sermoes/${sermon.id}`);
  };

  return (
    <DocList<Sermon>
      kind="sermon"
      title={t("Gerador")}
      lead={t("Construa sua mensagem passo a passo, guiado pelo Espírito.")}
      icon="sermon"
      route="/sermoes"
      create={newSermon}
      subtitleOf={(s) => [s.theme, s.mainText].filter(Boolean).join(' · ')}
      emptyDescription={t("Comece a construir sua mensagem com as ferramentas certas — ou importe uma que já esteja pronta em PDF ou Word.")}
      onImportFile={importFile}
      importAccept={`${ACCEPTED_MIME},${ACCEPTED_EXTENSIONS}`}
    />
  );
}
