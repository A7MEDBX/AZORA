import React from 'react';

interface PaymentLogoProps {
  variant?: 'light' | 'dark';
  className?: string;
}

export const VisaLogo: React.FC<PaymentLogoProps> = ({ variant = 'light', className }) => (
  <svg
    className={className}
    width="112"
    height="38"
    viewBox="0 0 112 38"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Visa"
  >
    <path
      d="M44.6 5.5L33.4 33.5H25.2L19.8 12C19.4 10.6 19.1 10.1 18 9.5C16.2 8.5 13.3 7.6 10.7 7L10.9 5.5H24.4C26.1 5.5 27.6 6.6 28 8.7L31.3 26.5L39.5 5.5H44.6ZM75.5 24.3C75.5 16.9 65.3 16.5 65.4 13.2C65.4 12.1 66.4 11 68.5 10.7C69.6 10.6 72.6 10.4 76 12L77.4 5.9C75.5 5.2 73.2 4.6 70.3 4.6C62.9 4.6 57.6 8.5 57.6 14.2C57.5 18.3 61.3 20.7 64.2 22.1C67.2 23.5 68.2 24.4 68.2 25.8C68.2 27.8 65.8 28.7 63.6 28.7C59.8 28.8 57.5 27.7 55.8 26.9L54.3 33.2C56.1 34 59.5 34.8 63 34.8C70.9 34.8 75.5 30.9 75.5 24.3ZM96.3 33.5H103.3L97.2 5.5H90.8C89.4 5.5 88.1 6.3 87.6 7.7L76 33.5H83.9L85.4 29.1H95.1L96.3 33.5ZM87.6 23L91.5 12L93.8 23H87.6ZM55 5.5L48.7 33.5H41.2L47.5 5.5H55Z"
      fill={variant === 'dark' ? '#F5F0E6' : '#1434CB'}
    />
  </svg>
);

export const MastercardLogo: React.FC<PaymentLogoProps> = ({ variant = 'light', className }) => (
  <svg
    className={className}
    width="120"
    height="44"
    viewBox="0 0 120 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="Mastercard"
  >
    <circle cx="48" cy="16" r="13.5" fill="#EB001B" />
    <circle cx="72" cy="16" r="13.5" fill="#F79E1B" />
    <path
      d="M60 5.3C56.6 7.8 54.4 11.65 54.4 16C54.4 20.35 56.6 24.2 60 26.7C63.4 24.2 65.6 20.35 65.6 16C65.6 11.65 63.4 7.8 60 5.3Z"
      fill="#FF5F00"
    />
    <text
      x="60"
      y="40.5"
      textAnchor="middle"
      fill={variant === 'dark' ? '#F5F0E6' : '#171714'}
      fontFamily="Segoe UI, -apple-system, Arial, sans-serif"
      fontWeight="700"
      fontSize="12.5"
      letterSpacing="-0.2"
    >
      mastercard
    </text>
  </svg>
);

export const PayPalLogo: React.FC<PaymentLogoProps> = ({ variant = 'light', className }) => (
  <svg
    className={className}
    width="144"
    height="40"
    viewBox="0 0 144 40"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    role="img"
    aria-label="PayPal"
  >
    <path
      d="M14.5 5.5H24.2C29.3 5.5 32.3 8 31.6 13C30.7 18.6 26.6 21.8 20.8 21.8H17.1L15.4 32.2H9.3L13.5 6.5C13.6 5.9 14 5.5 14.5 5.5Z"
      fill={variant === 'dark' ? '#60A5FA' : '#003087'}
    />
    <path
      d="M20.4 10.9H28.7C33.1 10.9 35.8 13.1 35.1 17.4C34.3 22.2 30.8 25 25.8 25H22.6L21.1 34.1H15.9L19.5 11.8C19.6 11.2 19.9 10.9 20.4 10.9Z"
      fill={variant === 'dark' ? '#38BDF8' : '#0070BA'}
      fillOpacity="0.94"
    />
    <text
      x="43"
      y="28.5"
      fontFamily="Segoe UI, -apple-system, Arial, sans-serif"
      fontWeight="800"
      fontStyle="italic"
      fontSize="24"
      letterSpacing="-0.5"
    >
      <tspan fill={variant === 'dark' ? '#F5F0E6' : '#003087'}>Pay</tspan>
      <tspan fill={variant === 'dark' ? '#38BDF8' : '#0070BA'}>Pal</tspan>
    </text>
  </svg>
);
