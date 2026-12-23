import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  BlacklistItem, Bootstrap, GroupDetail, ModAction, Settings, TabId, ToastItem, ToastKind,
} from './types';
import { callEndpoint, demoMode, haptic, initTelegram } from './lib/api';
import { Header } from './components/Header';
import { BottomNav } from './components/BottomNav';
import { GroupSwitcher } from './components/GroupSwitcher';
import { OverviewTab } from './components/tabs/OverviewTab';
import { ProtectTab } from './components/tabs/ProtectTab';
import { WelcomeTab } from './components/tabs/WelcomeTab';
import { ActivityTab } from './components/tabs/ActivityTab';
import { ToastViewport } from './components/ui/Toast';
import { Button } from './components/ui/Button';
import { Card } from './components/ui/Card';
import { Skeleton } from './components/ui/Skeleton';
import { Icon } from './components/ui/Icon';

function errorMessage(e: unknown): string {
  if (e instanceof Error && e.message) return e.message;
  return 'Something went wrong. Please try again.';
}

function BrandMark({ size = 'lg' }: { size?: 'lg' }) {
  return (
    <div className={`brand-mark brand-mark-${size}`}>
      <Icon name="shieldCheck" size={34} strokeWidth={1.9} />
    </div>
  );
}

function LoadingScreen() {
  return (
    <div className="screen-center">
      <div className="loading-hero">
        <BrandMark />
        <div className="loading-title">Sentinel</div>
        <div className="loading-text">Waking up your control center…</div>
        <span className="loading-bar"><span /></span>
      </div>
    </div>
  );
}

function ErrorScreen({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div className="screen-center">
      <Card className="state-card" padding="lg">
        <div className="state-icon tone-rose"><Icon name="alert" size={28} /></div>
        <h1 className="state-title">Couldn't load Sentinel</h1>
        <p className="state-text">{message}</p>
        <Button icon="refresh" onClick={onRetry}>Try again</Button>
      </Card>
    </div>
  );
}

function NoGroupsScreen({ bootstrap }: { bootstrap: Bootstrap }) {
  const username = bootstrap.bot.username || 'sentinel_bot';
  return (
    <div className="screen-center">
      <Card className="state-card no-groups-card" padding="lg">
        <BrandMark />
        <div className="eyebrow">Welcome, {bootstrap.user.firstName || 'friend'}</div>
        <h1 className="state-title">Let's protect your first group</h1>
        <p className="state-text">
          Add Sentinel to a Telegram group and make it an admin. You'll be able to tune every protection right here.
        </p>
        <div className="steps-list">
          <div className="step-row">
            <span className="step-num">1</span>
            <div><b>Add Sentinel to a group</b><span>Tap the button below and pick your community.</span></div>
          </div>
          <div className="step-row">
            <span className="step-num">2</span>
            <div><b>Promote it to admin</b><span>Needed to delete spam, mute flooders and verify new members.</span></div>
          </div>
          <div className="step-row">
            <span className="step-num">3</span>
            <div><b>Come back here</b><span>Your group appears automatically — tune everything in seconds.</span></div>
          </div>
        </div>
        <a className="btn btn-primary btn-lg btn-full" href={`https://t.me/${username}?startgroup=true`} target="_blank" rel="noreferrer">
          <Icon name="plus" size={18} />
          <span>Add Sentinel to a group</span>
        </a>
      </Card>
    </div>
  );
}

function GroupSkeleton() {
  return (
    <div className="tab-stack" aria-label="Loading group">
      <Card padding="lg">
        <div className="skel-row">
          <div style={{ flex: 1 }}>
            <Skeleton width={90} height={22} radius={999} />
            <div style={{ height: 14 }} />
            <Skeleton width="80%" height={28} />
            <div style={{ height: 10 }} />
            <Skeleton width="95%" height={14} />
            <div style={{ height: 6 }} />
            <Skeleton width="60%" height={14} />
          </div>
          <Skeleton width={104} height={104} radius={999} />
        </div>
      </Card>
      <div className="stats-grid">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="stat-card">
            <Skeleton width="55%" height={12} />
            <div style={{ height: 14 }} />
            <Skeleton width="45%" height={26} />
          </div>
        ))}
      </div>
      <Card>
        <Skeleton width={160} height={18} />
        <div style={{ height: 16 }} />
        <div className="quick-grid">
          {[0, 1, 2, 3].map((i) => <Skeleton key={i} height={92} radius={16} />)}
        </div>
      </Card>
      <Card>
        <Skeleton width={140} height={18} />
        <div style={{ height: 18 }} />
        {[0, 1, 2].map((i) => (
          <div key={i} style={{ marginBottom: 14 }}><Skeleton height={38} radius={12} /></div>
        ))}
      </Card>
    </div>
  );
}

