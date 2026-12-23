import type { GroupDetail, Settings, TabId } from '../../types';
import { formatNumber, protectionScore } from '../../lib/format';
import { Card } from '../ui/Card';
import { CardHeader } from '../ui/CardHeader';
import { StatCard } from '../ui/StatCard';
import { Toggle } from '../ui/Toggle';
import { Icon } from '../ui/Icon';
import { Badge } from '../ui/Badge';
import { Avatar } from '../ui/Avatar';
import { ActivityItem } from '../ActivityItem';

interface OverviewTabProps {
  detail: GroupDetail;
  onPatch: (patch: Partial<Settings>) => void;
  onGoTab: (tab: TabId) => void;
}

const QUICK: { key: keyof Settings; title: string; icon: string; tone: string; describe: (s: Settings) => string }[] = [
  {
    key: 'antiSpam', title: 'Anti-flood', icon: 'zap', tone: 'amber',
    describe: (s) => `${s.floodLimit} msgs / ${s.floodWindow}s`,
  },
  {
    key: 'blockLinks', title: 'Link guard', icon: 'link', tone: 'violet',
    describe: (s) => (s.allowedDomains.length ? `${s.allowedDomains.length} allowed domain${s.allowedDomains.length > 1 ? 's' : ''}` : 'All links blocked'),
  },
  {
    key: 'captchaEnabled', title: 'Human check', icon: 'shieldCheck', tone: 'teal',
    describe: (s) => (s.captchaEnabled ? `${s.captchaTimeout}s to verify` : 'Off — members join instantly'),
  },
  {
    key: 'welcomeEnabled', title: 'Welcome', icon: 'message', tone: 'blue',
    describe: (s) => (s.welcomeEnabled ? 'Greeting new members' : 'Greetings paused'),
  },
];

export function OverviewTab({ detail, onPatch, onGoTab }: OverviewTabProps) {
  const { group, settings, stats, events, blacklist } = detail;
  const score = protectionScore(settings, blacklist.length);
  const headline =
    score.tone === 'great' ? 'Your community is a fortress.'
      : score.tone === 'good' ? 'Your community is well guarded.'
        : score.tone === 'mid' ? 'Good start — a few gaps remain.'
          : "Let's tighten things up.";
  const memberNames = events.filter((e) => e.userName).slice(0, 4);
  const scoreColor = score.tone === 'great' ? '#2dd4bf' : score.tone === 'good' ? '#60a5fa' : score.tone === 'mid' ? '#fbbf24' : '#fb7185';

  return (
    <div className="tab-stack">
      <Card className="hero-card" padding="lg">
        <div className="hero-glow" aria-hidden="true" />
        <div className="hero-content">
          <div className="hero-copy">
            <Badge tone={score.tone === 'great' ? 'success' : score.tone === 'good' ? 'accent' : score.tone === 'mid' ? 'warning' : 'danger'} dot>
              {score.label}
            </Badge>
            <h1 className="hero-title">{headline}</h1>
            <p className="hero-text">
              Sentinel is watching over <b>{formatNumber(stats.members)}</b> members in <b>{group.title}</b>.
              {stats.actions24h > 0 ? ` ${stats.actions24h} action${stats.actions24h > 1 ? 's' : ''} in the last 24h.` : ' Quiet and calm so far.'}
            </p>
            {memberNames.length > 0 && (
              <div className="hero-people" aria-label="Recently active members">
                <div className="avatar-stack">
                  {memberNames.map((e) => (
                    <Avatar key={e.id} name={e.userName || '?'} size={26} />
                  ))}
                </div>
                <span>Recently active</span>
              </div>
            )}
          </div>
          <div className="score-wrap">
            <div className="score-ring" style={{ background: `conic-gradient(${scoreColor} ${score.score * 3.6}deg, rgba(148,163,184,0.15) 0deg)` }}>
              <div className="score-inner">
                <span className="score-num">{score.score}<small>%</small></span>
                <span className="score-cap">Protected</span>
              </div>
            </div>
          </div>
        </div>
        {!group.botIsAdmin && (
          <div className="alert-banner">
            <span className="alert-banner-icon"><Icon name="alert" size={17} /></span>
            <div>
              <div className="alert-banner-title">Sentinel needs admin rights</div>
              <div className="alert-banner-text">Promote Sentinel to admin so it can delete spam, mute members and verify newcomers.</div>
            </div>
          </div>
        )}
      </Card>

      <div className="stats-grid">
        <StatCard icon="users" label="Members" value={formatNumber(stats.members)} hint={`${formatNumber(stats.messagesToday)} msgs today`} tone="teal" />
        <StatCard icon="activity" label="Actions · 24h" value={stats.actions24h} hint="moderation events" tone="amber" />
        <StatCard icon="shieldCheck" label="Spam blocked" value={stats.spamBlocked24h} hint="auto-cleaned · 24h" tone="violet" />
        <StatCard icon="user" label="New members" value={stats.joins24h} hint={`${stats.captchaPass24h} verified`} tone="blue" />
      </div>

      <Card>
        <CardHeader
          icon="sparkles"
          tone="teal"
          title="Quick controls"
          subtitle="One-tap protection switches"
          right={
            <button type="button" className="text-btn" onClick={() => onGoTab('protect')}>
              Tune <Icon name="chevronRight" size={14} />
            </button>
          }
        />
        <div className="quick-grid">
          {QUICK.map((item) => {
            const checked = Boolean(settings[item.key]);
            return (
              <div key={item.key} className={`quick-tile ${checked ? 'is-on' : ''}`}>
                <div className="quick-tile-top">
                  <span className={`quick-icon tone-${item.tone}`}>
                    <Icon name={item.icon} size={17} />
                  </span>
                  <Toggle
                    checked={checked}
                    onChange={(next) => onPatch({ [item.key]: next } as Partial<Settings>)}
                    label={item.title}
                    size="sm"
                  />
                </div>
                <div className="quick-title">{item.title}</div>
                <div className="quick-sub">{item.describe(settings)}</div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader
          icon="activity"
          tone="violet"
          title="Recent activity"
          subtitle="What Sentinel handled lately"
          right={
            <button type="button" className="text-btn" onClick={() => onGoTab('activity')}>
              View all <Icon name="chevronRight" size={14} />
            </button>
          }
        />
        {events.length === 0 ? (
          <div className="mini-empty">
            <span className="mini-empty-icon"><Icon name="eye" size={18} /></span>
            <div>
              <div className="mini-empty-title">All quiet for now</div>
              <div className="mini-empty-text">Sentinel is on watch. Events will appear here as they happen.</div>
            </div>
          </div>
        ) : (
          <div className="activity-list">
            {events.slice(0, 5).map((event) => (
              <ActivityItem key={event.id} event={event} compact />
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
