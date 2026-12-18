import { useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';

export default function Toast({ message, tone = 'info', onClose }) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!message) return undefined;
    const id = setTimeout(() => onClose?.(), 4200);
    return () => clearTimeout(id);
  }, [message, onClose]);

  if (!message) return null;
  return (
    <div className={`toast toast-${tone}`} role="status">
      <span>{message}</span>
      <button type="button" onClick={onClose} aria-label={t('Fechar aviso')}>
        ×
      </button>
    </div>
  );
}
