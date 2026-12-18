import { useLanguage } from '../context/LanguageContext.jsx';

export default function LangSwitch() {
  const { lang, setLang } = useLanguage();
  return (
    <div className="lang-switch" role="group" aria-label="Idioma / Language">
      <button
        type="button"
        className={lang === 'pt' ? 'active' : ''}
        onClick={() => setLang('pt')}
        aria-pressed={lang === 'pt'}
        title="Português"
      >
        PT
      </button>
      <button
        type="button"
        className={lang === 'es' ? 'active' : ''}
        onClick={() => setLang('es')}
        aria-pressed={lang === 'es'}
        title="Español"
      >
        ES
      </button>
    </div>
  );
}
