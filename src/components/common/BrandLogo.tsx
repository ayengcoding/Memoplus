import React from 'react';
import { cn } from '@/utils/cn';

interface BrandLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showText?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({
  className,
  size = 'md',
  showText = true,
}) => {
  const iconSizes = {
    sm: 'w-7 h-7',
    md: 'w-9 h-9',
    lg: 'w-12 h-12',
  };

  const textSizes = {
    sm: 'text-base',
    md: 'text-lg',
    lg: 'text-2xl',
  };

  return (
    <div className={cn('flex items-center gap-2.5 select-none', className)}>
      <div
        className={cn(
          'relative flex items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-indigo-600 to-violet-700 text-white shadow-lg shadow-indigo-500/25',
          iconSizes[size]
        )}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          className="w-[58%] h-[58%]"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M12 2L4 5.5v5.5c0 5.25 3.4 10.15 8 11.5 4.6-1.35 8-6.25 8-11.5V5.5L12 2z" />
          <circle cx="12" cy="11" r="2.2" />
          <path d="M12 13.2v2.8" />
        </svg>
      </div>
      {showText && (
        <div className="flex flex-col leading-none min-w-0">
          <span
            className={cn(
              'font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap',
              textSizes[size]
            )}
          >
            Memo<span className="text-indigo-600 dark:text-indigo-400">+</span>
          </span>
          {size !== 'sm' && (
            <span className="hidden sm:block text-[10px] font-medium uppercase tracking-widest text-indigo-600 dark:text-indigo-400 mt-0.5 whitespace-nowrap">
              Zero-Knowledge Vault
            </span>
          )}
        </div>
      )}
    </div>
  );
};

