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
import { Loader, AlertCircle } from './components/Icons';

export default function App() {
  const { user, loading: ssoLoading, error: ssoError, ssoPayload } = useSso();
  const [appState, setAppState] = useState('loading'); // loading | error | disconnected | connected
  const [botInfo, setBotInfo] = useState(null);
  const [phoneInfo, setPhoneInfo] = useState(null);
  const [setupType, setSetupType] = useState(null); // null | 'bot' | 'phone'
  const [errorMsg, setErrorMsg] = useState('');
  const [phoneExpired, setPhoneExpired] = useState(false);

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

  // ── Loading ──────────────────────────────────────
  if (appState === 'loading') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
        <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
          <div className="w-12 h-12 flex items-center justify-center"><Loader /></div>
          <p className="text-base font-medium text-gray-900">Connecting...</p>
          <p className="text-sm text-gray-500">Verifying your session</p>
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────
  if (appState === 'error') {
    return (
      <div className="max-w-5xl mx-auto px-6 py-8 min-h-screen">
        <div className="flex gap-3 p-6 bg-red-50 border border-red-200 rounded-xl">
          <AlertCircle />
          <div>
            <h3 className="text-[15px] font-semibold text-red-900 mb-1">Connection Error</h3>
            <p className="text-sm text-red-700 mb-3">{errorMsg}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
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
        <UnlimitedUpgradeBanner />
        <WalletBanner user={user} ssoPayload={ssoPayload} />
        {phoneExpired && !phoneInfo && (
          <div className="mb-6 flex gap-3 p-5 bg-amber-50 border border-amber-200 rounded-xl">
            <div className="shrink-0 mt-0.5 text-amber-600"><AlertCircle /></div>
            <div className="flex-1">
              <h3 className="text-[15px] font-semibold text-amber-900 mb-1">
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
      <UnlimitedUpgradeBanner />

      {phoneExpired && !setupType && (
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

      {!setupType && (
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

      {/* How it works - shown when no setup type selected */}
      {!setupType && (
        <div className="mt-8 space-y-6">
          {/* Messaging flow */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Two-Way Messaging</h3>
            <div className="flex items-start gap-3">
              {[
                { emoji: '💬', label: 'Customer sends a message on Telegram' },
                { emoji: '⚡', label: 'TeleSync syncs it to your inbox' },
                { emoji: '👤', label: 'Your team replies from the inbox' },
                { emoji: '✅', label: 'Customer gets the reply on Telegram' },
              ].map((item, i) => (
                <div key={i} className="flex-1 flex flex-col items-center text-center">
                  <div className="text-2xl mb-2">{item.emoji}</div>
                  <div className="text-xs text-gray-600 leading-snug">{item.label}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Workflow automations */}
          <div className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Workflow Automations</h3>
            <p className="text-sm text-gray-500 mb-4">
              Build powerful automations with Telegram triggers and actions inside your workflows.
            </p>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-green-400" />
                  <span className="text-xs font-semibold text-gray-900">12 Triggers</span>
                </div>
                <div className="space-y-1.5">
                  {[
                    'New message received',
                    'New subscriber',
                    'Bot command (/start, /help)',
                    'Media received (photo, file)',
                    'Contact replied after silence',
                    'Message delivery failed',
                  ].map((t, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-green-400 shrink-0" />
                      {t}
                    </div>
                  ))}
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 mb-2">
                  <span className="w-2 h-2 rounded-full bg-telegram" />
                  <span className="text-xs font-semibold text-gray-900">13 Actions</span>
                </div>
                <div className="space-y-1.5">
                  {[
                    'Send message, photo, or file',
                    'Send message with buttons',
                    'Send via phone account',
                    'Send to groups',
                    'React, pin, edit, delete',
                    'Generate invite links',
                  ].map((a, i) => (
                    <div key={i} className="flex items-center gap-2 text-xs text-gray-600">
                      <span className="w-1.5 h-1.5 rounded-full bg-telegram shrink-0" />
                      {a}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Pricing hint */}
            <div className="mt-4 pt-4 border-t border-gray-100">
              <div className="flex items-center gap-2 text-xs text-gray-500">
                <span>Pay-as-you-go pricing starting at</span>
                <span className="font-semibold text-gray-900">$0.01/message</span>
                <span>— connect to view full pricing details.</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
