import React, { Component, ErrorInfo, ReactNode } from 'react';
import { Button } from '@/components/ui';
import { translateStatic } from '@/context/LanguageContext';
import { DEFAULT_LANGUAGE, isSupportedLanguage, type SupportedLanguage } from '@/config/languages';
import styles from './ErrorBoundary.module.css';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error?: Error;
}

function getBoundaryText(key: string, fallback: string): string {
  let lang: SupportedLanguage = DEFAULT_LANGUAGE;
  if (typeof window !== 'undefined') {
    try {
      const saved = window.localStorage.getItem('voe_language');
      if (isSupportedLanguage(saved)) lang = saved;
    } catch {
      // ignore
    }
  }
  return translateStatic(lang, key, fallback);
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
  };

  public static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  public componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('Uncaught error:', error, errorInfo);
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className={styles.boundaryWrap}>
          <span className={styles.overline}>
            {getBoundaryText('error_overline', 'Vibes of Egypt Concierge')}
          </span>
          <h2 className={styles.title}>
            {getBoundaryText('error_title', 'Something interrupted this view')}
          </h2>
          <p className={styles.description}>
            {getBoundaryText(
              'error_desc',
              'Our guest experience team is refreshing the sanctuary records.'
            )}
          </p>
          <div className={styles.btnGroup}>
            <Button
              variant="primary"
              onClick={() => this.setState({ hasError: false })}
            >
              {getBoundaryText('btn_try_again', 'Try Again')}
            </Button>
            <Button variant="secondary" to="/">
              {getBoundaryText('btn_return_home', 'Return Home')}
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
