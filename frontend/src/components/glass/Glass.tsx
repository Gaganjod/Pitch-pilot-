import React, { useRef, useCallback } from 'react';

export interface GlassProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'surface' | 'strong' | 'pill' | 'nested';
  radius?: 'outer' | 'inner' | 'control' | 'pill' | 'none';
  interactive?: boolean;
  children?: React.ReactNode;
  className?: string;
}

const VARIANT_CLASSES: Record<NonNullable<GlassProps['variant']>, string> = {
  surface: 'glass-surface text-zinc-100',
  strong: 'glass-surface-strong text-zinc-100',
  pill: 'glass-pill text-zinc-100',
  nested: 'glass-surface-nested text-zinc-100',
};

const RADIUS_CLASSES: Record<NonNullable<GlassProps['radius']>, string> = {
  outer: 'rounded-2xl sm:rounded-3xl',
  inner: 'rounded-xl sm:rounded-2xl',
  control: 'rounded-xl',
  pill: 'rounded-full',
  none: 'rounded-none',
};

export const Glass: React.FC<GlassProps> = ({
  variant = 'surface',
  radius = 'outer',
  interactive = false,
  children,
  className = '',
  onMouseMove,
  ...props
}) => {
  const elementRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      if (interactive && elementRef.current) {
        const rect = elementRef.current.getBoundingClientRect();
        elementRef.current.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
        elementRef.current.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
      }
      onMouseMove?.(e);
    },
    [interactive, onMouseMove]
  );

  return (
    <div
      ref={elementRef}
      onMouseMove={handleMouseMove}
      className={`${VARIANT_CLASSES[variant]} ${RADIUS_CLASSES[radius]} ${
        interactive ? 'glass-surface-interactive' : ''
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
};
