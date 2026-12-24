import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';
import { api } from '../api.js';
import Modal from '../components/Modal.jsx';
import Toast from '../components/Toast.jsx';
import InconsistencyModal from '../components/InconsistencyModal.jsx';
import { CheckIcon } from '../components/Icons.jsx';

const LIMIT = 6;

export default function Stage2() {
  const { user, refreshAll } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const [phase, setPhase] = useState(null);
  const [part1Data, setPart1Data] = useState(null);
  const [selected, setSelected] = useState(() => new Set());
  const [part2Data, setPart2Data] = useState(null);
  const [part2Selected, setPart2Selected] = useState(() => new Set());
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState('');
  const [tileBusy, setTileBusy] = useState(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [continuing, setContinuing] = useState(false);
  const [introOpen, setIntroOpen] = useState(false);
  const [part2Busy, setPart2Busy] = useState(false);
  const [conflicts, setConflicts] = useState(null);
  const [keepBusy, setKeepBusy] = useState(false);
  const [toast, setToast] = useState(null);

  const introKey = `acido_intro_etapa2_v1_${user?.id || 'anon'}`;

  const names = useMemo(() => {
    const list = [];
    for (const a of part1Data?.awards || []) list.push(a.nome);
    if (part2Data?.award?.nome) list.push(part2Data.award.nome);
    for (const a of part2Data?.awards || []) list.push(a.nome);
    return list;
  }, [part1Data, part2Data]);
  const trName = useTranslatedNames(names);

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

  const loadPart2 = useCallback(async () => {
    try {
      const res = await api('/stage2/part2');
      if (res.done) {
        navigate('/dashboard', { replace: true });
        return;
      }
      setPart2Data(res);
      setPart2Selected(new Set(res.relatedIds || []));
      setPhase('part2');
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        await redirectAway(err);
      } else {
        setPageError(err.message);
      }
    }
  }, [navigate, redirectAway]);

  const load = useCallback(async () => {
    setLoading(true);
    setPageError('');
    try {
      const res = await api('/stage2');
      if (res.phase === 'done') {
        navigate('/dashboard', { replace: true });
        return;
      }
      if (res.phase === 'part2') {
        await loadPart2();
        return;
      }
      setPart1Data(res);
      setSelected(new Set(res.selections || []));
      setPhase('part1');
      if (!localStorage.getItem(introKey)) setIntroOpen(true);
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        await redirectAway(err);
      } else {
        setPageError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [introKey, loadPart2, navigate, redirectAway]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissIntro = () => {
    localStorage.setItem(introKey, '1');
    setIntroOpen(false);
  };

  async function toggleAward(award) {
    if (tileBusy) return;
    const isSelected = selected.has(award.id);
    if (!isSelected && selected.size >= LIMIT) {
      setToast({ message: t('Você já selecionou 6 categorias. Desmarque uma para trocar.'), tone: 'warn' });
      return;
    }
    setTileBusy(award.id);
    try {
      const res = isSelected
        ? await api(`/stage2/selections/${award.id}`, { method: 'DELETE' })
        : await api(`/stage2/selections/${award.id}`, { method: 'POST' });
      setSelected(new Set(res.selections));
    } catch (err) {
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setTileBusy(null);
    }
  }

  async function confirmContinue() {
    setContinuing(true);
    try {
      await api('/stage2/continue', { method: 'POST' });
      setConfirmOpen(false);
      await loadPart2();
    } catch (err) {
      setConfirmOpen(false);
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setContinuing(false);
    }
  }

  async function confirmReset() {
    setResetBusy(true);
    try {
      await api('/stage2/reset', { method: 'POST' });
      setResetConfirmOpen(false);
      await load();
    } catch (err) {
      setResetConfirmOpen(false);
      if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) await redirectAway(err);
      else setToast({ message: err.message, tone: 'error' });
    } finally {
      setResetBusy(false);
    }
  }

  async function submitPart2({ skip = false, confirm = false } = {}) {
    if (!part2Data) return;
    const payload = {
      awardId: part2Data.award.id,
      relatedAwardIds: skip ? [] : [...part2Selected],
      skip,
      confirmInconsistency: confirm,
    };
    try {
      const res = await api('/stage2/part2/continue', { method: 'POST', body: payload });
      if (res.inconsistency) {
        setConflicts({ awardName: part2Data.award.nome, conflicts: res.conflicts });
        return;
      }
      setConflicts(null);
      if (res.done) {
        navigate('/dashboard', { replace: true });
        return;
      }
      await loadPart2();
    } catch (err) {
      if (err.code === 'OUTDATED') {
        await loadPart2();
        setToast({ message: t('A categoria atual mudou. Recarregamos a página para você.'), tone: 'info' });
      } else if (err.code === 'STAGE_CLOSED' || err.status === 401 || err.redirect) {
        await redirectAway(err);
      } else {
        setToast({ message: err.message, tone: 'error' });
      }
    }
  }

  async function handlePart2Continue() {
    if (part2Busy) return;
    setPart2Busy(true);
    await submitPart2({ skip: false, confirm: false });
    setPart2Busy(false);
  }

  async function handlePart2Skip() {
    if (part2Busy) return;
    setPart2Busy(true);
    await submitPart2({ skip: true, confirm: false });
    setPart2Busy(false);
  }

  async function handleKeepConflicts() {
    setKeepBusy(true);
    await submitPart2({ skip: false, confirm: true });
    setKeepBusy(false);
  }

  // Mantém a categoria atual em destaque quando o índice muda
  const part2Steps = useMemo(() => {
    if (!part2Data) return [];
    return Array.from({ length: part2Data.total }, (_, i) => i);
  }, [part2Data]);

  if (loading) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando etapa 2...')}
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

  if (phase === 'part1' && part1Data) {
    const count = selected.size;
    return (
      <div className="page page-stage2">
        <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

        <div className="page-head">
          <div>
            <span className="eyebrow">{t('Etapa 2 · Parte 1')}</span>
            <h1>{t('Vote nas 6 categorias definitivas')}</h1>
            <p className="muted">
              {t(
                'Das {n} categorias propostas, escolha as 6 que devem disputar a premiação. Clique para selecionar e clique de novo para desmarcar.',
                { n: part1Data.awards.length }
              )}
            </p>
          </div>
          <div className="row gap-sm">
            {count > 0 && (
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => setResetConfirmOpen(true)}
              >
                {t('Resetar')}
              </button>
            )}
            <div className={`counter-pill ${count === LIMIT ? 'counter-done' : ''}`}>
              <span className="counter-num">{count}</span>
              <span>/ {LIMIT} {t('selecionadas')}</span>
            </div>
          </div>
        </div>

        <div className="stage2-toolbar">
          <div className="legend">
            <span className="legend-item"><i className="dot dot-blue" /> {t('Não selecionada')}</span>
            <span className="legend-item"><i className="dot dot-green" /> {t('Selecionada')}</span>
          </div>
          <div className="progress-track" aria-hidden="true">
            <div className="progress-fill blue" style={{ width: `${(count / LIMIT) * 100}%` }} />
          </div>
        </div>

        <div className="award-grid">
          {part1Data.awards.map((a) => {
            const isSel = selected.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                className={`award-tile ${isSel ? 'is-selected' : ''} ${tileBusy === a.id ? 'is-busy' : ''}`}
                onClick={() => toggleAward(a)}
                aria-pressed={isSel}
                disabled={tileBusy === a.id}
              >
                <span className="tile-check">{isSel ? <CheckIcon size={18} /> : null}</span>
                <span className="tile-name">{trName(a.nome)}</span>
                <span className="tile-meta">{t('proposta de {nome}', { nome: a.proposer })}</span>
              </button>
            );
          })}
        </div>

        <div className="sticky-actions">
          <div className="sticky-actions-inner">
            <span className="sticky-hint">
              {count === LIMIT
                ? t('Tudo certo! Você selecionou 6 categorias.')
                : LIMIT - count === 1
                  ? t('Selecione mais {n} categoria para liberar o botão.', { n: 1 })
                  : t('Selecione mais {n} categorias para liberar o botão.', { n: LIMIT - count })}
            </span>
            <button
              type="button"
              className="btn btn-big btn-primary"
              disabled={count !== LIMIT}
              onClick={() => setConfirmOpen(true)}
            >
              {t('Continuar')}
            </button>
          </div>
        </div>

        {introOpen && (
          <Modal
            title={t('Antes de votar')}
            size="md"
            hideClose
            icon={<span className="modal-emoji">👀</span>}
            footer={
              <button type="button" className="btn btn-primary btn-big" onClick={dismissIntro}>
                {t('Entendi, vamos lá')}
              </button>
            }
          >
            <p className="modal-lead">
              {t('Se você perceber que existem categorias repetidas ou que são conceitualmente a mesma coisa, selecione apenas uma delas.')}
            </p>
            <p className="modal-lead">
              {t('Na parte 2 desta etapa você terá a chance de indicar quais categorias devem ser mescladas.')}
            </p>
          </Modal>
        )}

        {confirmOpen && (
          <Modal
            title={t('Tem certeza?')}
            size="md"
            onClose={continuing ? undefined : () => setConfirmOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-big"
                  onClick={() => setConfirmOpen(false)}
                  disabled={continuing}
                >
                  {t('Não')}
                </button>
                <button type="button" className="btn btn-primary btn-big" onClick={confirmContinue} disabled={continuing}>
                  {continuing ? t('Avançando...') : t('Sim')}
                </button>
              </>
            }
          >
            <p className="modal-lead">
              {t('Não selecione categorias repetidas ou conceitualmente iguais: seu voto será redundante e não contabilizará duas vezes.')}
            </p>
            <p className="modal-lead">
              {t('Você entendeu e deseja continuar para a parte 2?')}
            </p>
          </Modal>
        )}

        {resetConfirmOpen && (
          <Modal
            title={t('Tem certeza?')}
            size="md"
            onClose={resetBusy ? undefined : () => setResetConfirmOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-big"
                  onClick={() => setResetConfirmOpen(false)}
                  disabled={resetBusy}
                >
                  {t('Não')}
                </button>
                <button type="button" className="btn btn-primary btn-big" onClick={confirmReset} disabled={resetBusy}>
                  {resetBusy ? t('Avançando...') : t('Sim')}
                </button>
              </>
            }
          >
            <p className="modal-lead">
              {t('Isso removerá todas as suas seleções e relações da etapa 2. Você poderá recomeçar a etapa 2.')}
            </p>
          </Modal>
        )}
      </div>
    );
  }

  if (phase === 'part2' && part2Data) {
    const currentName = trName(part2Data.award.nome);
    return (
      <div className="page page-stage2">
        <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

        <div className="page-head">
          <div>
            <span className="eyebrow">{t('Etapa 2 · Parte 2')}</span>
            <h1>{t('Essa categoria é a mesma que outra?')}</h1>
            <p className="muted">
              {t('Você terá uma tela para cada categoria que votou. Selecione todas as categorias que acha que são a mesma coisa e devem ter os votos mesclados — ou pule para não registrar relações.')}
            </p>
          </div>
          <div className="row gap-sm">
            {part2Selected.size > 0 && (
              <button
                type="button"
                className="btn btn-small btn-ghost"
                onClick={() => setResetConfirmOpen(true)}
              >
                {t('Resetar')}
              </button>
            )}
            <div className="counter-pill">
              <span className="counter-num">{part2Data.index + 1}</span>
              <span>/ {part2Data.total}</span>
            </div>
          </div>
        </div>

        <div className="part2-steps" aria-label={t('Progresso da parte 2')}>
          {part2Steps.map((i) => (
            <span
              key={i}
              className={`part2-step ${i < part2Data.index ? 'done' : ''} ${i === part2Data.index ? 'current' : ''}`}
            >
              {i < part2Data.index ? '✓' : i + 1}
            </span>
          ))}
        </div>

        <section className="current-award-banner">
          <span className="banner-label">{t('Categoria analisada')}</span>
          <strong>{currentName}</strong>
        </section>

        <p className="part2-instruction">
          {t(
            'Marque abaixo as categorias que você considera a mesma coisa que {nome}. Você pode selecionar qualquer quantidade.',
            { nome: currentName }
          )}
        </p>

        <div className="award-grid">
          {part2Data.awards.map((a) => {
            const isSel = part2Selected.has(a.id);
            return (
              <button
                key={a.id}
                type="button"
                className={`award-tile ${isSel ? 'is-selected' : ''}`}
                onClick={() => {
                  setPart2Selected((prev) => {
                    const next = new Set(prev);
                    if (next.has(a.id)) next.delete(a.id);
                    else next.add(a.id);
                    return next;
                  });
                }}
                aria-pressed={isSel}
                disabled={part2Busy || keepBusy}
              >
                <span className="tile-check">{isSel ? <CheckIcon size={18} /> : null}</span>
                <span className="tile-name">{trName(a.nome)}</span>
                <span className="tile-meta">{t('proposta de {nome}', { nome: a.proposer })}</span>
              </button>
            );
          })}
        </div>

        <div className="sticky-actions">
          <div className="sticky-actions-inner">
            <span className="sticky-hint">
              {part2Selected.size === 0
                ? t('Nenhuma relação marcada. Você pode continuar ou pular.')
                : part2Selected.size === 1
                  ? t('{n} categoria marcada como a mesma coisa.', { n: part2Selected.size })
                  : t('{n} categorias marcadas como a mesma coisa.', { n: part2Selected.size })}
            </span>
            <div className="row gap-sm wrap end">
              <button type="button" className="btn btn-ghost btn-big" onClick={handlePart2Skip} disabled={part2Busy || keepBusy}>
                {part2Busy ? t('Aguarde...') : t('Pular')}
              </button>
              <button type="button" className="btn btn-primary btn-big" onClick={handlePart2Continue} disabled={part2Busy || keepBusy}>
                {part2Busy ? t('Salvando...') : t('Continuar')}
              </button>
            </div>
          </div>
        </div>

        {conflicts && (
          <InconsistencyModal
            conflicts={conflicts.conflicts}
            awardName={conflicts.awardName}
            onCancel={() => setConflicts(null)}
            onKeep={handleKeepConflicts}
            busy={keepBusy}
            keepLabel={t('Manter alterações')}
          />
        )}

        {resetConfirmOpen && (
          <Modal
            title={t('Tem certeza?')}
            size="md"
            onClose={resetBusy ? undefined : () => setResetConfirmOpen(false)}
            footer={
              <>
                <button
                  type="button"
                  className="btn btn-ghost btn-big"
                  onClick={() => setResetConfirmOpen(false)}
                  disabled={resetBusy}
                >
                  {t('Não')}
                </button>
                <button type="button" className="btn btn-primary btn-big" onClick={confirmReset} disabled={resetBusy}>
                  {resetBusy ? t('Avançando...') : t('Sim')}
                </button>
              </>
            }
          >
            <p className="modal-lead">
              {t('Isso removerá todas as suas seleções e relações da etapa 2. Você poderá recomeçar a etapa 2.')}
            </p>
          </Modal>
        )}
      </div>
    );
  }

  return null;
}
