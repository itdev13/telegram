import { useEffect, useState } from 'react';
import useSso from './hooks/useSso';
import { api } from './api';
import Header from './components/Header';
import ConnectionTypeSelector from './components/ConnectionTypeSelector';
import ConnectionDashboard from './components/ConnectionDashboard';
import BotSetupCard from './components/BotSetupCard';
import PhoneSetupCard from './components/PhoneSetupCard';
import WalletBanner from './components/WalletBanner';
import CrossPromoBanner from './components/CrossPromoBanner';
import UnlimitedUpgradeBanner from './components/UnlimitedUpgradeBanner';
import TabBar from './components/TabBar';
import WorkflowsTab from './components/WorkflowsTab';
import PricingTab from './components/PricingTab';
import SupportTab from './components/SupportTab';
import { Loader, AlertCircle, TelegramIcon } from './components/Icons';
import { useI18n } from './i18n/I18nContext';

export default function App() {
  const { user, loading: ssoLoading, error: ssoError, ssoPayload } = useSso();
  const { applyDetectedLang } = useI18n();
  const [appState, setAppState] = useState('loading'); // loading | error | disconnected | connected
  const [botInfo, setBotInfo] = useState(null);
  const [phoneInfo, setPhoneInfo] = useState(null);
  const [setupType, setSetupType] = useState(null); // null | 'bot' | 'phone'
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneExpired, setPhoneExpired] = useState(false);
  const [discTab, setDiscTab] = useState('connections'); // active tab on the disconnected view

  // Fetch config once SSO resolves
  useEffect(() => {
    if (ssoLoading) return;
    if (ssoError) { setAppState('error'); setErrorMsg(ssoError); return; }
    if (!user) return;

    const fetchConfig = async () => {
      try {
        const config = await api.call('GET', `/settings/${user.locationId}`, ssoPayload);
        if (config.botConnected && config.bot) setBotInfo(config.bot);
        if (config.phoneConnected && config.phone) setPhoneInfo(config.phone);
        setPhoneExpired(!!config.phoneSessionExpired);
        setAppState(config.botConnected || config.phoneConnected ? 'connected' : 'disconnected');
      } catch {
        setAppState('disconnected');
      }
    };
    fetchConfig();
  }, [user, ssoLoading, ssoError, ssoPayload]);

  // Auto-pick the UI language from the CRM sub-account's locale (unless the user
  // has already chosen one). Best-effort and non-blocking — failures are ignored.
  useEffect(() => {
    if (ssoLoading || ssoError || !user?.locationId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await api.call('GET', `/settings/${user.locationId}/locale`, ssoPayload);
        if (!cancelled && res?.data?.lang) applyDetectedLang(res.data.lang);
      } catch {
        /* ignore — browser-language detection already applied as fallback */
      }
    })();
    return () => { cancelled = true; };
  }, [user, ssoLoading, ssoError, ssoPayload, applyDetectedLang]);

  // ── Loading ──────────────────────────────────────
  if (appState === 'loading') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
        <div className="flex flex-col items-center justify-center min-h-[420px] gap-4 animate-fade-in">
          <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#e8f6fd] to-[#d2ecfa] ring-1 ring-tg/15 shadow-[var(--shadow-glow-tg)] flex items-center justify-center">
            <TelegramIcon size={32} />
          </div>
          <div className="flex items-center gap-2 text-slate-500">
            <Loader /> <span className="text-sm font-medium">Connecting…</span>
          </div>
          <p className="text-[13px] text-slate-400">Verifying your session</p>
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────
  if (appState === 'error') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
        <div className="flex gap-3 p-6 bg-red-50 rounded-2xl ring-1 ring-red-200 shadow-[var(--shadow-card)] animate-fade-up">
          <div className="shrink-0 mt-0.5 text-red-600"><AlertCircle /></div>
          <div>
            <h3 className="text-[15px] font-bold text-red-900 mb-1">Connection Error</h3>
            <p className="text-sm text-red-700 mb-3">{errorMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-semibold text-slate-700 bg-white ring-1 ring-slate-300 rounded-xl shadow-sm hover:bg-slate-50 transition-colors"
            >
              Refresh Page
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── Connected (at least one) ─────────────────────
  if (appState === 'connected') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
        <Header botConnected={!!botInfo} phoneConnected={!!phoneInfo} />
        <UnlimitedUpgradeBanner locationId={user?.locationId} />
        <WalletBanner user={user} ssoPayload={ssoPayload} />
        {phoneExpired && !phoneInfo && (
          <div className="mb-6 flex gap-3 p-5 bg-amber-50 rounded-2xl ring-1 ring-amber-200 shadow-[var(--shadow-card)]">
            <div className="shrink-0 mt-0.5 text-amber-600"><AlertCircle /></div>
            <div className="flex-1">
              <h3 className="text-[15px] font-bold text-amber-900 mb-1">
                Action needed: reconnect your Telegram phone
              </h3>
              <p className="text-sm text-amber-700">
                Due to a temporary glitch on Telegram&apos;s side, some phone connections were
                disconnected. Please reconnect your phone number to resume syncing private messages.
                We&apos;re working closely with the Telegram team to ensure this doesn&apos;t happen
                again. You can reconnect under &ldquo;Add another connection&rdquo; below.
              </p>
            </div>
          </div>
        )}
        <ConnectionDashboard
          botInfo={botInfo}
          phoneInfo={phoneInfo}
          user={user}
          ssoPayload={ssoPayload}
          onBotDisconnect={() => {
            setBotInfo(null);
            if (!phoneInfo) setAppState('disconnected');
          }}
          onPhoneDisconnect={() => {
            setPhoneInfo(null);
            if (!botInfo) setAppState('disconnected');
          }}
          onBotConnected={(bot) => { setBotInfo(bot); setAppState('connected'); }}
          onPhoneConnected={(phone) => { setPhoneInfo(phone); setPhoneExpired(false); setAppState('connected'); }}
        />
        <div className="mt-6">
          <CrossPromoBanner />
        </div>
      </div>
    );
  }

  // ── Disconnected ─────────────────────────────────
  return (
    <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
      <Header botConnected={false} phoneConnected={false} />
      <UnlimitedUpgradeBanner locationId={user?.locationId} />

      {/* Tabs are always present — hidden only while a setup flow is open so it gets full focus. */}
      {!setupType && (
        <div className="mb-5">
          <TabBar activeTab={discTab} onChange={setDiscTab} />
        </div>
      )}

      {phoneExpired && !setupType && discTab === 'connections' && (
        <div className="mb-6 flex gap-3 p-5 bg-amber-50 border border-amber-200 rounded-xl">
          <div className="shrink-0 mt-0.5 text-amber-600"><AlertCircle /></div>
          <div className="flex-1">
            <h3 className="text-[15px] font-semibold text-amber-900 mb-1">
              Action needed: reconnect your Telegram phone
            </h3>
            <p className="text-sm text-amber-700">
              Due to a temporary glitch on Telegram&apos;s side, some phone connections were
              disconnected. Please reconnect your phone number below to resume syncing private
              messages. We&apos;re working closely with the Telegram team to ensure this
              doesn&apos;t happen again.
            </p>
          </div>
        </div>
      )}

      {!setupType && discTab === 'connections' && (
        <>
          <ConnectionTypeSelector
            onSelectBot={() => setSetupType('bot')}
            onSelectPhone={() => setSetupType('phone')}
          />
          <div className="mt-6">
            <CrossPromoBanner />
          </div>
        </>
      )}

      {/* Other tabs — available before connecting too */}
      {!setupType && discTab === 'workflows' && <div key="workflows" className="animate-fade-up"><WorkflowsTab /></div>}
      {!setupType && discTab === 'pricing' && <div key="pricing" className="animate-fade-up"><PricingTab /></div>}
      {!setupType && discTab === 'support' && <div key="support" className="animate-fade-up"><SupportTab user={user} ssoPayload={ssoPayload} /></div>}

      {setupType === 'bot' && (
        <BotSetupCard
          user={user}
          ssoPayload={ssoPayload}
          onConnected={(bot) => { setBotInfo(bot); setAppState('connected'); setSetupType(null); }}
          onBack={() => setSetupType(null)}
        />
      )}

      {setupType === 'phone' && (
        <PhoneSetupCard
          user={user}
          ssoPayload={ssoPayload}
          onConnected={(phone) => { setPhoneInfo(phone); setAppState('connected'); setSetupType(null); }}
          onBack={() => setSetupType(null)}
        />
      )}

      {/* How it works - shown on the Connections tab when no setup type selected */}
      {!setupType && discTab === 'connections' && (
        <div className="mt-8 space-y-5 animate-fade-up">
          {/* Messaging flow */}
          <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)]">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-5">Two-Way Messaging</h3>
            <div className="flex items-start gap-2">
              {[
                { emoji: '💬', label: 'Customer sends a message on Telegram' },
                { emoji: '⚡', label: 'TeleSync syncs it to your inbox' },
                { emoji: '👤', label: 'Your team replies from the inbox' },
                { emoji: '✅', label: 'Customer gets the reply on Telegram' },
              ].map((item, i, arr) => (
                <div key={i} className="flex-1 flex items-start">
                  <div className="flex-1 flex flex-col items-center text-center">
                    <div className="w-11 h-11 rounded-2xl bg-tg-light ring-1 ring-tg/10 flex items-center justify-center text-xl mb-2">{item.emoji}</div>
                    <div className="text-xs text-slate-600 leading-snug">{item.label}</div>
                  </div>
                  {i < arr.length - 1 && (
                    <svg className="w-4 h-4 text-slate-300 mt-3 shrink-0" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" /></svg>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Workflow automations */}
          <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)]">
            <h3 className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-2">Workflow Automations</h3>
            <p className="text-sm text-slate-500 mb-4">
              Build powerful automations with Telegram triggers and actions inside your workflows.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div className="rounded-xl bg-slate-50/70 ring-1 ring-slate-100 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="text-xs font-bold text-slate-900">12 Triggers</span>
                </div>
                <div className="space-y-2">
                  {[
                    'New message received',
                    'New subscriber',
                    'Bot command (/start, /help)',
                    'Media received (photo, file)',
                    'Contact replied after silence',
                    'Message delivery failed',
                  ].map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                      {t}
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50/70 ring-1 ring-slate-100 p-4">
                <div className="flex items-center gap-2 mb-3">
                  <span className="w-2 h-2 rounded-full bg-tg" />
                  <span className="text-xs font-bold text-slate-900">13 Actions</span>
                </div>
                <div className="space-y-2">
                  {[
                    'Send message, photo, or file',
                    'Send message with buttons',
                    'Send via phone account',
                    'Send to groups',
                    'React, pin, edit, delete',
                    'Generate invite links',
                  ].map((a, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-slate-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-tg shrink-0" />
                      {a}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Pricing hint */}
            <div className="mt-5 pt-4 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                <span>Pay-as-you-go pricing starting at</span>
                <span className="font-bold text-slate-900">$0.01/message</span>
                <span>— connect to view full pricing details.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
