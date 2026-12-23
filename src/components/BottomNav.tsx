import type { TabId } from '../types';
import { Icon } from './ui/Icon';

interface BottomNavProps {
  tab: TabId;
  onChange: (tab: TabId) => void;
}

const TABS: { id: TabId; label: string; icon: string }[] = [
  { id: 'overview', label: 'Home', icon: 'home' },
  { id: 'protect', label: 'Protect', icon: 'shield' },
  { id: 'welcome', label: 'Welcome', icon: 'message' },
  { id: 'activity', label: 'Activity', icon: 'activity' },
];

export function BottomNav({ tab, onChange }: BottomNavProps) {
  return (
    <nav className="bottom-nav" aria-label="Main navigation">
      <div className="bottom-nav-inner">
        {TABS.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`nav-item ${tab === item.id ? 'is-active' : ''}`}
            aria-current={tab === item.id ? 'page' : undefined}
            onClick={() => onChange(item.id)}
          >
            <span className="nav-icon">
              <Icon name={item.icon} size={21} strokeWidth={tab === item.id ? 2.1 : 1.8} />
            </span>
            <span className="nav-label">{item.label}</span>
          </button>
        ))}
      </div>
    </nav>
  );
}
