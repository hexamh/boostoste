import { useEffect, useMemo, useState } from 'react';
import type { GroupDetail, Settings, WarnItem } from '../../types';
import { relativeTime } from '../../lib/format';
import { Card } from '../ui/Card';
import { CardHeader } from '../ui/CardHeader';
import { Button, IconButton } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import { Icon } from '../ui/Icon';
import { EmptyState } from '../ui/EmptyState';
import { ActivityItem, eventCategory } from '../ActivityItem';

interface ActivityTabProps {
  detail: GroupDetail;
  onPatch: (patch: Partial<Settings>) => void;
  onRemoveWarn: (warnId: number) => Promise<void>;
  onClearUserWarns: (userId: number) => Promise<void>;
}

type FilterId = 'all' | 'moderation' | 'members' | 'captcha';

const FILTERS: { id: FilterId; label: string; icon: string }[] = [
  { id: 'all', label: 'All', icon: 'activity' },
  { id: 'moderation', label: 'Moderation', icon: 'shield' },
  { id: 'members', label: 'Members', icon: 'users' },
  { id: 'captcha', label: 'Captcha', icon: 'shieldCheck' },
];

interface WarnGroup {
  userId: number;
  userName: string;
  items: WarnItem[];
}

export function ActivityTab({ detail, onPatch, onRemoveWarn, onClearUserWarns }: ActivityTabProps) {
  const { settings, events, warns, admins } = detail;
  const [filter, setFilter] = useState<FilterId>('all');
  const [logChannel, setLogChannel] = useState(settings.logChannelId ? String(settings.logChannelId) : '');
  const [logError, setLogError] = useState('');
  const [busyUser, setBusyUser] = useState<number | null>(null);

  useEffect(() => {
    setLogChannel(settings.logChannelId ? String(settings.logChannelId) : '');
  }, [settings.logChannelId]);

  const groupedWarns = useMemo<WarnGroup[]>(() => {
    const map = new Map<number, WarnGroup>();
    for (const w of warns) {
      let g = map.get(w.userId);
      if (!g) {
        g = { userId: w.userId, userName: w.userName || 'Member', items: [] };
        map.set(w.userId, g);
      }
      g.items.push(w);
    }
    return [...map.values()].sort(
      (a, b) => new Date(b.items[0].createdAt).getTime() - new Date(a.items[0].createdAt).getTime(),
    );
  }, [warns]);

  const counts = useMemo(() => {
    const c: Record<FilterId, number> = { all: events.length, moderation: 0, members: 0, captcha: 0 };
    for (const e of events) c[eventCategory(e.type)] += 1;
    return c;
  }, [events]);

  const filtered = useMemo(
    () => (filter === 'all' ? events : events.filter((e) => eventCategory(e.type) === filter)),
    [events, filter],
  );

  const saveLogChannel = () => {
    const raw = logChannel.trim();
    if (!raw) {
      setLogError('');
      onPatch({ logChannelId: null });
      return;
    }
    const n = Number(raw);
    if (!Number.isInteger(n) || n === 0) {
      setLogError('Use a numeric channel id like -1001234567890.');
      return;
    }
    setLogError('');
    onPatch({ logChannelId: n });
  };

  const handleClearWarns = async (userId: number) => {
    setBusyUser(userId);
    try { await onClearUserWarns(userId); } finally { setBusyUser(null); }
  };

  return (
    <div className="tab-stack">
      <Card>
        <CardHeader icon="send" tone="blue" title="Log channel" subtitle="Mirror every moderation action to a private channel" />
        <div className="log-form">
          <input
            type="text"
            className="text-input"
            value={logChannel}
            onChange={(e) => { setLogChannel(e.target.value); if (logError) setLogError(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') saveLogChannel(); }}
            placeholder="-1001234567890"
            inputMode="numeric"
            aria-label="Log channel id"
          />
          <Button variant="secondary" icon="check" onClick={saveLogChannel}>Save</Button>
        </div>
        {logError && <div className="form-error">{logError}</div>}
        <div className="log-status">
          {settings.logChannelId ? (
            <>
              <Badge tone="success" dot>Logging enabled</Badge>
              <button type="button" className="text-btn" onClick={() => { setLogChannel(''); onPatch({ logChannelId: null }); }}>Disconnect</button>
            </>
          ) : (
            <span className="muted-note">Add Sentinel to your log channel as an admin, then paste the channel id here. Use /id there to find it.</span>
          )}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon="warning" tone="amber" title="Active warnings"
          subtitle="Members currently walking on thin ice"
          badge={<Badge tone={groupedWarns.length ? 'warning' : 'neutral'}>{warns.length}</Badge>}
        />
        {groupedWarns.length === 0 ? (
          <EmptyState compact icon="shieldCheck" title="Everyone's behaving" text="No active warnings right now. Keep up the good vibes!" />
        ) : (
          <div className="warn-list">
            {groupedWarns.map((group) => {
              const latest = group.items[0];
              return (
                <div key={group.userId} className="warn-card">
                  <div className="warn-top">
                    <Avatar name={group.userName} size={38} />
                    <div className="warn-copy">
                      <div className="warn-name-row">
                        <span className="warn-name">{group.userName}</span>
                        <Badge tone={group.items.length >= settings.warnLimit ? 'danger' : 'warning'}>
                          {group.items.length} / {settings.warnLimit}
                        </Badge>
                      </div>
                      <div className="warn-reason">{latest.reason}</div>
                      <div className="warn-time">{relativeTime(latest.createdAt)}</div>
                    </div>
                    <div className="warn-actions">
                      <IconButton
                        icon="x" tone="default" label="Remove latest warning"
                        onClick={() => { void onRemoveWarn(latest.id); }}
                      />
                      {group.items.length > 1 && (
                        <Button variant="ghost" size="sm" loading={busyUser === group.userId} onClick={() => void handleClearWarns(group.userId)}>
                          Clear all
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader icon="activity" tone="violet" title="Activity timeline" subtitle="Recent events in this group" />
        <div className="filter-row" role="group" aria-label="Filter activity">
          {FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`filter-chip ${filter === f.id ? 'is-active' : ''}`}
              onClick={() => setFilter(f.id)}
            >
              <Icon name={f.icon} size={13} />
              <span>{f.label}</span>
              <span className="filter-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
        {filtered.length === 0 ? (
          <EmptyState compact icon="eye" title="Nothing here yet" text="Try another filter or check back after Sentinel handles a few events." />
        ) : (
          <div className="activity-list timeline">
            {filtered.map((event) => (
              <ActivityItem key={event.id} event={event} />
            ))}
          </div>
        )}
      </Card>

      <Card>
        <CardHeader icon="users" tone="teal" title="Group admins" subtitle="Synced from Telegram — only they can edit Sentinel" />
        <div className="admin-list">
          {admins.length === 0 && (
            <EmptyState compact icon="users" title="No admins cached yet" text="Sentinel syncs the admin list when the group is opened or when roles change." />
          )}
          {admins.map((admin) => (
            <div key={admin.userId} className="admin-row">
              <Avatar name={admin.name} size={36} />
              <div className="admin-copy">
                <div className="admin-name">{admin.name}</div>
                {admin.username && <div className="admin-handle">@{admin.username}</div>}
              </div>
              <Badge tone={admin.role === 'creator' ? 'violet' : 'accent'}>
                <Icon name={admin.role === 'creator' ? 'crown' : 'shield'} size={12} />
                {admin.role === 'creator' ? 'Owner' : 'Admin'}
              </Badge>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
