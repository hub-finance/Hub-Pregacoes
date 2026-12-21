import { PageHeader } from '../../components/ui';
import { allWhatsNew } from '../../core/whatsNew';
import { APP_VERSION } from '../../core/edition';
import { WhatsNewList } from './WhatsNewList';
import { t } from '../../core/i18n';

export default function WhatsNewPage() {
  return (
    <div className="page">
      <PageHeader title={t("Novidades")} lead={t('O que mudou nas últimas atualizações. Você está na versão {v}.', { v: APP_VERSION })} />
      <div className="card">
        <WhatsNewList entries={allWhatsNew()} />
      </div>
    </div>
  );
}
