import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth, useServerNow, computeStage } from '../context/AuthContext.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import { CheckIcon, ClockIcon } from '../components/Icons.jsx';

export default function Stage3() {
  const { config, refreshAll, refreshMe } = useAuth();
  const { t, tDate } = useLanguage();
  const navigate = useNavigate();
  const now = useServerNow(1000);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [popupUserId, setPopupUserId] = useState(null);
  const [busyKey, setBusyKey] = useState(null);
  const [popupError, setPopupError] = useState('');
  const [continuing, setContinuing] = useState(false);
  const [toast, setToast] = useState(null);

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

  const load = useCallback(async () => {
    try {
      const res = await api('/stage3');
      setData(res);
      setPageError('');
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        await redirectAway(err);
      } else {
        setPageError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [redirectAway]);

  useEffect(() => {
    load();
  }, [load]);

  const liveStage = config && now ? computeStage(now, config.deadlines) : null;
  useEffect(() => {
    if (liveStage && liveStage !== 'etapa3' && data) {
      // O prazo da etapa terminou enquanto a página estava aberta
      redirectAway({ redirect: '/' });
    }
  }, [liveStage, data, redirectAway]);

  const rawCategoryNames = useMemo(() => (data?.categories || []).map((c) => c.name), [data]);
  const trName = useTranslatedNames(rawCategoryNames);

  const categoryMap = useMemo(() => {
    const m = new Map();
    for (const c of data?.categories || []) m.set(c.id, c.name);
    return m;
  }, [data]);

  const catLabel = useCallback(
    (id) => {
      const raw = categoryMap.get(id);
      return raw ? trName(raw) : t('Categoria');
    },
    [categoryMap, trName, t]
  );

  // Cada categoria só pode ser usada uma vez pelo mesmo eleitor, em um único usuário.
  const categoryUsage = useMemo(() => {
    const m = new Map();
    for (const u of data?.users || []) {
      for (const aid of u.selections) m.set(aid, u);
    }
    return m;
  }, [data]);

  const freeNowLive = data ? now.getTime() >= new Date(data.deadlines.freeAt).getTime() : false;
  const canContinue = data ? freeNowLive || data.allComplete : false;
  const remainingTargets = data ? data.users.filter((u) => u.count < 2).length : 0;
  const popupUser = data?.users.find((u) => u.id === popupUserId) || null;

  async function toggleVote(targetId, awardId, isSelected) {
    if (busyKey) return;
    const target = data.users.find((u) => u.id === targetId);
    if (!isSelected && target && target.count >= 2) {
      setPopupError(t('Você só pode votar no mesmo usuário 2 vezes.'));
      return;
    }
    const usedBy = categoryUsage.get(awardId);
    if (!isSelected && usedBy && usedBy.id !== targetId) {
      setPopupError(
        t('A categoria "{nome}" já foi usada para {outro}. Cada categoria só pode ser usada uma vez na sua votação.', {
          nome: catLabel(awardId),
          outro: usedBy.nome,
        })
      );
      return;
    }
    setPopupError('');
    setBusyKey(`${targetId}:${awardId}`);
    try {
      const res = await api('/stage3/votes', {
        method: 'POST',
        body: { targetUserId: targetId, awardId, selected: !isSelected },
      });
      setData(res);
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        setPopupUserId(null);
        await redirectAway(err);
      } else {
        setPopupError(err.message);
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function resetTarget(targetId, e) {
    if (e) e.stopPropagation();
    if (busyKey) return;
    setPopupError('');
    setBusyKey(`reset:${targetId}`);
    try {
      const res = await api(`/stage3/reset/${targetId}`, { method: 'POST' });
      setData(res);
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        setPopupUserId(null);
        await redirectAway(err);
      } else {
        setToast({ message: err.message, tone: 'error' });
      }
    } finally {
      setBusyKey(null);
    }
  }

  async function handleContinue() {
    if (!canContinue || continuing) return;
    setContinuing(true);
    try {
      const res = await api('/stage3/continue', { method: 'POST' });
      await refreshMe().catch(() => {});
      navigate(res.redirect || '/dashboard');
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setContinuing(false);
    }
  }

  if (loading) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando etapa 3...')}
      </div>
    );
  }

  if (pageError) {
    return (
      <div className="center-box">
        <div className="alert alert-red">{pageError}</div>
        <button type="button" className="btn btn-primary" onClick={load}>
          {t('Tentar novamente')}
        </button>
      </div>
    );
  }

  if (!data) return null;

  const allComplete = data.allComplete;

  return (
    <div className="page page-stage3">
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

      <div className="page-head">
        <div>
          <span className="eyebrow">{t('Etapa 3')}</span>
          <h1>{t('Quem ganha cada categoria?')}</h1>
          <p className="muted">
            {t('Clique no nome de cada usuário e selecione até 2 categorias para ele (você pode votar em si mesmo). Cada categoria só pode ser usada uma vez na sua votação e você só pode votar no mesmo usuário 2 vezes.')}
          </p>
        </div>
        <div className={`counter-pill ${allComplete ? 'counter-done' : ''}`}>
          <span className="counter-num">{data.completeCount}</span>
          <span>/ {data.totalUsers} {t('completos')}</span>
        </div>
      </div>

      <div className="legend legend-stage3">
        <span className="legend-item"><i className="dot dot-blue" /> {t('Menos de 2 categorias')}</span>
        <span className="legend-item"><i className="dot dot-green" /> {t('2 categorias escolhidas')}</span>
      </div>

      <div className="target-grid">
        {data.users.map((u) => {
          const complete = u.count === 2;
          return (
            <button
              key={u.id}
              type="button"
              className={`target-card ${complete ? 'is-complete' : ''}`}
              onClick={() => {
                setPopupError('');
                setPopupUserId(u.id);
              }}
            >
              <span className="target-avatar">
                {u.foto ? (
                  <img src={u.foto} alt={t('Foto de {nome}', { nome: u.nome })} />
                ) : (
                  <span className="avatar-initial">{u.nome.slice(0, 1).toUpperCase()}</span>
                )}
              </span>
              {u.count > 0 && (
                <span
                  className="btn btn-small btn-ghost target-reset"
                  onClick={(e) => resetTarget(u.id, e)}
                  onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); resetTarget(u.id, e); } }}
                  role="button"
                  tabIndex={0}
                  aria-label={t('Resetar votos de {nome}', { nome: u.nome })}
                  title={t('Resetar votos de {nome}', { nome: u.nome })}
                >
                  {t('Resetar')}
                </span>
              )}
              <span className="target-info">
                <span className="target-name">
                  {u.nome}
                  {u.id === data.viewerId && <em> {t('(você)')}</em>}
                </span>
                <span className="target-chips">
                  {u.selections.length === 0 ? (
                    <span className="chip-empty">{t('Nenhuma categoria ainda')}</span>
                  ) : (
                    u.selections.map((aid) => (
                      <span key={aid} className="mini-chip">{catLabel(aid)}</span>
                    ))
                  )}
                </span>
              </span>
              <span className="target-count">
                {complete ? <CheckIcon size={16} /> : null}
                {u.count}/2
              </span>
            </button>
          );
        })}
      </div>

      <div className="sticky-actions">
        <div className="sticky-actions-inner">
          <span className="sticky-hint">
            {allComplete ? (
              t('Você deu 2 votos para cada usuário. Pode continuar!')
            ) : canContinue ? (
              <>
                <ClockIcon size={16} />{' '}
                {t('Já passou das 00h de 31/12: o Continuar está liberado mesmo com votos parciais.')}
              </>
            ) : remainingTargets === 1 ? (
              t('Falta {n} usuário com 2 votos. O botão também libera a partir de {data}.', {
                n: remainingTargets,
                data: tDate(data.labels.freeAt),
              })
            ) : (
              t('Faltam {n} usuários com 2 votos. O botão também libera a partir de {data}.', {
                n: remainingTargets,
                data: tDate(data.labels.freeAt),
              })
            )}
          </span>
          <button
            type="button"
            className="btn btn-big btn-primary"
            disabled={!canContinue || continuing}
            onClick={handleContinue}
          >
            {continuing ? t('Aguarde...') : t('Continuar')}
          </button>
        </div>
      </div>

      {popupUser && (
        <Modal
          title={t('Categorias para {nome}', { nome: popupUser.nome })}
          size="lg"
          onClose={() => {
            setPopupUserId(null);
            setPopupError('');
          }}
          footer={
            <>
              <span className="popup-count">
                {t('{n}/2 selecionadas', { n: popupUser.count })}
              </span>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => {
                  setPopupUserId(null);
                  setPopupError('');
                }}
              >
                {t('Fechar')}
              </button>
            </>
          }
        >
          <p className="modal-lead">
            {t(
              'Selecione até 2 categorias para {nome}. As escolhas são salvas na hora; clique de novo para desmarcar. Categorias já usadas para outros usuários aparecem indisponíveis.',
              { nome: popupUser.nome }
            )}
          </p>
          {popupError && <p className="form-error popup-error">{popupError}</p>}
          <div className="category-pick-grid">
            {data.categories.map((c) => {
              const isSel = popupUser.selections.includes(c.id);
              const busy = busyKey === `${popupUser.id}:${c.id}`;
              const usedBy = categoryUsage.get(c.id);
              const usedElsewhere = usedBy && usedBy.id !== popupUser.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`pick-tile ${isSel ? 'is-selected' : ''} ${busy ? 'is-busy' : ''} ${usedElsewhere ? 'is-used' : ''}`}
                  onClick={() => toggleVote(popupUser.id, c.id, isSel)}
                  aria-pressed={isSel}
                  disabled={!!busyKey || usedElsewhere}
                  title={usedElsewhere ? t('Já usada para {nome}', { nome: usedBy.nome }) : undefined}
                >
                  <span className="tile-check">{isSel ? <CheckIcon size={16} /> : null}</span>
                  <span className="tile-text">
                    <span>{trName(c.name)}</span>
                    {usedElsewhere && (
                      <span className="tile-used">{t('Usada para {nome}', { nome: usedBy.nome })}</span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </Modal>
      )}
    </div>
  );
}
