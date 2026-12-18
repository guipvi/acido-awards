import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import { PlusIcon, TrashIcon } from '../components/Icons.jsx';

export default function Stage1() {
  const { config, refreshAll, refreshMe } = useAuth();
  const { t, tDate } = useLanguage();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);
  const inputRef = useRef(null);

  const awardNames = useMemo(() => (data?.awards || []).map((a) => a.nome), [data]);
  const trName = useTranslatedNames(awardNames);

  const handleError = useCallback(
    async (err) => {
      if (err.code === 'STAGE_CLOSED' || err.status === 401) {
        try {
          await refreshAll();
        } catch {
          /* ignore */
        }
        navigate(err.data?.redirect || '/', { replace: true });
        return;
      }
      setFormError(err.message);
    },
    [navigate, refreshAll]
  );

  const load = useCallback(async () => {
    try {
      const res = await api('/stage1');
      setData(res);
      setLoadError('');
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401) {
        await handleError(err);
      } else {
        setLoadError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [handleError]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (adding) inputRef.current?.focus();
  }, [adding]);

  async function addAward(e) {
    e.preventDefault();
    const nome = newName.trim();
    if (!nome) {
      setFormError(t('Digite o nome da categoria.'));
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      const res = await api('/stage1/awards', { method: 'POST', body: { nome } });
      setData(res);
      setNewName('');
      setAdding(false);
      setToast({ message: t('Categoria proposta com sucesso!'), tone: 'success' });
      refreshMe().catch(() => {});
    } catch (err) {
      await handleError(err);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    try {
      const res = await api(`/stage1/awards/${toDelete.id}`, { method: 'DELETE' });
      setData(res);
      setToDelete(null);
      setToast({ message: t('Categoria excluída.'), tone: 'info' });
      refreshMe().catch(() => {});
    } catch (err) {
      setToDelete(null);
      await handleError(err);
    } finally {
      setDeleting(false);
    }
  }

  if (loading) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando etapa 1...')}
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="center-box">
        <div className="alert alert-red">{loadError}</div>
        <button type="button" className="btn btn-primary" onClick={load}>
          {t('Tentar novamente')}
        </button>
      </div>
    );
  }

  if (!data) return null;

  const ownLimitText = data.unlimitedActive
    ? t(
        data.userProposals === 1
          ? 'Você já propôs {n} categoria (propostas ilimitadas até completar 40 no total).'
          : 'Você já propôs {n} categorias (propostas ilimitadas até completar 40 no total).',
        { n: data.userProposals }
      )
    : t('Você já propôs {n} de {limite} categorias.', {
        n: data.userProposals,
        limite: data.basePerUserLimit,
      });

  return (
    <div className="page">
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

      <div className="page-head">
        <div>
          <span className="eyebrow">{t('Etapa 1')}</span>
          <h1>{t('Propostas de categorias')}</h1>
          <p className="muted">
            {t('Levante as categorias de awards da nossa premiação. Prazo da etapa:')}{' '}
            <strong>{tDate(data.labels.deadline)}</strong>.
          </p>
        </div>
        <div className="counter-pill">
          <span className="counter-num">{data.totalProposals}</span>
          <span>/ {data.globalLimit} {t('propostas')}</span>
        </div>
      </div>

      <section className="yellow-notice" aria-label={t('Aviso de propostas')}>
        <div className="notice-pin" aria-hidden="true">!</div>
        <div className="notice-content">
          <p>
            {t('No dia')} <strong>{tDate(data.labels.unlimitedFrom)}</strong>
            {t(', cada usuário poderá propor números indefinidos de categorias até completar')}{' '}
            <strong>{t('40 no total')}</strong>
            {t(' (ordem de criação: quem fizer primeiro tem prioridade).')}
          </p>
          <div className="notice-progress-row">
            <div className="progress-track graph-track" aria-hidden="true">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, (data.totalProposals / data.globalLimit) * 100)}%` }}
              />
            </div>
            <strong className="notice-count">
              {t('{n}/{total} até o momento', { n: data.totalProposals, total: data.globalLimit })}
            </strong>
          </div>
          <p className="notice-foot">
            {data.unlimitedActive
              ? t('As propostas ilimitadas já estão liberadas!')
              : t('Faltam {n} vagas para completar as 40 categorias.', {
                  n: Math.max(0, data.globalLimit - data.totalProposals),
                })}
          </p>
        </div>
      </section>

      <section className="card stage1-list-card">
        <div className="list-head">
          <h2>{t('Suas categorias propostas')}</h2>
          <span className="pill pill-blue">
            {data.userProposals} {t(data.userProposals === 1 ? 'proposta' : 'propostas')}
          </span>
        </div>
        <p className="muted small">{ownLimitText}</p>

        {data.awards.length === 0 ? (
          <div className="empty-state">
            <strong>{t('Você ainda não propôs nenhuma categoria.')}</strong>
            <span>{t('Clique em “Adicionar categoria” para começar.')}</span>
          </div>
        ) : (
          <ul className="proposal-list">
            {data.awards.map((a, idx) => {
              const displayName = trName(a.nome);
              return (
                <li key={a.id} className="proposal-item">
                  <span className="proposal-index">{idx + 1}</span>
                  <span className="proposal-name">{displayName}</span>
                  <button
                    type="button"
                    className="btn btn-icon btn-danger-soft"
                    onClick={() => setToDelete(a)}
                    aria-label={t('Excluir {nome}', { nome: displayName })}
                    title={t('Excluir categoria')}
                  >
                    <TrashIcon />
                  </button>
                </li>
              );
            })}
          </ul>
        )}

        {adding ? (
          <form className="add-form" onSubmit={addAward}>
            <label className="field grow">
              <span>{t('Nome da nova categoria')}</span>
              <input
                ref={inputRef}
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder={t('Ex.: Melhor anfitrião(ã)')}
                maxLength={80}
                disabled={saving}
              />
            </label>
            <div className="add-form-actions">
              <button type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? t('Salvando...') : t('Salvar categoria')}
              </button>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => {
                  setAdding(false);
                  setNewName('');
                  setFormError('');
                }}
                disabled={saving}
              >
                {t('Cancelar')}
              </button>
            </div>
            {formError && <p className="form-error">{formError}</p>}
          </form>
        ) : (
          <>
            <button
              type="button"
              className="btn btn-big btn-add btn-block"
              onClick={() => {
                setAdding(true);
                setFormError('');
              }}
              disabled={!data.canAdd}
            >
              <PlusIcon /> {t('Adicionar categoria')}
            </button>
            {!data.canAdd && data.disabledReason && (
              <p className="disabled-reason">{t(data.disabledReason)}</p>
            )}
          </>
        )}
      </section>

      {toDelete && (
        <Modal
          title={t('Excluir categoria?')}
          size="sm"
          onClose={deleting ? undefined : () => setToDelete(null)}
          footer={
            <>
              <button type="button" className="btn btn-ghost" onClick={() => setToDelete(null)} disabled={deleting}>
                {t('Cancelar')}
              </button>
              <button type="button" className="btn btn-danger" onClick={confirmDelete} disabled={deleting}>
                {deleting ? t('Excluindo...') : t('Excluir')}
              </button>
            </>
          }
        >
          <p className="modal-lead">
            {t('A categoria')} <strong>{trName(toDelete.nome)}</strong>{' '}
            {t('será removida da sua lista de propostas.')}
          </p>
        </Modal>
      )}
    </div>
  );
}
