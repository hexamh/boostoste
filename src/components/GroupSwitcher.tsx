import type { GroupSummary } from '../types';
import { formatNumber } from '../lib/format';
import { Sheet } from './ui/Sheet';
import { Avatar } from './ui/Avatar';
import { Badge } from './ui/Badge';
import { Icon } from './ui/Icon';

interface GroupSwitcherProps {
  open: boolean;
  onClose: () => void;
  groups: GroupSummary[];
  activeChatId: number | null;
  onSelect: (chatId: number) => void;
  botUsername: string;
  loadingChatId?: number | null;
}

export function GroupSwitcher({ open, onClose, groups, activeChatId, onSelect, botUsername, loadingChatId }: GroupSwitcherProps) {
  return (
    <Sheet open={open} onClose={onClose} title="Your groups" subtitle="Pick a community to manage">
      <div className="group-list">
        {groups.map((group) => {
          const active = group.chatId === activeChatId;
          return (
            <button
              key={group.chatId}
              type="button"
              className={`group-option ${active ? 'is-active' : ''}`}
              onClick={() => onSelect(group.chatId)}
            >
              <Avatar name={group.title} size={46} square />
              <span className="group-option-text">
                <span className="group-option-title">{group.title}</span>
                <span className="group-option-meta">
                  {formatNumber(group.memberCount)} members
                  {group.role === 'creator' && (
                    <>
                      <span className="dot-sep">·</span>
                      <Icon name="crown" size={12} /> Owner
                    </>
                  )}
                  {!group.botIsAdmin && (
                    <>
                      <span className="dot-sep">·</span>
                      <span className="text-warn">Limited access</span>
                    </>
                  )}
                </span>
              </span>
              {active ? (
                <span className="group-check">
                  {loadingChatId === group.chatId ? <span className="mini-spinner" /> : <Icon name="check" size={16} />}
                </span>
              ) : (
                <Icon name="chevronRight" size={17} className="muted-icon" />
              )}
            </button>
          );
        })}
      </div>

      <a
        className="btn btn-secondary btn-md btn-full add-group-btn"
        href={`https://t.me/${botUsername}?startgroup=true`}
        target="_blank"
        rel="noreferrer"
      >
        <Icon name="plus" size={17} />
        <span>Add Sentinel to a group</span>
      </a>
      <div className="sheet-footnote">
        <Badge tone="accent" dot>Tip</Badge>
        <span>Only groups where you're an admin and Sentinel is a member show up here. Give Sentinel admin rights for full protection.</span>
      </div>
    </Sheet>
  );
}
