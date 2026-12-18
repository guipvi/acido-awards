import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useServerNow, computeStage } from '../context/AuthContext.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import InconsistencyModal from '../components/InconsistencyModal.jsx';
import { ArrowLeftIcon, CheckIcon, LockIcon, TrophyIcon } from '../components/Icons.jsx';

// A barra verde fica embutida no elemento azul (com uma pequena margem),
// assim o fundo azul continua visível mesmo quando a barra está em 100%.
function barStyle(pct) {
  if (pct <= 0) return { width: '0px' };
  if (pct <= 3) return { width: '10px' };
  return { width: `calc(${pct}% - 8px)` };
}

export default function Dashboard() {
  const { config, refreshAll, refreshMe } = useAuth();
  const { t, tDate } = useLanguage();
  const navigate = useNavigate();
  const now = useServerNow(2000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [toast, setToast] = useState(null);
  const [actionBusy, setActionBusy] = useState(false);

  // modal de relações (etapa 2)
  const [relOpen, setRelOpen] = useState(false);
  const [relLoading, setRelLoading] = useState(false);
  const [relData, setRelData] = useState(null);
  const [relSelected, setRelSelected] = useState(() => new Set());
  const [relSaving, setRelSaving] = useState(false);
  const [relConflicts, setRelConflicts] = useState(null);
  const [relKeepBusy, setRelKeepBusy] = useState(false);

  const liveStage = config && now ? computeStage(now, config.deadlines) : config?.stage || null;

  const categoryNames = useMemo(() => {
    const list = [];
    if (data?.stage === 'etapa2') {
      for (const r of data.ranking || []) list.push(r.nome);
    }
    if (relData?.award?.nome) list.push(relData.award.nome);
    for (const a of relData?.awards || []) list.push(a.nome);
    return list;
  }, [data, relData]);
  const trName = useTranslatedNames(categoryNames);

  const redirectAway = useCallback(
    async (err) => {
      try {
        await refreshAll();
      } catch {
        /* ignore */
      }
      navigate(err?.redirect || '/', { replace: true });
    },
    [navigate, refreshAll]
  );

  const load = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const res = await api('/dashboard');
        setData(res);
        setPageError('');
      } catch (err) {
        if (err.code === 'STAGE1_LOCKED' || err.code === 'STAGE2_INCOMPLETE' || err.redirect || err.status === 401) {
          await redirectAway(err);
        } else {
          setPageError(err.message);
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [redirectAway]
  );

  useEffect(() => {
    if (!liveStage) return;
    if (liveStage === 'etapa1') {
      navigate('/etapa1', { replace: true });
      return;
    }
    load();
  }, [liveStage, load, navigate]);

  async function openRelations(row) {
    setRelOpen(true);
    setRelLoading(true);
    setRelData(null);
    setRelSelected(new Set());
    setRelConflicts(null);
    try {
      const res = await api(`/dashboard/relations/${row.id}`);
      setRelData(res);
      setRelSelected(new Set(res.relatedIds || []));
    } catch (err) {
      setRelOpen(false);
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setRelLoading(false);
    }
  }

  function closeRelations() {
    if (relSaving || relKeepBusy) return;
    setRelOpen(false);
    setRelData(null);
    setRelConflicts(null);
  }

  async function saveRelations(confirm) {
    if (!relData) return;
    const setBusy = confirm ? setRelKeepBusy : setRelSaving;
    setBusy(true);
    try {
      const res = await api(`/dashboard/relations/${relData.award.id}`, {
        method: 'PUT',
        body: { relatedAwardIds: [...relSelected], confirmInconsistency: confirm },
      });
      if (res.inconsistency) {
        setRelConflicts(res.conflicts);
        return;
      }
      setRelConflicts(null);
      setRelOpen(false);
      setRelData(null);
      setToast({ message: t('Relações salvas!'), tone: 'success' });
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        setRelOpen(false);
        await redirectAway(err);
      } else {
        setToast({ message: err.message, tone: 'error' });
      }
    } finally {
      setBusy(false);
    }
  }

  async function handleBack() {
    if (actionBusy) return;
    setActionBusy(true);
    try {
      const res = await api('/stage3/back', { method: 'POST' });
      await refreshMe().catch(() => {});
      navigate(res.redirect || '/etapa3');
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setActionBusy(false);
    }
  }

  async function handleFinalize() {
    if (actionBusy || data?.stage3Finalized) return;
    setActionBusy(true);
    try {
      await api('/stage3/finalize', { method: 'POST' });
      await refreshMe().catch(() => {});
      await load(true);
      setToast({ message: t('Votação finalizada!'), tone: 'success' });
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setActionBusy(false);
    }
  }

  if (loading && !data) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando dashboard...')}
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="center-box">
        <div className="alert alert-red">{pageError}</div>
        <button type="button" className="btn btn-primary" onClick={() => load()}>
          {t('Tentar novamente')}
        </button>
      </div>
    );
  }

  if (!data) return null;

  /* ----------------------------- Etapa 2 ----------------------------- */
  if (data.stage === 'etapa2') {
    return (
      <div className="page page-dashboard">
        <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

        <div className="page-head">
          <div>
            <span className="eyebrow">{t('Dashboard · Etapa 2')}</span>
            <h1>{t('Ranking das categorias mais votadas')}</h1>
            <p className="muted">
              {t('Cada elemento é um gráfico interativo: a barra verde representa os votos e o número entre parênteses é a quantidade de votos. Clique em uma categoria para (re)fazer suas relações com as outras.')}
            </p>
          </div>
          <div className="counter-pill">
            <span className="counter-num">{data.ranking.length}</span>
            <span>{t('categorias')}</span>
          </div>
        </div>

        {data.ranking.length === 0 ? (
          <div className="empty-state card">{t('Nenhuma categoria proposta ainda.')}</div>
        ) : (
          <div className="rank-list">
            {data.ranking.map((row, idx) => {
              const pct = data.maxVotes > 0 ? (row.votes / data.maxVotes) * 100 : 0;
              return (
                <button
                  key={row.id}
                  type="button"
                  className="rank-row rank-row-clickable"
                  onClick={() => openRelations(row)}
                  title={t('Clique para (re)fazer suas relações')}
                >
                  <span className="rank-pos">{idx + 1}</span>
                  <span className="rank-bar" style={barStyle(pct)} aria-hidden="true" />
                  <span className="rank-name">{trName(row.nome)}</span>
                  <span className="rank-count">({row.votes})</span>
                </button>
              );
            })}
          </div>
        )}

        {relOpen && relConflicts && (
          <InconsistencyModal
            conflicts={relConflicts}
            awardName={relData?.award?.nome || ''}
            onCancel={() => setRelConflicts(null)}
            onKeep={() => saveRelations(true)}
            busy={relKeepBusy}
            keepLabel={t('Manter alterações')}
          />
        )}

        {relOpen && !relConflicts && (
          <Modal
            title={
              relData
                ? t('Relações de {nome}', { nome: trName(relData.award.nome) })
                : t('Carregando relações...')
            }
            size="lg"
            onClose={closeRelations}
            hideClose={relSaving}
            footer={
              <>
                <span className="popup-count">
                  {relSelected.size === 1
                    ? t('{n} relação marcada', { n: relSelected.size })
                    : t('{n} relações marcadas', { n: relSelected.size })}
                </span>
                <div className="row gap-sm">
                  <button type="button" className="btn btn-ghost" onClick={closeRelations} disabled={relSaving}>
                    {t('Fechar')}
                  </button>
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => saveRelations(false)}
                    disabled={relLoading || relSaving || !relData}
                  >
                    {relSaving ? t('Salvando...') : t('Salvar relações')}
                  </button>
                </div>
              </>
            }
          >
            {relLoading ? (
              <div className="center-box small">
                <span className="spinner dark" /> {t('Carregando...')}
              </div>
            ) : relData ? (
              <>
                <p className="modal-lead">
                  {t(
                    'Selecione as categorias que são a mesma coisa que {nome} e que devem ter os votos mesclados. Clique de novo para desmarcar.',
                    { nome: trName(relData.award.nome) }
                  )}
                </p>
                <div className="award-grid compact">
                  {relData.awards.map((a) => {
                    const isSel = relSelected.has(a.id);
                    return (
                      <button
                        key={a.id}
                        type="button"
                        className={`award-tile ${isSel ? 'is-selected' : ''}`}
                        aria-pressed={isSel}
                        disabled={relSaving}
                        onClick={() =>
                          setRelSelected((prev) => {
                            const next = new Set(prev);
                            if (next.has(a.id)) next.delete(a.id);
                            else next.add(a.id);
                            return next;
                          })
                        }
                      >
                        <span className="tile-check">{isSel ? <CheckIcon size={18} /> : null}</span>
                        <span className="tile-name">{trName(a.nome)}</span>
                        <span className="tile-meta">{t('proposta de {nome}', { nome: a.proposer })}</span>
                      </button>
                    );
                  })}
                </div>
              </>
            ) : null}
          </Modal>
        )}
      </div>
    );
  }

  /* -------------------------- Etapa 3 / Final ------------------------ */
  const isFinal = data.stage === 'final';
  const maxWins = data.maxWins || 0;

  return (
    <div className="page page-dashboard">
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

      <div className="page-head">
        <div>
          <span className="eyebrow">{isFinal ? t('Resultado final') : t('Dashboard · Etapa 3')}</span>
          <h1>{t('Ranking de vencedores')}</h1>
          <p className="muted">
            {t('Ranking de quem tem mais categorias associadas para menos. A barra verde representa o número de categorias que cada usuário está vencendo; o número entre parênteses é essa quantidade.')}
          </p>
        </div>
        <div className="counter-pill counter-pink">
          <TrophyIcon size={24} />
          <span>{t('{n} participantes', { n: data.ranking.length })}</span>
        </div>
      </div>

      {data.ranking.length === 0 ? (
        <div className="empty-state card">{t('Nenhum usuário cadastrado.')}</div>
      ) : (
        <div className="rank-list">
          {data.ranking.map((row, idx) => {
            const pct = maxWins > 0 ? (row.wins / maxWins) * 100 : 0;
            return (
              <div key={row.id} className="rank-row rank-row-user">
                <span className="rank-pos">{idx + 1}</span>
                <span className="rank-bar" style={barStyle(pct)} aria-hidden="true" />
                <span className="rank-avatar">
                  {row.foto ? (
                    <img src={row.foto} alt={t('Foto de {nome}', { nome: row.nome })} />
                  ) : (
                    <span className="avatar-initial">{row.nome.slice(0, 1).toUpperCase()}</span>
                  )}
                </span>
                <span className="rank-name">{row.nome}</span>
                <span className="rank-count">({row.wins})</span>
              </div>
            );
          })}
        </div>
      )}

      <section className="dashboard-actions">
        {!isFinal && (
          <div className="actions-row">
            <button type="button" className="btn btn-yellow btn-big" onClick={handleBack} disabled={actionBusy}>
              <ArrowLeftIcon /> {t('Voltar')}
            </button>
            <button
              type="button"
              className={`btn btn-big ${data.stage3Finalized ? 'btn-done' : 'btn-green'}`}
              onClick={handleFinalize}
              disabled={actionBusy || data.stage3Finalized}
            >
              {data.stage3Finalized ? (
                <>
                  <CheckIcon size={18} /> {t('Finalizado')}
                </>
              ) : (
                t('Finalizar')
              )}
            </button>
          </div>
        )}

        <div className="categories-cta">
          {data.unlockCategories ? (
            <>
              <button type="button" className="btn btn-pink btn-big" onClick={() => navigate('/categorias')}>
                <TrophyIcon size={22} /> {t('Ver categorias')}
              </button>
              <p className="muted small">
                {isFinal
                  ? t('Votação encerrada em {data}. Os cards estão em ordem alfabética.', {
                      data: tDate(data.labels.deadline),
                    })
                  : t('Todos os usuários finalizaram! Os cards premiados estão liberados.')}
              </p>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-big btn-locked" disabled>
                <LockIcon size={20} /> {t('Ver categorias')}
              </button>
              <p className="muted small">
                {t('Libera após o prazo ({data}) ou quando o último usuário finalizar — {n}/{total} finalizaram.', {
                  data: tDate(data.labels.deadline),
                  n: data.finalizedCount,
                  total: data.totalUsers,
                })}
              </p>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
