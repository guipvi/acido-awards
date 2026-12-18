import { useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext.jsx';
import { XIcon } from './Icons.jsx';

export default function Modal({ title, children, footer, onClose, size = 'md', icon = null, hideClose = false }) {
  const { t } = useLanguage();
  useEffect(() => {
    if (!onClose) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" role="dialog" aria-modal="true" aria-label={title || t('Janela')}>
      <div className={`modal-card modal-${size}`}>
        {(title || onClose) && (
          <div className="modal-head">
            <h2 className="modal-title">
              {icon}
              <span>{title}</span>
            </h2>
            {!hideClose && onClose && (
              <button type="button" className="icon-btn" onClick={onClose} aria-label={t('Fechar')}>
                <XIcon />
              </button>
            )}
          </div>
        )}
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}
