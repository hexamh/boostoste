import type { Bootstrap, GroupInfo, GroupSummary } from '../types';
import { formatNumber } from '../lib/format';
import { Avatar } from './ui/Avatar';
import { Icon } from './ui/Icon';

interface HeaderProps {
  bootstrap: Bootstrap;
  activeGroup: GroupSummary | GroupInfo | null;
  saving: boolean;
  onOpenSwitcher: () => void;
}

export function Header({ bootstrap, activeGroup, saving, onOpenSwitcher }: HeaderProps) {
  const user = bootstrap.user;
  const userName = [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username || 'You';
  const role = activeGroup && 'role' in activeGroup ? activeGroup.role : 'administrator';
  const title = activeGroup?.title || 'Select a group';
  const members = activeGroup?.memberCount || 0;
  const botIsAdmin = activeGroup?.botIsAdmin ?? true;

  return (
    <header className="header">
      <div className="header-top">
        <div className="brand">
          <div className="brand-mark">
            <Icon name="shieldCheck" size={21} strokeWidth={2} />
          </div>
          <div className="brand-copy">
            <div className="brand-name">Sentinel</div>
            <div className="brand-sub">Control Center</div>
          </div>
        </div>
        <div className="header-right">
          <div className={`save-pill ${saving ? 'is-saving' : ''}`} aria-live="polite">
            {saving ? (
              <>
                <span className="mini-spinner" aria-hidden="true" />
                <span>Saving</span>
              </>
            ) : (
              <>
                <Icon name="check" size={13} />
                <span>Saved</span>
              </>
            )}
          </div>
          <Avatar name={userName} size={36} ring />
        </div>
      </div>

      <button type="button" className="group-pill" onClick={onOpenSwitcher} aria-label="Switch group">
        <Avatar name={title} size={38} square />
        <span className="group-pill-text">
          <span className="group-pill-title">{title}</span>
          <span className="group-pill-meta">
            {formatNumber(members)} members
            <span className="dot-sep">·</span>
            {role === 'creator' ? 'Owner' : 'Admin'}
          </span>
        </span>
        <span className={`bot-pill ${botIsAdmin ? 'ok' : 'warn'}`}>
          <Icon name={botIsAdmin ? 'shieldCheck' : 'alert'} size={13} />
          <span>{botIsAdmin ? 'Admin' : 'Limited'}</span>
        </span>
        <Icon name="chevronDown" size={17} className="group-pill-chev" />
      </button>
    </header>
  );
}
