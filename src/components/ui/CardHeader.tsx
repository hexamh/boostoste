import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface CardHeaderProps {
  icon: string;
  tone?: string;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  badge?: ReactNode;
}

export function CardHeader({ icon, tone = 'teal', title, subtitle, right, badge }: CardHeaderProps) {
  return (
    <div className="card-header">
      <div className="card-header-main">
        <span className={`section-icon tone-${tone}`}>
          <Icon name={icon} size={18} />
        </span>
        <div className="card-header-text">
          <div className="card-title-row">
            <h2 className="card-title">{title}</h2>
            {badge}
          </div>
          {subtitle && <p className="card-subtitle">{subtitle}</p>}
        </div>
      </div>
      {right && <div className="card-header-right">{right}</div>}
    </div>
  );
}
