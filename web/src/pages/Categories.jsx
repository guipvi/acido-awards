import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';
import Toast from '../components/Toast.jsx';
import { ArrowLeftIcon, ChevronLeftIcon, ChevronRightIcon, LockIcon, TrophyIcon } from '../components/Icons.jsx';

const CARD_THEMES = ['theme-yellow', 'theme-blue', 'theme-pink', 'theme-green', 'theme-purple', 'theme-orange'];

export default function Categories() {
  const navigate = useNavigate();
  const { refreshAll } = useAuth();
  const { t } = useLanguage();
  const [cards, setCards] = useState(null);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [index, setIndex] = useState(0);
  const [drag, setDrag] = useState({ active: false, startX: 0, dx: 0 });
  const [toast, setToast] = useState(null);
  const stageRef = useRef(null);

  const cardNames = useMemo(() => (cards || []).map((c) => c.nome), [cards]);
  const trName = useTranslatedNames(cardNames);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api('/categories');
      setCards(res.categories);
      setLocked(false);
      setError('');
    } catch (err) {
      if (err.code === 'CATEGORIES_LOCKED') {
        setLocked(true);
      } else if (err.status === 401) {
        try {
          await refreshAll();
        } catch {
          /* ignore */
        }
        navigate('/', { replace: true });
      } else {
        setError(err.message);
      }
    } finally {
      setLoading(false);
    }
  }, [navigate, refreshAll]);

  useEffect(() => {
    load();
  }, [load]);

  const total = cards?.length || 0;

  const goNext = useCallback(() => {
    if (total < 1) return;
    setIndex((i) => (i + 1) % total);
  }, [total]);

  const goPrev = useCallback(() => {
    if (total < 1) return;
    setIndex((i) => (i - 1 + total) % total);
  }, [total]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'ArrowRight') goNext();
      if (e.key === 'ArrowLeft') goPrev();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goNext, goPrev]);

  function onPointerDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    setDrag({ active: true, startX: e.clientX, dx: 0 });
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* ignore */
    }
  }

  function onPointerMove(e) {
    if (!drag.active) return;
    const dx = e.clientX - drag.startX;
    setDrag((d) => (d.active ? { ...d, dx } : d));
  }

  function finishDrag() {
    if (!drag.active) return;
    const dx = drag.dx;
    setDrag({ active: false, startX: 0, dx: 0 });
    if (dx <= -60) goNext();
    else if (dx >= 60) goPrev();
  }

  if (loading) {
    return (
      <div className="center-box">
        <span className="spinner dark" /> {t('Carregando categorias...')}
      </div>
    );
  }

  if (locked) {
    return (
      <div className="center-box">
        <div className="card locked-card">
          <span className="locked-icon">
            <LockIcon size={34} />
          </span>
          <h2>{t('Categorias ainda bloqueadas')}</h2>
          <p className="muted">
            {t('O botão “Ver categorias” é liberado após o prazo da etapa 3 ou quando o último usuário finalizar suas votações.')}
          </p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
            <ArrowLeftIcon /> {t('Voltar ao dashboard')}
          </button>
        </div>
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

  if (!cards || cards.length === 0) {
    return (
      <div className="center-box">
        <div className="card locked-card">
          <h2>{t('Nenhuma categoria final')}</h2>
          <p className="muted">{t('Ainda não há categorias calculadas para mostrar.')}</p>
          <button type="button" className="btn btn-primary" onClick={() => navigate('/dashboard')}>
            <ArrowLeftIcon /> {t('Voltar ao dashboard')}
          </button>
        </div>
      </div>
    );
  }

  const card = cards[index];
  const theme = CARD_THEMES[index % CARD_THEMES.length];
  const dragStyle = drag.active
    ? { transform: `translateX(${drag.dx}px) rotate(${drag.dx * 0.025}deg)`, transition: 'none' }
    : {
        transform: `translateX(${drag.dx}px)`,
        transition: 'transform 260ms cubic-bezier(.2,.9,.3,1.2)',
      };

  return (
    <div className="page page-categories">
      <Toast message={toast?.message} tone={toast?.tone} onClose={() => setToast(null)} />

      <div className="categories-head">
        <button type="button" className="btn btn-ghost" onClick={() => navigate('/dashboard')}>
          <ArrowLeftIcon /> {t('Dashboard')}
        </button>
        <div className="categories-title">
          <span className="eyebrow">{t('Premiação')}</span>
          <h1>{t('Categorias premiadas')}</h1>
          <p className="muted">{t('Em ordem alfabética — deslize os cards para a esquerda ou para a direita.')}</p>
        </div>
        <div className="counter-pill counter-pink">
          <span className="counter-num">{index + 1}</span>
          <span>/ {cards.length}</span>
        </div>
      </div>

      <div className="carousel-wrap">
        <button type="button" className="carousel-arrow left" onClick={goPrev} aria-label={t('Categoria anterior')}>
          <ChevronLeftIcon size={28} />
        </button>

        <div
          ref={stageRef}
          className="carousel-stage"
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onPointerLeave={(e) => {
            if (drag.active && e.buttons === 0) finishDrag();
          }}
        >
          <article
            key={card.id}
            className={`prize-card ${theme} ${drag.active ? 'is-dragging' : ''}`}
            style={dragStyle}
          >
            <div className="prize-top">
              <span className="prize-number">#{String(index + 1).padStart(2, '0')}</span>
              <span className="prize-label">{t('Categoria premiada')}</span>
            </div>

            <h2 className="prize-category">{trName(card.nome)}</h2>

            {card.winner ? (
              <div className="prize-winner">
                {card.winner.foto ? (
                  <div className="prize-photo">
                    <img src={card.winner.foto} alt={t('Foto de {nome}', { nome: card.winner.nome })} draggable="false" />
                  </div>
                ) : null}
                <div className="prize-winner-text">
                  <span className="prize-trophy">
                    <TrophyIcon size={38} />
                    <span>{t('Troféu de vencedor(a)')}</span>
                  </span>
                  <strong className="prize-winner-name">{card.winner.nome}</strong>
                </div>
              </div>
            ) : (
              <div className="prize-no-winner">{t('Ainda sem vencedor(a) nesta categoria.')}</div>
            )}

            <div className="prize-shine" aria-hidden="true" />
          </article>
        </div>

        <button type="button" className="carousel-arrow right" onClick={goNext} aria-label={t('Próxima categoria')}>
          <ChevronRightIcon size={28} />
        </button>
      </div>

      <div className="carousel-dots" role="tablist" aria-label={t('Escolher card')}>
        {cards.map((c, i) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={i === index}
            aria-label={t('Ir para {nome}', { nome: trName(c.nome) })}
            className={`carousel-dot ${i === index ? 'active' : ''}`}
            onClick={() => setIndex(i)}
          />
        ))}
      </div>
      <p className="swipe-hint">{t('Deslize para os lados ou use as setas do teclado ← →')}</p>
    </div>
  );
}
