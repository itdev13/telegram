import { useState } from 'react';
import BotConnectedCard from './BotConnectedCard';
import PhoneConnectedCard from './PhoneConnectedCard';
import BotSetupCard from './BotSetupCard';
import PhoneSetupCard from './PhoneSetupCard';
import WorkflowsTab from './WorkflowsTab';
import PricingTab from './PricingTab';
import SupportTab from './SupportTab';
import TabBar from './TabBar';
import HowItWorksTab from './HowItWorksTab';
import { PlusIcon, TelegramIcon, PhoneIcon } from './Icons';
import { useT } from '../i18n/I18nContext';

export default function ConnectionDashboard({
  botInfo,
  phoneInfo,
  user,
  ssoPayload,
  onBotDisconnect,
  onPhoneDisconnect,
  onBotConnected,
  onPhoneConnected,
}) {
  const t = useT();
  const [activeTab, setActiveTab] = useState('connections');
  const [addingType, setAddingType] = useState(null); // null | 'bot' | 'phone'

  return (
    <div className="space-y-5">
      {/* Tab navigation — always visible, including while adding a connection. */}
      <TabBar activeTab={activeTab} onChange={(id) => { setActiveTab(id); setAddingType(null); }} />

      {/* Adding a connection renders inside the Connections tab, so the tab bar stays put. */}
      {activeTab === 'connections' && addingType === 'bot' && (
        <BotSetupCard
          user={user}
          ssoPayload={ssoPayload}
          onConnected={(bot) => { onBotConnected(bot); setAddingType(null); }}
          onBack={() => setAddingType(null)}
        />
      )}
      {activeTab === 'connections' && addingType === 'phone' && (
        <PhoneSetupCard
          user={user}
          ssoPayload={ssoPayload}
          onConnected={(phone) => { onPhoneConnected(phone); setAddingType(null); }}
          onBack={() => setAddingType(null)}
        />
      )}

      {/* Tab content */}
      {activeTab === 'connections' && !addingType && (
        <div key="connections" className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start animate-fade-up">
          {/* Left / main column: connections */}
          <div className="lg:col-span-2 space-y-4">
          {/* Connected cards */}
          {botInfo && (
            <BotConnectedCard
              botInfo={botInfo}
              user={user}
              ssoPayload={ssoPayload}
              onDisconnect={onBotDisconnect}
            />
          )}
          {phoneInfo && (
            <PhoneConnectedCard
              phoneInfo={phoneInfo}
              user={user}
              ssoPayload={ssoPayload}
              onDisconnect={onPhoneDisconnect}
            />
          )}

          {/* Add connection button */}
          {(!botInfo || !phoneInfo) && (
            <div className="border border-dashed border-slate-300 rounded-2xl p-5 hover:border-tg/50 hover:bg-tg-light/30 transition-colors">
              <div className="flex items-center gap-2.5 mb-3.5">
                <span className="w-7 h-7 rounded-lg bg-slate-100 flex items-center justify-center">
                  <PlusIcon className="text-slate-500" />
                </span>
                <span className="text-sm font-semibold text-slate-700">{t('dashboard.addAnother')}</span>
              </div>
              <div className="flex gap-2">
                {!botInfo && (
                  <button
                    onClick={() => setAddingType('bot')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-sm hover:border-tg hover:text-tg-dark hover:shadow transition-all"
                  >
                    <TelegramIcon size={16} /> {t('dashboard.addBot')}
                  </button>
                )}
                {!phoneInfo && (
                  <button
                    onClick={() => setAddingType('phone')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-[13px] font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl shadow-sm hover:border-tg hover:text-tg-dark hover:shadow transition-all"
                  >
                    <PhoneIcon size={16} className="text-slate-500" /> {t('dashboard.addPhone')}
                  </button>
                )}
              </div>
            </div>
          )}

          </div>

          {/* Right / sidebar column: automations + quick info */}
          <div className="space-y-4">
            {/* Workflow automations */}
            <button
              onClick={() => setActiveTab('workflows')}
              className="group w-full text-left flex flex-col gap-2 p-5 bg-gradient-to-br from-tg-light via-white to-white rounded-2xl ring-1 ring-tg/15 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] hover:-translate-y-0.5 transition-all"
            >
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-tg to-tg-dark text-white flex items-center justify-center shadow-[var(--shadow-glow-tg)] text-lg">
                ⚡
              </div>
              <div className="text-sm font-bold text-slate-900 mt-1">{t('dashboard.workflowTitle')}</div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {t('dashboard.workflowUse')} <strong className="text-slate-700">{t('dashboard.workflowTriggers')}</strong> {t('dashboard.workflowAnd')} <strong className="text-slate-700">{t('dashboard.workflowActions')}</strong> {t('dashboard.workflowRest')}
              </p>
              <span className="inline-flex items-center gap-1 text-xs text-tg-dark font-semibold mt-1">
                {t('dashboard.viewDetails')}
                <svg className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M17 8l4 4m0 0l-4 4m4-4H3" /></svg>
              </span>
            </button>

            {/* At a glance */}
            <div className="p-5 bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[var(--shadow-card)]">
              <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mb-3.5">{t('dashboard.atAGlance')}</div>
              <div className="space-y-3">
                {[
                  { label: t('dashboard.glanceBot'), ok: !!botInfo, on: t('dashboard.connected'), off: t('dashboard.notConnected') },
                  { label: t('dashboard.glancePhone'), ok: !!phoneInfo, on: t('dashboard.connected'), off: t('dashboard.notConnected') },
                  { label: t('dashboard.glanceSync'), ok: !!(botInfo || phoneInfo), on: t('dashboard.syncActive'), off: t('dashboard.syncIdle') },
                ].map((row) => (
                  <div key={row.label} className="flex items-center justify-between text-sm">
                    <span className="text-slate-500">{row.label}</span>
                    <span className={`inline-flex items-center gap-1.5 font-semibold ${row.ok ? 'text-emerald-600' : 'text-slate-400'}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${row.ok ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                      {row.ok ? row.on : row.off}
                    </span>
                  </div>
                ))}
              </div>
              <button
                onClick={() => setActiveTab('pricing')}
                className="w-full mt-4 text-xs font-semibold text-slate-600 hover:text-tg-dark bg-slate-50 hover:bg-tg-light rounded-xl py-2.5 transition-colors"
              >
                {t('dashboard.viewPricing')}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'howto' && <div key="howto" className="animate-fade-up"><HowItWorksTab /></div>}
      {activeTab === 'workflows' && <div key="workflows" className="animate-fade-up"><WorkflowsTab /></div>}
      {activeTab === 'pricing' && <div key="pricing" className="animate-fade-up"><PricingTab /></div>}
      {activeTab === 'support' && <div key="support" className="animate-fade-up"><SupportTab user={user} ssoPayload={ssoPayload} /></div>}
    </div>
  );
}
