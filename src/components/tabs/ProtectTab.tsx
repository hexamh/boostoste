import { useEffect, useState, type FormEvent } from 'react';
import type { BlacklistItem, FloodAction, GroupDetail, ModAction, Settings, WarnAction } from '../../types';
import { ACTION_LABELS } from '../../lib/format';
import { Card } from '../ui/Card';
import { CardHeader } from '../ui/CardHeader';
import { Toggle } from '../ui/Toggle';
import { Slider } from '../ui/Slider';
import { Select } from '../ui/Select';
import { Button, IconButton } from '../ui/Button';
import { Badge } from '../ui/Badge';
import { Icon } from '../ui/Icon';
import { SettingRow } from '../ui/StatCard';
import { ChipInput } from '../ui/ChipInput';
import { EmptyState } from '../ui/EmptyState';

interface ProtectTabProps {
  detail: GroupDetail;
  onPatch: (patch: Partial<Settings>) => void;
  onAddBlock: (pattern: string, isRegex: boolean, action: ModAction) => Promise<void>;
  onRemoveBlock: (id: number) => void;
}

const FLOOD_ACTIONS: { value: FloodAction; label: string }[] = [
  { value: 'warn', label: 'Warn member' },
  { value: 'mute', label: 'Mute member' },
  { value: 'kick', label: 'Remove from group' },
  { value: 'ban', label: 'Ban member' },
];
const WARN_ACTIONS: { value: WarnAction; label: string }[] = [
  { value: 'mute', label: 'Mute member' },
  { value: 'kick', label: 'Remove from group' },
  { value: 'ban', label: 'Ban member' },
];
const BLOCK_ACTIONS: { value: ModAction; label: string }[] = ([
  'delete', 'warn', 'mute', 'kick', 'ban',
] as ModAction[]).map((value) => ({ value, label: ACTION_LABELS[value] }));

const MUTE_DURATIONS = [
  { value: 60, label: '1 minute' },
  { value: 300, label: '5 minutes' },
  { value: 900, label: '15 minutes' },
  { value: 1800, label: '30 minutes' },
  { value: 3600, label: '1 hour' },
  { value: 21600, label: '6 hours' },
  { value: 86400, label: '1 day' },
];

function DraftSlider({
  label, value, min, max, step = 1, suffix, onCommit,
}: {
  label: string; value: number; min: number; max: number; step?: number; suffix?: string;
  onCommit: (value: number) => void;
}) {
  const [local, setLocal] = useState(value);
  useEffect(() => setLocal(value), [value]);
  return (
    <Slider
      label={label}
      value={local}
      min={min}
      max={max}
      step={step}
      suffix={suffix}
      onChange={setLocal}
      onCommit={(next) => { if (next !== value) onCommit(next); }}
    />
  );
}

function actionTone(action: string): 'neutral' | 'warning' | 'danger' | 'accent' | 'violet' {
  if (action === 'delete') return 'neutral';
  if (action === 'warn') return 'warning';
  if (action === 'mute') return 'violet';
  return 'danger';
}

