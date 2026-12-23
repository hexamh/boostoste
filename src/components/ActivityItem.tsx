import type { ActivityEvent } from '../types';
import { relativeTime } from '../lib/format';
import { Icon } from './ui/Icon';

interface Meta {
  icon: string;
  tone: string;
  label: string;
}

export function eventMeta(type: string): Meta {
  switch (type) {
    case 'join': return { icon: 'user', tone: 'teal', label: 'joined the group' };
    case 'leave': return { icon: 'kick', tone: 'slate', label: 'left the group' };
    case 'captcha_pass': return { icon: 'shieldCheck', tone: 'green', label: 'passed the human check' };
    case 'captcha_fail': return { icon: 'clock', tone: 'rose', label: "didn't verify in time" };
    case 'warn': return { icon: 'warning', tone: 'amber', label: 'was warned' };
    case 'mute': return { icon: 'mute', tone: 'amber', label: 'was muted' };
    case 'unmute': return { icon: 'volume', tone: 'teal', label: 'was unmuted' };
    case 'kick': return { icon: 'kick', tone: 'rose', label: 'was removed' };
    case 'ban': return { icon: 'ban', tone: 'rose', label: 'was banned' };
    case 'unban': return { icon: 'check', tone: 'teal', label: 'was unbanned' };
    case 'flood': return { icon: 'zap', tone: 'amber', label: 'triggered flood control' };
    case 'link': return { icon: 'link', tone: 'violet', label: 'had a link blocked' };
    case 'blocklist': return { icon: 'filter', tone: 'violet', label: 'hit the blocklist' };
    case 'spam_deleted': return { icon: 'trash', tone: 'rose', label: 'had spam removed' };
    default: return { icon: 'activity', tone: 'slate', label: 'activity' };
  }
}

export function eventCategory(type: string): 'moderation' | 'members' | 'captcha' {
  if (type === 'join' || type === 'leave') return 'members';
  if (type === 'captcha_pass' || type === 'captcha_fail') return 'captcha';
  return 'moderation';
}

interface ActivityItemProps {
  event: ActivityEvent;
  compact?: boolean;
}

export function ActivityItem({ event, compact = false }: ActivityItemProps) {
  const meta = eventMeta(event.type);
  const name = event.userName || 'Someone';
  return (
    <div className={`activity-item ${compact ? 'is-compact' : ''}`}>
      <span className={`activity-icon tone-${meta.tone}`}>
        <Icon name={meta.icon} size={compact ? 15 : 17} />
      </span>
      <div className="activity-copy">
        <div className="activity-title">
          <span className="activity-name">{name}</span> {meta.label}
        </div>
        {event.detail && <div className="activity-detail">{event.detail}</div>}
      </div>
      <span className="activity-time">{relativeTime(event.createdAt)}</span>
    </div>
  );
}
