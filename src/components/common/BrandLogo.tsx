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
}) => {
  const imgSizes = {
    sm: 'h-8 sm:h-9',
    md: 'h-9 sm:h-11',
    lg: 'h-12 sm:h-14',
  };

  return (
    <div className={cn('flex items-center select-none shrink-0', className)}>
      <img
        src="/icons/memoplus-logo.png?v=2"
        alt="MemoPlus"
        className={cn(
          'w-auto max-w-full object-contain drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)] dark:drop-shadow-none',
          imgSizes[size]
        )}
      />
    </div>
  );
};
