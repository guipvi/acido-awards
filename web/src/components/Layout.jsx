import { useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth, useServerNow, computeStage } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { api, fileToDataUrl, stageLabel } from '../api.js';
import Modal from './Modal.jsx';
import LangSwitch from './LangSwitch.jsx';
import { CameraIcon, LogOutIcon, TrophyIcon } from './Icons.jsx';

function formatMockNow(config, lang) {
  if (!config?.mockNow) return '';
  try {
    return new Intl.DateTimeFormat(lang === 'es' ? 'es-ES' : 'pt-BR', {
      timeZone: config.timezone || 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(config.mockNow));
  } catch {
    return '';
  }
}

export default function Layout() {
  const { user, config, logout, refreshMe } = useAuth();
  const { lang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const now = useServerNow(5000);
  const [photoOpen, setPhotoOpen] = useState(false);
  const [preview, setPreview] = useState(null);
  const [savingPhoto, setSavingPhoto] = useState(false);
  const [photoError, setPhotoError] = useState('');
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const liveStage = config ? computeStage(now, config.deadlines) : 'etapa1';
  const onMockPage = location.pathname === '/mock';

  async function handleLogout() {
    await logout();
    navigate('/');
  }

  async function handleResetStage2() {
    if (!window.confirm(t('Isso removerá todas as suas seleções e relações da etapa 2. Você poderá recomeçar a etapa 2.'))) return;
    try {
      await api('/stage2/reset', { method: 'POST' });
      window.location.href = '/etapa2';
    } catch (err) {
      window.alert(err.message || t('Erro interno do servidor.'));
    }
  }

  function openPhotoModal() {
    setPreview(user?.foto || null);
    setPhotoError('');
    setPhotoOpen(true);
  }

  async function onPickFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const dataUrl = await fileToDataUrl(file);
      setPreview(dataUrl);
      setPhotoError('');
    } catch (err) {
      setPhotoError(err.message);
    }
    e.target.value = '';
  }

  async function savePhoto(foto) {
    setSavingPhoto(true);
    setPhotoError('');
    try {
      await api('/me/photo', { method: 'PUT', body: { foto } });
      await refreshMe();
      setPhotoOpen(false);
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setSavingPhoto(false);
    }
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <Link to="/" className="brand" aria-label={t('Ácido Awards - início')}>
          <span className="brand-badge">
            <TrophyIcon size={26} />
          </span>
          <span className="brand-text">
            Ácido <span>Awards</span>
          </span>
        </Link>

        <div className="topbar-right">
          <LangSwitch />
          {config && (
            <span className={`stage-pill stage-pill-${liveStage}`}>{t(stageLabel(liveStage))}</span>
          )}
          {config?.mockActive && (
            <Link to="/mock" className="mock-badge" title={t('Relógio simulado — abrir painel de mocks')}>
              ⏱ {t('Simulado: {data}', { data: formatMockNow(config, lang) })}
            </Link>
          )}
          {user && !onMockPage && (
            <div className="user-chip">
              <button
                type="button"
                className="avatar-btn"
                onClick={openPhotoModal}
                title={t('Alterar minha foto')}
                aria-label={t('Alterar minha foto')}
              >
                {user.foto ? (
                  <img src={user.foto} alt={t('Foto de {nome}', { nome: user.nome })} />
                ) : (
                  <span className="avatar-initial">{user.nome.slice(0, 1).toUpperCase()}</span>
                )}
                <span className="avatar-cam">
                  <CameraIcon size={12} />
                </span>
              </button>
              {(liveStage === 'etapa2') && (
                <button type="button" className="btn btn-small btn-ghost" onClick={handleResetStage2} title={t('Resetar votos da etapa 2')}>
                  {t('Resetar')}
                </button>
              )}
              <span className="user-name">{user.nome}</span>
              <button type="button" className="btn btn-small btn-ghost" onClick={handleLogout}>
                <LogOutIcon size={16} /> {t('Sair')}
              </button>
            </div>
          )}
          {!user && !onMockPage && config?.mockEnabled && (
            <Link to="/mock" className="btn btn-small btn-ghost">
              {t('Mocks de teste')}
            </Link>
          )}
        </div>
      </header>

      <main className="page-wrap">
        <Outlet />
      </main>

      {photoOpen && (
        <Modal
          title={t('Minha foto')}
          size="sm"
          onClose={savingPhoto ? undefined : () => setPhotoOpen(false)}
          footer={
            <>
              {preview && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => savePhoto(null)}
                  disabled={savingPhoto}
                >
                  {t('Remover foto')}
                </button>
              )}
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => savePhoto(preview)}
                disabled={savingPhoto}
              >
                {savingPhoto ? t('Salvando...') : t('Salvar foto')}
              </button>
            </>
          }
        >
          <div className="photo-modal">
            <div className="photo-preview">
              {preview ? (
                <img src={preview} alt={t('Pré-visualização da foto')} />
              ) : (
                <span className="avatar-initial large">{user?.nome?.slice(0, 1).toUpperCase()}</span>
              )}
            </div>
            <p className="muted">
              {t('Sua foto aparece no seu avatar e nos cards finais caso você vença alguma categoria.')}
            </p>
            <input
              ref={fileRef}
              type="file"
              accept="image/png,image/jpeg,image/webp,image/gif"
              onChange={onPickFile}
              style={{ display: 'none' }}
            />
            <input
              ref={cameraRef}
              type="file"
              accept="image/*"
              capture="user"
              onChange={onPickFile}
              style={{ display: 'none' }}
            />
            <div className="row gap-sm">
              <button type="button" className="btn btn-yellow" onClick={() => cameraRef.current?.click()}>
                <CameraIcon /> {t('Tirar foto')}
              </button>
              <button type="button" className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
                {t('Escolher imagem')}
              </button>
            </div>
            {photoError && <p className="form-error">{photoError}</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