export default function App() {
  const [bootstrap, setBootstrap] = useState<Bootstrap | null>(null);
  const [detail, setDetail] = useState<GroupDetail | null>(null);
  const [activeChatId, setActiveChatId] = useState<number | null>(null);
  const [tab, setTab] = useState<TabId>('overview');
  const [loading, setLoading] = useState(true);
  const [groupLoading, setGroupLoading] = useState(false);
  const [loadingChatId, setLoadingChatId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [switcherOpen, setSwitcherOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [saving, setSaving] = useState(0);
  const [demoNotice, setDemoNotice] = useState(true);
  const toastIdRef = useRef(1);
  const activeChatRef = useRef<number | null>(null);
  activeChatRef.current = activeChatId;

  const toast = useCallback((message: string, kind: ToastKind = 'success') => {
    const id = toastIdRef.current++;
    setToasts((prev) => [...prev.slice(-2), { id, message, kind }]);
  }, []);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const loadGroup = useCallback(async (chatId: number, opts: { silent?: boolean } = {}) => {
    if (!opts.silent) {
      setGroupLoading(true);
      setLoadingChatId(chatId);
    }
    try {
      const data = await callEndpoint<GroupDetail>('getGroup', { chatId });
      if (activeChatRef.current === null || activeChatRef.current === chatId || opts.silent === false) {
        setDetail(data);
        setActiveChatId(chatId);
      }
      try { localStorage.setItem('sentinel:lastGroup', String(chatId)); } catch { /* ignore */ }
    } catch (e) {
      if (!opts.silent) toast(errorMessage(e), 'error');
    } finally {
      if (!opts.silent) {
        setGroupLoading(false);
        setLoadingChatId(null);
      }
    }
  }, [toast]);

  const loadBootstrap = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await callEndpoint<Bootstrap>('getBootstrap');
      setBootstrap(data);
      if (data.groups.length) {
        let stored: number | null = null;
        try {
          const raw = localStorage.getItem('sentinel:lastGroup');
          if (raw) stored = Number(raw);
        } catch { /* ignore */ }
        const initial = data.groups.find((g) => g.chatId === stored) ?? data.groups[0];
        activeChatRef.current = initial.chatId;
        setActiveChatId(initial.chatId);
        setDetail(null);
        setGroupLoading(true);
        setLoadingChatId(initial.chatId);
        try {
          const groupData = await callEndpoint<GroupDetail>('getGroup', { chatId: initial.chatId });
          setDetail(groupData);
        } catch (e) {
          toast(errorMessage(e), 'error');
        } finally {
          setGroupLoading(false);
          setLoadingChatId(null);
        }
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    initTelegram();
    void loadBootstrap();
  }, [loadBootstrap]);

  const selectGroup = (chatId: number) => {
    setSwitcherOpen(false);
    if (chatId === activeChatId && detail) return;
    activeChatRef.current = chatId;
    setActiveChatId(chatId);
    setDetail(null);
    void loadGroup(chatId, {});
  };

  const patchSettings = useCallback((patch: Partial<Settings>) => {
    const chatId = activeChatId;
    if (!chatId) return;
    haptic('tap');
    setDetail((d) => (d && d.group.chatId === chatId ? { ...d, settings: { ...d.settings, ...patch } } : d));
    setSaving((s) => s + 1);
    callEndpoint<Settings>('updateSettings', { chatId, patch })
      .catch((e) => {
        toast(errorMessage(e), 'error');
        if (activeChatRef.current === chatId) void loadGroup(chatId, { silent: true });
      })
      .finally(() => setSaving((s) => Math.max(0, s - 1)));
  }, [activeChatId, loadGroup, toast]);

  const addBlock = useCallback(async (pattern: string, isRegex: boolean, action: ModAction) => {
    const chatId = activeChatId;
    if (!chatId) return;
    const res = await callEndpoint<{ item: BlacklistItem }>('addBlocklist', { chatId, pattern, isRegex, action });
    setDetail((d) => (d && d.group.chatId === chatId ? { ...d, blacklist: [res.item, ...d.blacklist] } : d));
    haptic('success');
    toast('Added to the blocklist');
  }, [activeChatId, toast]);

  const removeBlock = useCallback(async (id: number) => {
    const chatId = activeChatId;
    if (!chatId) return;
    let removed: BlacklistItem | undefined;
    setDetail((d) => {
      if (!d || d.group.chatId !== chatId) return d;
      removed = d.blacklist.find((b) => b.id === id);
      return { ...d, blacklist: d.blacklist.filter((b) => b.id !== id) };
    });
    try {
      await callEndpoint('removeBlocklist', { chatId, id });
      haptic('success');
    } catch (e) {
      toast(errorMessage(e), 'error');
      if (removed) {
        const restore = removed;
        setDetail((d) => (d && d.group.chatId === chatId ? { ...d, blacklist: [restore, ...d.blacklist] } : d));
      }
    }
  }, [activeChatId, toast]);

  const removeWarn = useCallback(async (warnId: number) => {
    const chatId = activeChatId;
    if (!chatId) return;
    setDetail((d) => {
      if (!d || d.group.chatId !== chatId) return d;
      return {
        ...d,
        warns: d.warns.filter((w) => w.id !== warnId),
        stats: { ...d.stats, warnings: Math.max(0, d.stats.warnings - 1) },
      };
    });
    try {
      await callEndpoint('removeWarn', { chatId, warnId });
      haptic('success');
      toast('Warning removed');
    } catch (e) {
      toast(errorMessage(e), 'error');
      if (activeChatRef.current === chatId) void loadGroup(chatId, { silent: true });
    }
  }, [activeChatId, loadGroup, toast]);

  const clearUserWarns = useCallback(async (userId: number) => {
    const chatId = activeChatId;
    if (!chatId) return;
    const removedCount = detail?.warns.filter((w) => w.userId === userId).length ?? 0;
    setDetail((d) => {
      if (!d || d.group.chatId !== chatId) return d;
      return {
        ...d,
        warns: d.warns.filter((w) => w.userId !== userId),
        stats: { ...d.stats, warnings: Math.max(0, d.stats.warnings - removedCount) },
      };
    });
    try {
      await callEndpoint('clearWarns', { chatId, userId });
      haptic('success');
      toast('Warnings cleared');
    } catch (e) {
      toast(errorMessage(e), 'error');
      if (activeChatRef.current === chatId) void loadGroup(chatId, { silent: true });
    }
  }, [activeChatId, detail, loadGroup, toast]);

  if (loading) {
    return (
      <div className="app-root">
        <div className="bg-decor" aria-hidden="true"><span className="orb orb-a" /><span className="orb orb-b" /></div>
        <LoadingScreen />
      </div>
    );
  }

  if (error || !bootstrap) {
    return (
      <div className="app-root">
        <div className="bg-decor" aria-hidden="true"><span className="orb orb-a" /><span className="orb orb-b" /></div>
        <ErrorScreen message={error || 'Unable to load your account.'} onRetry={() => void loadBootstrap()} />
      </div>
    );
  }

  if (!bootstrap.groups.length) {
    return (
      <div className="app-root">
        <div className="bg-decor" aria-hidden="true"><span className="orb orb-a" /><span className="orb orb-b" /></div>
        <NoGroupsScreen bootstrap={bootstrap} />
        <ToastViewport toasts={toasts} onDismiss={dismissToast} />
      </div>
    );
  }

  const activeSummary = bootstrap.groups.find((g) => g.chatId === activeChatId) ?? bootstrap.groups[0];
  const activeGroup = detail && detail.group.chatId === activeChatId
    ? { ...detail.group, role: activeSummary.role }
    : activeSummary;

  return (
    <div className="app-root">
      <div className="bg-decor" aria-hidden="true"><span className="orb orb-a" /><span className="orb orb-b" /><span className="orb orb-c" /></div>
      <div className="app-shell">
        <Header
          bootstrap={bootstrap}
          activeGroup={activeGroup}
          saving={saving > 0}
          onOpenSwitcher={() => setSwitcherOpen(true)}
        />
        {demoMode && demoNotice && (
          <div className="demo-banner">
            <span className="demo-dot" />
            <span>Preview mode — showing sample data. Open inside Telegram to manage your real groups.</span>
            <button type="button" className="demo-close" aria-label="Hide preview notice" onClick={() => setDemoNotice(false)}>
              <Icon name="x" size={14} />
            </button>
          </div>
        )}
        <main className="app-main">
          {groupLoading || (!detail && activeChatId !== null) ? (
            <GroupSkeleton />
          ) : detail ? (
            <>
              {tab === 'overview' && <OverviewTab detail={detail} onPatch={patchSettings} onGoTab={setTab} />}
              {tab === 'protect' && (
                <ProtectTab detail={detail} onPatch={patchSettings} onAddBlock={addBlock} onRemoveBlock={removeBlock} />
              )}
              {tab === 'welcome' && <WelcomeTab detail={detail} onPatch={patchSettings} />}
              {tab === 'activity' && (
                <ActivityTab
                  detail={detail}
                  onPatch={patchSettings}
                  onRemoveWarn={removeWarn}
                  onClearUserWarns={clearUserWarns}
                />
              )}
            </>
          ) : (
            <Card className="state-card" padding="lg">
              <div className="state-icon tone-amber"><Icon name="alert" size={26} /></div>
              <h2 className="state-title">Couldn't load this group</h2>
              <p className="state-text">Check that Sentinel is still in the group, then try again.</p>
              <Button
                icon="refresh"
                onClick={() => { if (activeChatId !== null) void loadGroup(activeChatId, {}); }}
              >
                Retry
              </Button>
            </Card>
          )}
        </main>
        <BottomNav tab={tab} onChange={(next) => { haptic('tap'); setTab(next); }} />
        <GroupSwitcher
          open={switcherOpen}
          onClose={() => setSwitcherOpen(false)}
          groups={bootstrap.groups}
          activeChatId={activeChatId}
          onSelect={selectGroup}
          botUsername={bootstrap.bot.username || 'sentinel_bot'}
          loadingChatId={loadingChatId}
        />
      </div>
      <ToastViewport toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
