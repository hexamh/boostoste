import type { HTMLAttributes, ReactNode } from 'react';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children?: ReactNode;
  tone?: 'default' | 'accent' | 'danger' | 'quiet';
  padding?: 'md' | 'sm' | 'lg';
}

export function Card({ children, className = '', tone = 'default', padding = 'md', ...rest }: CardProps) {
  return (
    <div className={`card card-${tone} card-pad-${padding} ${className}`} {...rest}>
      {children}
    </div>
  );
}
