import { useState } from 'react';
import { TelegramIcon, AlertCircle, Loader, ChevronDown } from './Icons';
import { api } from '../api';

export default function BotSetupCard({ user, ssoPayload, onConnected, onBack }) {
  const [botToken, setBotToken] = useState('');
  const [tokenVisible, setTokenVisible] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleConnect = async () => {
    if (!botToken.trim()) { setErrorMsg('Please enter your bot token'); return; }
    if (!/^\d+:[A-Za-z0-9_-]{35,}$/.test(botToken.trim())) {
      setErrorMsg("This doesn't look like a valid bot token. Format: 123456789:ABCdef...");
      return;
    }

    setErrorMsg('');
    setConnecting(true);
    try {
      const result = await api.call('POST', `/settings/${user.locationId}/connect`, ssoPayload, {
        botToken: botToken.trim(),
      });
      onConnected(result.bot);
    } catch (err) {
      setErrorMsg(err.message || 'Failed to connect bot.');
      setConnecting(false);
    }
  };

  const steps = [
    { num: '1', title: 'Open Telegram', desc: 'Search for "@BotFather" and start a chat' },
    { num: '2', title: 'Create a new bot', desc: 'Send /newbot and follow the prompts' },
    { num: '3', title: 'Choose a name', desc: 'Give your bot a display name (e.g., "Acme Support")' },
    { num: '4', title: 'Choose a username', desc: 'Pick a unique username ending in "bot"' },
    { num: '5', title: 'Copy the token', desc: 'BotFather will send you a token — paste it below' },
  ];

  return (
    <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] animate-fade-up">
      <button onClick={onBack} className="inline-flex items-center gap-1.5 text-sm bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl shadow-sm font-semibold px-3 py-1.5 hover:border-tg hover:text-tg-dark transition mb-4">
        &#8592; Back
      </button>
      <h2 className="text-lg font-bold tracking-[-0.01em] text-slate-900 mb-1">Connect Your Telegram Bot</h2>
      <p className="text-sm text-slate-500 mb-5">
        You'll need a Bot Token from <strong className="text-slate-700">@BotFather</strong>. If you don't have one, follow the instructions below.
      </p>

      {/* Collapsible instructions */}
      <button
        onClick={() => setShowInstructions(!showInstructions)}
        className="flex items-center justify-between w-full px-3.5 py-3 bg-slate-50 rounded-xl ring-1 ring-slate-200/70 text-sm text-slate-700 font-semibold hover:bg-slate-100 transition mb-4"
      >
        <span>{showInstructions ? 'Hide' : 'Show'} setup instructions</span>
        <ChevronDown open={showInstructions} />
      </button>

      {showInstructions && (
        <div className="bg-tg-light rounded-xl p-5 mb-5 ring-1 ring-tg/10 animate-fade-in">
          <div className="space-y-3 stagger">
            {steps.map((step) => (
              <div key={step.num} className="flex gap-3">
                <div className="w-6 h-6 rounded-full bg-tg text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5 shadow-[var(--shadow-glow-tg)]">
                  {step.num}
                </div>
                <div>
                  <div className="text-sm font-semibold text-slate-900">{step.title}</div>
                  <div className="text-xs text-slate-500">{step.desc}</div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex items-start gap-2 mt-4 pt-3 border-t border-tg/15 text-xs text-tg-dark">
            <span>Already have a bot? Message <strong>@BotFather</strong> and send <code className="bg-white/70 ring-1 ring-tg/10 px-1 rounded">/mybots</code>.</span>
          </div>
        </div>
      )}

      {/* Token input */}
      <div className="mb-4">
        <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">Bot Token</label>
        <div className="relative">
          <input
            type={tokenVisible ? 'text' : 'password'}
            placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz..."
            value={botToken}
            onChange={(e) => { setBotToken(e.target.value); setErrorMsg(''); }}
            onKeyDown={(e) => { if (e.key === 'Enter') handleConnect(); }}
            disabled={connecting}
            className={`w-full h-11 px-3.5 pr-16 rounded-xl bg-white ring-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition disabled:opacity-60 ${errorMsg ? 'ring-red-300 focus:ring-red-400/40' : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'}`}
          />
          <button
            onClick={() => setTokenVisible(!tokenVisible)}
            type="button"
            className="absolute right-2 top-1/2 -translate-y-1/2 text-xs font-semibold text-slate-500 hover:text-tg-dark px-2 py-1 transition"
          >
            {tokenVisible ? 'Hide' : 'Show'}
          </button>
        </div>
        {errorMsg && (
          <div className="flex items-center gap-1.5 mt-2 text-sm text-red-600">
            <AlertCircle /> <span>{errorMsg}</span>
          </div>
        )}
      </div>

      {/* Connect button */}
      <button
        onClick={handleConnect}
        disabled={connecting}
        className="inline-flex items-center justify-center gap-2 w-full h-11 px-5 bg-gradient-to-r from-tg to-tg-dark text-white text-sm font-semibold rounded-xl shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition disabled:opacity-60"
      >
        {connecting ? <><Loader /> Validating & connecting...</> : <><TelegramIcon size={18} /> Connect Bot</>}
      </button>
    </div>
  );
}
