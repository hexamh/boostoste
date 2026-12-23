import type { ReactNode } from 'react';
import { Icon } from './Icon';

interface StatCardProps {
  icon: string;
  label: string;
  value: string | number;
  hint?: string;
  tone?: 'teal' | 'violet' | 'amber' | 'rose' | 'blue';
}

export function StatCard({ icon, label, value, hint, tone = 'teal' }: StatCardProps) {
  return (
    <div className={`stat-card stat-${tone}`}>
      <div className="stat-top">
        <span className="stat-icon"><Icon name={icon} size={16} /></span>
        <span className="stat-label">{label}</span>
      </div>
      <div className="stat-value">{value}</div>
      {hint && <div className="stat-hint">{hint}</div>}
    </div>
  );
}

interface SettingRowProps {
  icon?: string;
  iconTone?: string;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  stacked?: boolean;
}

export function SettingRow({ icon, iconTone = 'teal', title, subtitle, children, stacked = false }: SettingRowProps) {
  return (
    <div className={`setting-row ${stacked ? 'setting-row-stacked' : ''}`}>
      <div className="setting-main">
        {icon && (
          <span className={`setting-icon tone-${iconTone}`}>
            <Icon name={icon} size={17} />
          </span>
        )}
        <div className="setting-text">
          <div className="setting-title">{title}</div>
          {subtitle && <div className="setting-subtitle">{subtitle}</div>}
        </div>
      </div>
      {children && <div className="setting-control">{children}</div>}
    </div>
  );
}
