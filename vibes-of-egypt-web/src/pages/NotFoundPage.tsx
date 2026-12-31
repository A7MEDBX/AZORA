import React from 'react';
import { useLanguage } from '@/context/LanguageContext';
import { Button } from '@/components/ui';
import { usePageMeta } from '@/hooks/usePageMeta';
import styles from './NotFound.module.css';

export default function NotFoundPage() {
  const { t } = useLanguage();

  usePageMeta({
    title: t('notfound_404_title', 'Lost Among the Sands'),
    description: t(
      'notfound_404_desc',
      'The ancient tomb or sanctuary you are seeking appears to have shifted with the desert winds.'
    ),
    noindex: true,
  });

  return (
    <div className={styles.notFoundWrap}>
      <span className={styles.overline}>{t('notfound_404_overline', 'Error 404 — Desert Mirage')}</span>
      <h1 className={styles.title}>{t('notfound_404_title', 'Lost Among the Sands')}</h1>
      <p className={styles.description}>{t('notfound_404_desc')}</p>
      <Button to="/" variant="primary" size="lg">
        {t('notfound_404_cta', 'Return to the Nile Riverbank')}
      </Button>
    </div>
  );
}
