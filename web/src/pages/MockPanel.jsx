import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import Toast from '../components/Toast.jsx';
import Modal from '../components/Modal.jsx';

export default function MockPanel() {
  const { applyAuth, config, loadConfig } = useAuth();
  const { t, tDate } = useLanguage();
  const navigate = useNavigate();
  const [state, setState] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [loadingKey, setLoadingKey] = useState(null);
  const [loggingId, setLoggingId] = useState(null);
  const [toast, setToast] = useState(null);
  const [confirmScenario, setConfirmScenario] = useState(null);

  const load = useCallback(async () => {
    try {
      const res = await api('/mock/state');
      setState(res);
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    loadConfig().catch(() => {});
  }, [load, loadConfig]);

  async function loadScenario(key) {
    setConfirmScenario(null);
    setLoadingKey(key);
    try {
      const res = await api(`/mock/scenario/${key}`, { method: 'POST' });
      setState(res);
      await loadConfig().catch(() => {});
      setToast({ message: t('Cenário carregado! Escolha um usuário abaixo para entrar.'), tone: 'success' });
    } catch (err) {
      setToast({ message: err.message, tone: 'error' });
    } finally {
      setLoadingKey(null);
    }
  }

  async function loginAs(user) {
    if (loggingId) return;
    setLoggingId(user.id);
    try {
      const res = await api('/mock/login', { method: 'POST', body: { userId: user.id } });
      const target = await applyAuth(res);
      navigate(target || '/', { replace: true });
    } catch (err) {
      setToast({ message: err.message, tone: 'error' });
    } finally {
      setLoggingId(null);
    }
  }

  if (loading) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando mocks...')}
      </div>
    );
  }

  if (error) {
    return (
      <div className="center-box">
        <div className="alert alert-red">{error}</div>
        <button type="button" className="btn btn-primary" onClick={load}>
          {t('Tentar novamente')}
        </button>
      </div>
    );
  }

  if (!state?.enabled) {
    return (
      <div className="center-box">
        <div className="card locked-card">
          <h2>{t('Mocks desabilitados')}</h2>
          <p className="muted">
            {t('Para usar o painel de mocks, inicie o servidor com')} <code>ENABLE_MOCK=true</code>.
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/')}>
            {t('Ir para o início')}
          </button>
        </div>
      </div>
    );
  }

  const activeScenarioInfo = state.scenarios.find((s) => s.key === state.activeScenario);

  return (
    <div className="page page-mock">
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

      <div className="page-head">
        <div>
          <span className="eyebrow">{t('Ambiente de teste')}</span>
          <h1>{t('Mocks de cada etapa')}</h1>
          <p className="muted">
            {t(
              'Escolha um cenário para recriar o banco de teste e ajustar o relógio simulado. Depois, entre com um dos usuários fictícios (senha {senha}) ou use o login normal.',
              { senha: state.password }
            )}
          </p>
        </div>
        <div className="mock-now-card">
          <span>{t('Relógio do sistema')}</span>
          <strong>{tDate(state.nowLabel)}</strong>
          <small>{state.mockActive ? t('Simulado por um cenário de mock') : t('Relógio real')}</small>
        </div>
      </div>

      <div className="alert alert-yellow">
        <strong>{t('Atenção:')}</strong>{' '}
        {t('carregar um cenário apaga os dados atuais do banco (incluindo contas e sessões) e recria os usuários de teste. Cada navegador continua podendo cadastrar apenas um usuário real por dispositivo.')}
      </div>

      <section className="mock-section">
        <h2>{t('1. Escolha o cenário')}</h2>
        <div className="scenario-grid">
          {state.scenarios.map((s) => (
            <article key={s.key} className={`scenario-card ${s.active ? 'is-active' : ''}`}>
              <div className="scenario-top">
                <div className="scenario-tags">
                  {s.tags.map((tag) => (
                    <span key={tag} className="pill pill-blue">{t(tag)}</span>
                  ))}
                  {s.active && <span className="pill pill-green">{t('Ativo agora')}</span>}
                </div>
                <span className="scenario-date">{tDate(s.whenLabel)}</span>
              </div>
              <h3>{t(s.title)}</h3>
              <p>{t(s.description)}</p>
              <p className="scenario-tip">
                <strong>{t('Dica ({nome}):', { nome: s.recommended })}</strong> {t(s.recommendedNote)}
              </p>
              <button
                type="button"
                className={`btn btn-block ${s.active ? 'btn-yellow' : 'btn-primary'}`}
                onClick={() => setConfirmScenario(s)}
                disabled={!!loadingKey}
              >
                {loadingKey === s.key
                  ? t('Carregando cenário...')
                  : s.active
                    ? t('Recarregar cenário')
                    : t('Carregar cenário')}
              </button>
            </article>
          ))}
        </div>
      </section>

      <section className="mock-section">
        <div className="list-head">
          <h2>{t('2. Entre como um usuário de teste')}</h2>
          {state.activeScenario && (
            <span className="muted small">
              {t('Cenário ativo:')} <strong>{t(activeScenarioInfo?.title || state.activeScenario)}</strong>
            </span>
          )}
        </div>

        {!state.activeScenario || state.users.length === 0 ? (
          <div className="empty-state card">
            <strong>{t('Nenhum cenário carregado.')}</strong>
            <span>{t('Escolha um cenário acima para criar os usuários de teste.')}</span>
          </div>
        ) : (
          <div className="mock-users">
            {state.users.map((u) => (
              <article key={u.id} className={`mock-user-card ${u.recommended ? 'is-recommended' : ''}`}>
                <div className="mock-user-head">
                  <span className="target-avatar">
                    {u.foto ? (
                      <img src={u.foto} alt={t('Foto de {nome}', { nome: u.nome })} />
                    ) : (
                      <span className="avatar-initial">{u.nome.slice(0, 1).toUpperCase()}</span>
                    )}
                  </span>
                  <div>
                    <strong>{u.nome}</strong>
                    <span className="muted small block">
                      {t('senha: {senha}', { senha: state.password })}
                    </span>
                  </div>
                  {u.recommended && <span className="pill pill-yellow">{t('Recomendado')}</span>}
                </div>
                <p className="mock-user-status">{t(u.status)}</p>
                <button
                  type="button"
                  className="btn btn-green btn-block"
                  onClick={() => loginAs(u)}
                  disabled={!!loggingId}
                >
                  {loggingId === u.id ? t('Entrando...') : t('Entrar como {nome}', { nome: u.nome })}
                </button>
              </article>
            ))}
          </div>
        )}
      </section>

      <div className="row gap-sm wrap">
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/')}>
          {t('Voltar ao início / login')}
        </button>
        {config?.mockEnabled && (
          <span className="muted small">
            {t('Dica: estes botões também funcionam com o login normal (nome + senha {senha}).', {
              senha: state.password,
            })}
          </span>
        )}
      </div>

      {confirmScenario && (
        <Modal
          title={t('Carregar cenário de mock?')}
          size="sm"
          onClose={loadingKey ? undefined : () => setConfirmScenario(null)}
          footer={
            <>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setConfirmScenario(null)}
                disabled={!!loadingKey}
              >
                {t('Cancelar')}
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => loadScenario(confirmScenario.key)}
                disabled={!!loadingKey}
              >
                {loadingKey ? t('Carregando...') : t('Carregar cenário')}
              </button>
            </>
          }
        >
          <p className="modal-lead">
            <strong>{t(confirmScenario.title)}</strong>
          </p>
          <p className="modal-lead">
            {t('Isso apaga o banco atual e recria os dados de teste com o relógio em {data}. Sessões abertas serão desconectadas.', {
              data: tDate(confirmScenario.whenLabel),
            })}
          </p>
        </Modal>
      )}
    </div>
  );
}