export function ProtectTab({ detail, onPatch, onAddBlock, onRemoveBlock }: ProtectTabProps) {
  const { settings, blacklist } = detail;
  const [pattern, setPattern] = useState('');
  const [isRegex, setIsRegex] = useState(false);
  const [action, setAction] = useState<ModAction>('delete');
  const [busy, setBusy] = useState(false);
  const [formError, setFormError] = useState('');

  const submitBlock = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = pattern.trim();
    if (!trimmed) { setFormError('Type a word, phrase or regex first.'); return; }
    setBusy(true);
    setFormError('');
    try {
      await onAddBlock(trimmed, isRegex, action);
      setPattern('');
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not add that entry.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="tab-stack">
      {/* Anti-flood */}
      <Card>
        <CardHeader
          icon="zap" tone="amber" title="Anti-flood" subtitle="Stop message floods before they ruin the chat"
          right={<Toggle checked={settings.antiSpam} onChange={(v) => onPatch({ antiSpam: v })} label="Anti-flood" />}
        />
        {settings.antiSpam && (
          <div className="control-panel">
            <DraftSlider label="Messages allowed" value={settings.floodLimit} min={2} max={20} suffix=" msgs" onCommit={(v) => onPatch({ floodLimit: v })} />
            <DraftSlider label="Within time window" value={settings.floodWindow} min={3} max={60} suffix="s" onCommit={(v) => onPatch({ floodWindow: v })} />
            <div className="field-grid">
              <div className="field">
                <label className="field-label">When exceeded</label>
                <Select value={settings.floodAction} options={FLOOD_ACTIONS} onChange={(v) => onPatch({ floodAction: v })} ariaLabel="Flood action" />
              </div>
              {settings.floodAction === 'mute' && (
                <div className="field">
                  <label className="field-label">Mute for</label>
                  <Select value={settings.floodMuteSeconds} options={MUTE_DURATIONS} onChange={(v) => onPatch({ floodMuteSeconds: v })} ariaLabel="Flood mute duration" />
                </div>
              )}
            </div>
            <p className="control-hint">
              <Icon name="info" size={14} />
              Offending messages are deleted instantly, then the action above is applied.
            </p>
          </div>
        )}
      </Card>

      {/* Links & forwards */}
      <Card>
        <CardHeader icon="link" tone="violet" title="Links & forwards" subtitle="Keep promotion and chain messages out" />
        <SettingRow icon="link" iconTone="violet" title="Block links" subtitle="Remove messages containing links not on your allow list">
          <Toggle checked={settings.blockLinks} onChange={(v) => onPatch({ blockLinks: v })} label="Block links" />
        </SettingRow>
        {settings.blockLinks && (
          <div className="sub-panel">
            <div className="field-label">Allowed domains</div>
            <ChipInput
              values={settings.allowedDomains}
              onChange={(next) => onPatch({ allowedDomains: next })}
              placeholder="youtube.com"
              addLabel="Allow"
              emptyText="No domains allowed yet — every link is removed."
            />
            <p className="control-hint">Links to these domains and their subdomains are welcome. Everything else gets removed.</p>
          </div>
        )}
        <div className="row-divider" />
        <SettingRow icon="send" iconTone="blue" title="Block forwarded messages" subtitle="Remove anything forwarded from channels or other chats">
          <Toggle checked={settings.blockForwards} onChange={(v) => onPatch({ blockForwards: v })} label="Block forwards" />
        </SettingRow>
      </Card>

      {/* Media guard */}
      <Card>
        <CardHeader icon="layers" tone="blue" title="Media guard" subtitle="Choose which media types are welcome" />
        <SettingRow icon="image" iconTone="violet" title="Stickers" subtitle="Remove stickers sent by members">
          <Toggle checked={settings.blockStickers} onChange={(v) => onPatch({ blockStickers: v })} label="Block stickers" />
        </SettingRow>
        <div className="row-divider" />
        <SettingRow icon="film" iconTone="amber" title="GIFs & animations" subtitle="Remove animated messages">
          <Toggle checked={settings.blockGifs} onChange={(v) => onPatch({ blockGifs: v })} label="Block GIFs" />
        </SettingRow>
        <div className="row-divider" />
        <SettingRow icon="file" iconTone="teal" title="Documents & files" subtitle="Remove uploaded files and archives">
          <Toggle checked={settings.blockDocuments} onChange={(v) => onPatch({ blockDocuments: v })} label="Block documents" />
        </SettingRow>
      </Card>

      {/* Captcha */}
      <Card>
        <CardHeader
          icon="shieldCheck" tone="teal" title="Human check" subtitle="A friendly math challenge greets new members"
          right={<Toggle checked={settings.captchaEnabled} onChange={(v) => onPatch({ captchaEnabled: v })} label="Human check" />}
        />
        {settings.captchaEnabled ? (
          <div className="control-panel">
            <DraftSlider label="Time to solve" value={settings.captchaTimeout} min={30} max={300} step={15} suffix="s" onCommit={(v) => onPatch({ captchaTimeout: v })} />
            <p className="control-hint">
              <Icon name="info" size={14} />
              New members are muted until they tap the right answer. If time runs out, they're removed automatically.
            </p>
          </div>
        ) : (
          <p className="muted-note">Turn this on to stop bots and raid accounts before they can post.</p>
        )}
      </Card>

      {/* Warnings */}
      <Card>
        <CardHeader icon="warning" tone="rose" title="Warnings & escalation" subtitle="Decide what happens when patience runs out" />
        <div className="control-panel">
          <DraftSlider label="Warnings before action" value={settings.warnLimit} min={1} max={10} suffix=" warns" onCommit={(v) => onPatch({ warnLimit: v })} />
          <div className="field-grid">
            <div className="field">
              <label className="field-label">Then</label>
              <Select value={settings.warnAction} options={WARN_ACTIONS} onChange={(v) => onPatch({ warnAction: v })} ariaLabel="Warning action" />
            </div>
            {settings.warnAction === 'mute' && (
              <div className="field">
                <label className="field-label">Mute for</label>
                <Select value={settings.warnMuteSeconds} options={MUTE_DURATIONS} onChange={(v) => onPatch({ warnMuteSeconds: v })} ariaLabel="Warning mute duration" />
              </div>
            )}
          </div>
          <p className="control-hint">
            <Icon name="info" size={14} />
            After the final action is applied, the member's warnings reset automatically.
          </p>
        </div>
      </Card>

      {/* Blocklist */}
      <Card>
        <CardHeader
          icon="filter" tone="violet" title="Word & pattern blocklist"
          subtitle="Auto-delete or punish messages that match"
          badge={<Badge tone="violet">{blacklist.length}</Badge>}
        />
        <form className="block-form" onSubmit={submitBlock}>
          <div className="block-form-row">
            <input
              type="text"
              className="text-input"
              value={pattern}
              onChange={(e) => { setPattern(e.target.value); if (formError) setFormError(''); }}
              placeholder={isRegex ? 'e.g. (free|win)\\s+(money|crypto)' : 'e.g. free followers'}
              aria-label="Word or pattern"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
            />
            <Button type="submit" icon="plus" loading={busy} size="md">Add</Button>
          </div>
          <div className="block-form-opts">
            <button
              type="button"
              className={`regex-chip ${isRegex ? 'is-on' : ''}`}
              onClick={() => setIsRegex((v) => !v)}
              aria-pressed={isRegex}
            >
              <Icon name="regex" size={14} />
              Regular expression
            </button>
            <div className="block-action-select">
              <span className="field-inline-label">Action</span>
              <Select value={action} options={BLOCK_ACTIONS} onChange={(v) => setAction(v)} ariaLabel="Blocklist action" />
            </div>
          </div>
          {formError && <div className="form-error">{formError}</div>}
        </form>

        {blacklist.length === 0 ? (
          <EmptyState
            compact
            icon="filter"
            title="No blocked words yet"
            text="Add spammy words, phrases or regex patterns above — Sentinel removes them the moment they appear."
          />
        ) : (
          <div className="block-list">
            {blacklist.map((item: BlacklistItem) => (
              <div key={item.id} className="block-row">
                <div className="block-main">
                  <code className="block-pattern">{item.pattern}</code>
                  <div className="block-meta">
                    <Badge tone={item.isRegex ? 'violet' : 'neutral'}>{item.isRegex ? 'Regex' : 'Word'}</Badge>
                    <Badge tone={actionTone(item.action)}>{ACTION_LABELS[item.action]}</Badge>
                  </div>
                </div>
                <IconButton icon="trash" tone="danger" label={`Remove ${item.pattern}`} onClick={() => onRemoveBlock(item.id)} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
