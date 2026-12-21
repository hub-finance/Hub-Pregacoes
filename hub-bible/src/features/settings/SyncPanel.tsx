import { useState, useSyncExternalStore, type FormEvent } from 'react';
import { Field } from '../../components/ui';
import { useToast } from '../../components/Toast';
import {
  getSyncStatus,
  runSync,
  signInSync,
  signOutSync,
  signUpSync,
  subscribeSync,
} from '../../core/sync/syncAdapter';
import { t, locale } from '../../core/i18n';

/**
 * Entrar na conta para ter os mesmos dados no tablet, no notebook e no
 * celular. Opcional: quem não entra continua com tudo só no aparelho.
 */
export function SyncPanel() {
  const status = useSyncExternalStore(subscribeSync, getSyncStatus);
  const { notify } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<'entrar' | 'criar' | null>(null);
  const [error, setError] = useState('');

  const submit = async (mode: 'entrar' | 'criar', e?: FormEvent) => {
    e?.preventDefault();
    setError('');
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError(t("Digite o seu e-mail."));
    if (password.length < 6) return setError(t("A senha precisa ter pelo menos 6 caracteres."));
    setBusy(mode);
    try {
      if (mode === 'entrar') {
        await signInSync(email, password);
        notify(t("Conta conectada. Os seus dados estão sincronizando."));
      } else if (await signUpSync(email, password)) {
        notify(t("Conta criada. Use o mesmo e-mail e senha nos outros aparelhos."));
      } else {
        setError(t("Conta criada. Abra a mensagem de confirmação que chegou no seu e-mail e depois toque em “Entrar”."));
      }
      setPassword('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('Não foi possível entrar.'));
    } finally {
      setBusy(null);
    }
  };

  if (status.email) {
    const label =
      status.state === 'syncing'
        ? 'Sincronizando…'
        : status.state === 'error'
          ? 'Com erro'
          : 'Ativa';
    return (
      <>
        <div className="row">
          <span style={{ flex: 1, minWidth: 0 }} className="truncate">
            {t("Conectado como")} <b>{status.email}</b>
          </span>
          <span className="badge">{label}</span>
        </div>
        <p className="small dim" aria-live="polite">
          {status.state === 'error' && status.error
            ? status.error
            : status.lastAt
              ? t('Última sincronização: {quando}.', { quando: whenLabel(status.lastAt) })
              : t('A primeira sincronização começa em instantes.')}
          {status.pending > 0 && status.state !== 'syncing' ? ` ${t('{n} alteração(ões) esperando para subir.', { n: status.pending })}` : ''}
        </p>
        <div className="row row-wrap">
          <button className="btn btn-primary" disabled={status.state === 'syncing'} onClick={() => void runSync()}>
            {t("Sincronizar agora")}
          </button>
          <button
            className="btn btn-ghost"
            onClick={async () => {
              await signOutSync();
              notify(t("Você saiu da conta. O que está neste aparelho continua aqui."));
            }}
          >
            {t("Sair da conta")}
          </button>
        </div>
        <p className="small dim">
          {t("Entre com o mesmo e-mail e senha nos outros aparelhos. Mensagens, estudos, cursos, materiais, anotações, marcações, favoritos, planos e arquivos sincronizam. As Bíblias importadas e as chaves de IA ficam só em cada aparelho.")}
        </p>
      </>
    );
  }

  return (
    <form className="stack" onSubmit={(e) => void submit('entrar', e)}>
      <p className="small muted" style={{ margin: 0 }}>
        {t("Opcional. Entre com uma conta para ter os mesmos dados no tablet, no notebook e no celular. Os seus dados ficam numa área privada, que só a sua conta abre. Sem entrar, nada sai deste aparelho.")}
      </p>
      <Field label={t("E-mail")}>
        <input
          className="input"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </Field>
      <Field label={t("Senha")} hint={t("Pelo menos 6 caracteres. Guarde-a: é a mesma em todos os aparelhos.")}>
        <input
          className="input"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </Field>
      {error && (
        <p className="small" role="alert" style={{ margin: 0, color: 'var(--danger)' }}>
          {error}
        </p>
      )}
      <div className="row row-wrap">
        <button type="submit" className="btn btn-primary" disabled={busy !== null}>
          {busy === 'entrar' ? t('Entrando…') : t('Entrar')}
        </button>
        <button type="button" className="btn btn-ghost" disabled={busy !== null} onClick={() => void submit('criar')}>
          {busy === 'criar' ? t('Criando…') : t('Criar conta')}
        </button>
      </div>
    </form>
  );
}

/** "hoje às 14:32" ou "03/12 às 09:10". */
function whenLabel(ts: number): string {
  const d = new Date(ts);
  const time = d.toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
  const day = d.toDateString() === new Date().toDateString() ? 'hoje' : d.toLocaleDateString(locale(), { day: '2-digit', month: '2-digit' });
  return t('{dia} às {hora}', { dia: day, hora: time });
}
