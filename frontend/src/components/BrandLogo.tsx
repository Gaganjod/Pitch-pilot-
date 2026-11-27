import React from 'react';
import { APP_CONFIG } from '../config/app';

interface BrandLogoProps {
  size?: 'xs' | 'sm' | 'md' | 'lg';
  showText?: boolean;
  subtitle?: string;
  className?: string;
}

const SIZE_MAP = {
  xs: { box: 'w-7 h-7 rounded-lg', icon: 'w-4 h-4', text: 'text-sm', sub: 'text-[9px]' },
  sm: { box: 'w-8 h-8 rounded-xl', icon: 'w-4.5 h-4.5', text: 'text-base', sub: 'text-[10px]' },
  md: { box: 'w-9 h-9 rounded-xl', icon: 'w-5 h-5', text: 'text-base', sub: 'text-[10px]' },
  lg: { box: 'w-11 h-11 rounded-2xl', icon: 'w-6 h-6', text: 'text-xl', sub: 'text-[11px]' },
} as const;

export const BrandMark: React.FC<{ className?: string }> = ({ className = 'w-8 h-8 rounded-xl' }) => (
  <span
    className={`relative inline-flex shrink-0 items-center justify-center bg-gradient-to-br from-violet-500 via-violet-600 to-indigo-700 text-white shadow-lg shadow-violet-600/30 ring-1 ring-white/20 ${className}`}
  >
    <svg viewBox="0 0 32 32" fill="none" className="w-[62%] h-[62%]" aria-hidden="true">
      <path
        d="M27.2 5.8L4.6 15.2C3.7 15.6 3.8 16.8 4.7 17.1L12.2 19.7L20.8 11.4C21.3 11 21.9 11.6 21.5 12.1L14.2 21.2V26.8C14.2 27.7 15.4 28.1 15.9 27.3L18.9 22.8L24.1 24.8C24.9 25.1 25.8 24.6 25.9 23.8L28.6 7.1C28.7 6.2 28 5.5 27.2 5.8Z"
        fill="currentColor"
      />
      <circle cx="26.5" cy="6.5" r="2" fill="#6EE7B7" />
    </svg>
  </span>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  showText = true,
  subtitle,
  className = '',
}) => {
  const s = SIZE_MAP[size];

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <BrandMark className={s.box} />
      {showText && (
        <span className="flex flex-col text-left">
          <span className={`font-display font-bold tracking-tight text-zinc-100 leading-none ${s.text}`}>
            {APP_CONFIG.appName}
          </span>
          {subtitle && (
            <span className={`text-zinc-400 font-semibold uppercase tracking-[0.14em] mt-1 leading-none ${s.sub}`}>
              {subtitle}
            </span>
          )}
        </span>
      )}
    </span>
  );
};
