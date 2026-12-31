import React, { useEffect, useId, useRef } from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { useFocusTrap } from '@/hooks/useFocusTrap';
import styles from './UIExtras.module.css';

export interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
  className?: string;
}

export const Modal: React.FC<ModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  className = '',
}) => {
  const { t } = useLanguage();
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);

  useFocusTrap(dialogRef, isOpen, onClose);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className={styles.modalOverlay}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby={title ? titleId : undefined}
      aria-label={!title ? t('modal_dialog_label', 'Dialog') : undefined}
    >
      <div ref={dialogRef} className={`${styles.modalCard} ${className}`}>
        <div className={styles.modalHeader}>
          {title ? (
            <h3 id={titleId} className={styles.modalTitle}>
              {title}
            </h3>
          ) : (
            <div />
          )}
          <button
            type="button"
            className={styles.modalCloseBtn}
            onClick={onClose}
            aria-label={t('modal_close', 'Close dialog')}
          >
            ✕
          </button>
        </div>
        <div className={styles.modalBody}>{children}</div>
      </div>
    </div>
  );
};
