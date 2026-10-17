import { useState } from 'react';
import BotConnectedCard from './BotConnectedCard';
import PhoneConnectedCard from './PhoneConnectedCard';
import BotSetupCard from './BotSetupCard';
import PhoneSetupCard from './PhoneSetupCard';
import WorkflowsTab from './WorkflowsTab';
import PricingTab from './PricingTab';
import SupportTab from './SupportTab';
import { PlusIcon, TelegramIcon, PhoneIcon } from './Icons';

const TABS = [
  { id: 'connections', label: 'Connections' },
  { id: 'workflows', label: 'Automations' },
  { id: 'pricing', label: 'Pricing' },
  { id: 'support', label: '🆘 Support' },
];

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
  const [activeTab, setActiveTab] = useState('connections');
  const [addingType, setAddingType] = useState(null); // null | 'bot' | 'phone'

  // If adding a new connection, show the setup form
  if (addingType === 'bot') {
    return (
      <BotSetupCard
        user={user}
        ssoPayload={ssoPayload}
        onConnected={(bot) => { onBotConnected(bot); setAddingType(null); }}
        onBack={() => setAddingType(null)}
      />
    );
  }

  if (addingType === 'phone') {
    return (
      <PhoneSetupCard
        user={user}
        ssoPayload={ssoPayload}
        onConnected={(phone) => { onPhoneConnected(phone); setAddingType(null); }}
        onBack={() => setAddingType(null)}
      />
    );
  }

  return (
    <div className="space-y-4">
      {/* Tab navigation */}
      <div className="flex gap-1 p-1 bg-gray-100 rounded-xl">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 px-4 py-2 text-sm font-medium rounded-lg transition-all ${
              activeTab === tab.id
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      {activeTab === 'connections' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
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
            <div className="border border-dashed border-gray-300 rounded-2xl p-5 hover:border-telegram/50 transition-colors">
              <div className="flex items-center gap-3 mb-3">
                <PlusIcon className="text-gray-400" />
                <span className="text-sm font-medium text-gray-700">Add another connection</span>
              </div>
              <div className="flex gap-2">
                {!botInfo && (
                  <button
                    onClick={() => setAddingType('bot')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-telegram transition-colors"
                  >
                    <TelegramIcon size={16} /> Add Bot
                  </button>
                )}
                {!phoneInfo && (
                  <button
                    onClick={() => setAddingType('phone')}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 hover:border-telegram transition-colors"
                  >
                    <PhoneIcon size={16} className="text-gray-500" /> Add Phone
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
              className="w-full text-left flex flex-col gap-2 p-5 bg-gradient-to-br from-sky-50 to-white rounded-2xl border border-sky-100 hover:border-sky-300 hover:shadow-sm transition-all"
            >
              <div className="text-2xl">⚡</div>
              <div className="text-sm font-semibold text-gray-900">Workflow Automations</div>
              <p className="text-xs text-gray-500 leading-relaxed">
                Use <strong>12 triggers</strong> and <strong>13 actions</strong> — auto-reply, send to groups, react with emojis, and more.
              </p>
              <span className="text-xs text-sky-600 font-medium mt-1">View details →</span>
            </button>

            {/* At a glance */}
            <div className="p-5 bg-white rounded-2xl border border-gray-200 shadow-sm">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">At a glance</div>
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Bot</span>
                  <span className={`font-medium ${botInfo ? 'text-green-600' : 'text-gray-400'}`}>
                    {botInfo ? 'Connected' : 'Not connected'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Phone</span>
                  <span className={`font-medium ${phoneInfo ? 'text-green-600' : 'text-gray-400'}`}>
                    {phoneInfo ? 'Connected' : 'Not connected'}
                  </span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Two-way sync</span>
                  <span className={`font-medium ${botInfo || phoneInfo ? 'text-green-600' : 'text-gray-400'}`}>
                    {botInfo || phoneInfo ? 'Active' : 'Idle'}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setActiveTab('pricing')}
                className="w-full mt-4 text-xs font-medium text-gray-600 hover:text-telegram bg-gray-50 hover:bg-sky-50 rounded-lg py-2 transition-colors"
              >
                View pricing →
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'workflows' && <WorkflowsTab />}
      {activeTab === 'pricing' && <PricingTab />}
      {activeTab === 'support' && <SupportTab user={user} ssoPayload={ssoPayload} />}
    </div>
  );
}
