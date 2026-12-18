import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useLanguage } from '../context/LanguageContext.jsx';
import { api, fileToDataUrl } from '../api.js';
import { CameraIcon, LockIcon, SparklesIcon, TrophyIcon, XIcon } from '../components/Icons.jsx';

export default function Login() {
  const { config, applyAuth } = useAuth();
  const { t, tDate } = useLanguage();
  const navigate = useNavigate();
  const [tab, setTab] = useState('login');
  const [nome, setNome] = useState('');
  const [senha, setSenha] = useState('');
  const [foto, setFoto] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const fileRef = useRef(null);
  const cameraRef = useRef(null);

  const deviceLocked = !!config?.deviceLocked;
  const mockActive = !!config?.mockActive;

  function switchTab(next) {
    setTab(next);
    setError('');
  }

  async function onPickPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      setFoto(await fileToDataUrl(file));
      setError('');
    } catch (err) {
      setError(err.message);
    }
    e.target.value = '';
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError('');
    if (tab === 'register' && deviceLocked) {
      setError(t('Este dispositivo já está registrado. Faça login com o usuário já cadastrado.'));
      return;
    }
    setBusy(true);
    try {
      const res =
        tab === 'login'
          ? await api('/auth/login', { method: 'POST', body: { nome, senha } })
          : await api('/auth/register', { method: 'POST', body: { nome, senha, foto } });
      const target = await applyAuth(res);
      navigate(target || '/', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const steps = [
    {
      n: '1',
      title: t('Propostas'),
      date: tDate(config?.labels?.etapa1Deadline || '23/12'),
      text: t('Cada um propõe suas categorias de awards.'),
      active: config?.stage === 'etapa1',
    },
    {
      n: '2',
      title: t('Votação e mesclagem'),
      date: tDate(config?.labels?.etapa2Deadline || '29/12'),
      text: t('Escolha 6 categorias e indique as que são a mesma coisa.'),
      active: config?.stage === 'etapa2',
    },
    {
      n: '3',
      title: t('Premiação'),
      date: tDate(config?.labels?.etapa3Deadline || '01/01 às 05:00'),
      text: t('Vote em quem ganha cada categoria e veja os vencedores.'),
      active: config?.stage === 'etapa3' || config?.stage === 'final',
    },
  ];

  return (
    <div className="login-page">
      <section className="login-hero">
        <div className="hero-sticker">
          <SparklesIcon size={20} /> {t('Brincadeira de Ano Novo')}
        </div>
        <h1 className="hero-title">
          <span className="title-box t-yellow">Ácido</span>
          <span className="title-box t-pink">Awards</span>
        </h1>
        <p className="hero-sub">
          {t('O gerenciador oficial da nossa premiação de fim de ano: proponha categorias, vote, mescle ideias parecidas e descubra quem leva cada troféu.')}
        </p>

        <div className="steps-strip">
          {steps.map((s) => (
            <div key={s.n} className={`step-card ${s.active ? 'step-active' : ''}`}>
              <span className="step-num">{s.n}</span>
              <div>
                <strong>{s.title}</strong>
                <span className="step-date">{s.date}</span>
                <p>{s.text}</p>
              </div>
            </div>
          ))}
        </div>

        {mockActive && (
          <div className="mock-notice">
            <span>
              <strong>{t('Ambiente de teste ativo:')}</strong>{' '}
              {t('o relógio está simulado. Use o painel de mocks para carregar cada etapa.')}
            </span>
            <Link to="/mock" className="btn btn-small btn-yellow">
              {t('Abrir mocks')}
            </Link>
          </div>
        )}
      </section>

      <section className="login-panel">
        <div className="auth-card">
          <div className="auth-tabs" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'login'}
              className={tab === 'login' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => switchTab('login')}
            >
              {t('Entrar')}
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'register'}
              className={tab === 'register' ? 'auth-tab active' : 'auth-tab'}
              onClick={() => switchTab('register')}
            >
              {t('Cadastrar')}
            </button>
          </div>

          <div className="auth-card-head">
            <span className="auth-icon">
              <TrophyIcon size={34} />
            </span>
            <div>
              <h2>{tab === 'login' ? t('Bem-vindo(a) de volta!') : t('Crie sua conta')}</h2>
              <p className="muted">
                {tab === 'login'
                  ? t('Entre com seu nome e senha para continuar.')
                  : t('Apenas um cadastro por dispositivo. Você pode se cadastrar em qualquer etapa e participar a partir de então.')}
              </p>
            </div>
          </div>

          {tab === 'register' && deviceLocked && (
            <div className="alert alert-red">
              <LockIcon size={20} />
              <span>
                {t('Este dispositivo já está registrado. Faça login com o usuário já cadastrado — não é possível criar outra conta aqui.')}
              </span>
            </div>
          )}

          {tab === 'register' && !deviceLocked && (
            <div className="alert alert-blue">
              <LockIcon size={20} />
              <span>{t('Cada dispositivo pode cadastrar apenas um usuário.')}</span>
            </div>
          )}

          <form onSubmit={onSubmit} className="auth-form">
            <label className="field">
              <span>{t('Nome')}</span>
              <input
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                placeholder={t('Como você aparece no grupo')}
                autoComplete="username"
                maxLength={40}
                required
              />
            </label>
            <label className="field">
              <span>{t('Senha')}</span>
              <input
                type="password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                placeholder={t('Mínimo de 4 caracteres')}
                autoComplete={tab === 'login' ? 'current-password' : 'new-password'}
                maxLength={100}
                required
              />
            </label>

            {tab === 'register' && (
              <div className="photo-field">
                <div className="photo-preview small">
                  {foto ? (
                    <img src={foto} alt={t('Pré-visualização da foto')} />
                  ) : (
                    <span className="avatar-initial">{nome.slice(0, 1).toUpperCase() || '?'}</span>
                  )}
                </div>
                <div className="photo-field-info">
                  <strong>{t('Foto (opcional)')}</strong>
                  <span className="muted">{t('Aparece nos cards se você vencer uma categoria.')}</span>
                  <div className="row gap-sm">
                    <input
                      ref={cameraRef}
                      type="file"
                      accept="image/*"
                      capture="user"
                      onChange={onPickPhoto}
                      style={{ display: 'none' }}
                    />
                    <input
                      ref={fileRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/gif"
                      onChange={onPickPhoto}
                      style={{ display: 'none' }}
                    />
                    <button
                      type="button"
                      className="btn btn-small btn-yellow"
                      onClick={() => cameraRef.current?.click()}
                      disabled={deviceLocked}
                    >
                      <CameraIcon size={15} /> {t('Tirar foto')}
                    </button>
                    <button
                      type="button"
                      className="btn btn-small btn-ghost"
                      onClick={() => fileRef.current?.click()}
                      disabled={deviceLocked}
                    >
                      {t('Escolher foto')}
                    </button>
                    {foto && (
                      <button
                        type="button"
                        className="btn btn-small btn-ghost"
                        onClick={() => setFoto(null)}
                        disabled={deviceLocked}
                      >
                        <XIcon size={14} /> {t('Remover')}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {error && <p className="form-error" role="alert">{error}</p>}

            <button
              type="submit"
              className="btn btn-primary btn-big btn-block"
              disabled={busy || (tab === 'register' && deviceLocked)}
            >
              {busy ? t('Aguarde...') : tab === 'login' ? t('Entrar') : t('Criar conta e começar')}
            </button>
          </form>

          <p className="auth-foot muted">
            {t('É a primeira vez no grupo?')}{' '}
            {tab === 'login' ? t('Cadastre-se na aba') : t('Já tem conta? Use a aba')}{' '}
            <button type="button" className="link-btn" onClick={() => switchTab(tab === 'login' ? 'register' : 'login')}>
              {tab === 'login' ? t('Cadastrar') : t('Entrar')}
            </button>
            .
          </p>
        </div>
      </section>
    </div>
  );
}
