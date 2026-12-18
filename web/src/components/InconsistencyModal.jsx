import Modal from './Modal.jsx';
import { useLanguage, useTranslatedNames } from '../context/LanguageContext.jsx';

export default function InconsistencyModal({ conflicts, awardName, onKeep, onCancel, busy, keepLabel }) {
  const { t } = useLanguage();
  const names = [awardName, ...(conflicts || []).map((c) => c.nome)].filter(Boolean);
  const trName = useTranslatedNames(names);

  return (
    <Modal
      title={t('Respostas inconsistentes')}
      size="md"
      onClose={busy ? undefined : onCancel}
      hideClose={busy}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onCancel} disabled={busy}>
            {t('Cancelar')}
          </button>
          <button type="button" className="btn btn-danger" onClick={onKeep} disabled={busy}>
            {busy ? t('Salvando...') : keepLabel || t('Manter alterações')}
          </button>
        </>
      }
    >
      <p className="modal-lead">
        {t('Ao analisar {nome}, você mudou respostas que já havia dado para estas categorias:', {
          nome: trName(awardName),
        })}
      </p>
      <ul className="conflict-list">
        {conflicts.map((c) => (
          <li key={c.awardId} className="conflict-item">
            <strong>{trName(c.nome)}</strong>
            <span>
              {c.existing
                ? t('Você já havia dito que tem relação; agora está dizendo que não tem.')
                : t('Você já havia dito que não tem relação; agora está dizendo que tem.')}
            </span>
          </li>
        ))}
      </ul>
      <p className="modal-lead">
        {t('Deseja manter essas últimas alterações? Se cancelar, o pop-up fecha e você continua na mesma página.')}
      </p>
    </Modal>
  );
}
