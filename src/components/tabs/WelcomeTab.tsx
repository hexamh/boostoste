import { useEffect, useRef, useState } from 'react';
import type { GroupDetail, Settings } from '../../types';
import { formatNumber } from '../../lib/format';
import { Card } from '../ui/Card';
import { CardHeader } from '../ui/CardHeader';
import { Toggle } from '../ui/Toggle';
import { Button } from '../ui/Button';
import { SettingRow } from '../ui/StatCard';
import { ChatPreview, sanitizePreview } from '../ChatPreview';

interface WelcomeTabProps {
  detail: GroupDetail;
  onPatch: (patch: Partial<Settings>) => void;
}

const DEFAULT_WELCOME = '👋 Welcome, {name}, to <b>{chat}</b>!\n\nPlease read the rules and enjoy your stay. 🌿';
const DEFAULT_GOODBYE = '👋 {name} has left the chat. Take care!';
const DEFAULT_RULES = '1. Be kind and respectful.\n2. No spam, links or advertising.\n3. Keep conversations on topic.';
const VARIABLES = ['{name}', '{chat}', '{count}'];

export function WelcomeTab({ detail, onPatch }: WelcomeTabProps) {
  const { settings, group } = detail;
  const [welcome, setWelcome] = useState(settings.welcomeText);
  const [goodbye, setGoodbye] = useState(settings.goodbyeText);
  const [rules, setRules] = useState(settings.rulesText);
  const patchRef = useRef(onPatch);
  patchRef.current = onPatch;

  useEffect(() => setWelcome(settings.welcomeText), [settings.welcomeText]);
  useEffect(() => setGoodbye(settings.goodbyeText), [settings.goodbyeText]);
  useEffect(() => setRules(settings.rulesText), [settings.rulesText]);

  // Auto-save shortly after typing stops
  useEffect(() => {
    if (welcome === settings.welcomeText) return;
    const t = setTimeout(() => patchRef.current({ welcomeText: welcome }), 900);
    return () => clearTimeout(t);
  }, [welcome, settings.welcomeText]);
  useEffect(() => {
    if (goodbye === settings.goodbyeText) return;
    const t = setTimeout(() => patchRef.current({ goodbyeText: goodbye }), 900);
    return () => clearTimeout(t);
  }, [goodbye, settings.goodbyeText]);
  useEffect(() => {
    if (rules === settings.rulesText) return;
    const t = setTimeout(() => patchRef.current({ rulesText: rules }), 900);
    return () => clearTimeout(t);
  }, [rules, settings.rulesText]);

  const commitWelcome = () => { if (welcome !== settings.welcomeText) onPatch({ welcomeText: welcome }); };
  const commitGoodbye = () => { if (goodbye !== settings.goodbyeText) onPatch({ goodbyeText: goodbye }); };
  const commitRules = () => { if (rules !== settings.rulesText) onPatch({ rulesText: rules }); };

  const previewVars = { name: 'Alex', chat: group.title, count: formatNumber(group.memberCount) };

  return (
    <div className="tab-stack">
      <Card>
        <CardHeader
          icon="smile" tone="teal" title="Welcome message" subtitle="Greet every new member like a host"
          right={<Toggle checked={settings.welcomeEnabled} onChange={(v) => onPatch({ welcomeEnabled: v })} label="Welcome message" />}
        />
        <div className={`editor-stack ${!settings.welcomeEnabled ? 'is-dimmed' : ''}`}>
          <textarea
            className="textarea"
            rows={5}
            value={welcome}
            onChange={(e) => setWelcome(e.target.value)}
            onBlur={commitWelcome}
            placeholder="Write a warm welcome…"
            aria-label="Welcome message template"
          />
          <div className="var-row">
            <span className="var-label">Insert</span>
            {VARIABLES.map((token) => (
              <button key={token} type="button" className="var-chip" onClick={() => setWelcome((v) => `${v}${token}`)}>
                {token}
              </button>
            ))}
            <button type="button" className="var-reset" onClick={() => setWelcome(DEFAULT_WELCOME)}>
              Reset
            </button>
          </div>
          <p className="control-hint"><span className="html-chip">HTML</span> Use &lt;b&gt;, &lt;i&gt;, &lt;u&gt; and &lt;code&gt; to style your text.</p>
          <ChatPreview html={sanitizePreview(welcome || ' ', previewVars)} author="Sentinel" caption="New member joins" time="now" />
        </div>
      </Card>

      <Card>
        <CardHeader
          icon="heart" tone="rose" title="Goodbye message" subtitle="A warm send-off when members leave"
          right={<Toggle checked={settings.goodbyeEnabled} onChange={(v) => onPatch({ goodbyeEnabled: v })} label="Goodbye message" />}
        />
        <div className={`editor-stack ${!settings.goodbyeEnabled ? 'is-dimmed' : ''}`}>
          <textarea
            className="textarea"
            rows={3}
            value={goodbye}
            onChange={(e) => setGoodbye(e.target.value)}
            onBlur={commitGoodbye}
            placeholder="Say goodbye…"
            aria-label="Goodbye message template"
          />
          <div className="var-row">
            <span className="var-label">Insert</span>
            {['{name}', '{chat}'].map((token) => (
              <button key={token} type="button" className="var-chip" onClick={() => setGoodbye((v) => `${v}${token}`)}>
                {token}
              </button>
            ))}
            <button type="button" className="var-reset" onClick={() => setGoodbye(DEFAULT_GOODBYE)}>
              Reset
            </button>
          </div>
          <ChatPreview html={sanitizePreview(goodbye || ' ', previewVars)} author="Sentinel" caption="Member leaves" time="now" />
        </div>
      </Card>

      <Card>
        <CardHeader
          icon="bookmark" tone="violet" title="Group rules" subtitle="Shown when anyone sends /rules"
          right={<Button variant="ghost" size="sm" icon="refresh" onClick={() => setRules(DEFAULT_RULES)}>Reset</Button>}
        />
        <div className="editor-stack">
          <textarea
            className="textarea"
            rows={5}
            value={rules}
            onChange={(e) => setRules(e.target.value)}
            onBlur={commitRules}
            placeholder="Write simple, friendly rules…"
            aria-label="Group rules"
          />
          <p className="control-hint"><IconHint /> Members can read these anytime with <code>/rules</code>.</p>
          <ChatPreview
            html={sanitizePreview(`📜 <b>Group Rules</b>\n\n${rules}`, previewVars)}
            author="Sentinel"
            caption="When someone sends /rules"
            time="now"
          />
        </div>
      </Card>

      <Card>
        <CardHeader icon="trash" tone="blue" title="Chat hygiene" subtitle="Keep the room tidy automatically" />
        <SettingRow icon="trash" iconTone="blue" title="Auto-delete admin commands" subtitle="Remove /warn, /mute, /ban and similar command messages after they run">
          <Toggle checked={settings.deleteCommands} onChange={(v) => onPatch({ deleteCommands: v })} label="Auto-delete admin commands" />
        </SettingRow>
      </Card>
    </div>
  );
}

function IconHint() {
  return <span className="hint-icon" aria-hidden="true">💡</span>;
}
