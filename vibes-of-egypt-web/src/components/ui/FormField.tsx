import React from 'react';
import styles from './UIExtras.module.css';

export interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  errorId?: string;
  required?: boolean;
  error?: string;
  helperText?: string;
  className?: string;
  children: React.ReactNode;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  errorId,
  required,
  error,
  helperText,
  className = '',
  children,
}) => {
  return (
    <div className={`${styles.formField} ${className}`}>
      {label && (
        <label htmlFor={htmlFor} className={styles.fieldLabel}>
          {label}
          {required && (
            <span className={styles.requiredStar} aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      {children}
      {error && (
        <span id={errorId} role="alert" className={styles.errorMessage}>
          {error}
        </span>
      )}
      {!error && helperText && <span className={styles.helperText}>{helperText}</span>}
    </div>
  );
};
