import { useState } from 'react';
import { PhoneIcon, CheckCircle, ExternalLink } from './Icons';
import DisconnectModal from './DisconnectModal';
import { api } from '../api';

export default function PhoneConnectedCard({ phoneInfo, user, ssoPayload, onDisconnect }) {
  const [showConfirm, setShowConfirm] = useState(false);

  const maskedPhone = phoneInfo.phoneNumber
    ? phoneInfo.phoneNumber.slice(0, 4) + ' ***-***-' + phoneInfo.phoneNumber.slice(-4)
    : 'Connected';

  const handleDisconnect = async () => {
    setShowConfirm(false);
    try {
      await api.call('DELETE', `/settings/${user.locationId}/phone/disconnect`, ssoPayload);
    } catch (err) {
      console.error('Phone disconnect failed:', err);
    }
    onDisconnect();
  };

  return (
    <>
      <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow">
        <div className="flex items-center gap-2.5 mb-5">
          <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center ring-1 ring-emerald-100">
            <CheckCircle />
          </span>
          <span className="font-bold text-slate-900 text-[15px]">Phone Number</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
            Active
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-50 rounded-xl p-3.5 ring-1 ring-slate-100">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Phone</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums">{maskedPhone}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3.5 ring-1 ring-slate-100">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Username</div>
            <div className="text-sm font-semibold text-slate-900">
              {phoneInfo.telegramUsername ? `@${phoneInfo.telegramUsername}` : 'N/A'}
            </div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3.5 ring-1 ring-slate-100 col-span-2">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">Name</div>
            <div className="text-sm font-semibold text-slate-900">{phoneInfo.displayName || 'N/A'}</div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 bg-tg-light rounded-xl text-[13px] text-tg-dark mb-4 ring-1 ring-tg/10">
          <PhoneIcon size={16} className="mt-0.5 shrink-0 text-tg" />
          <span>Private messages sent to your Telegram account will appear in your Conversations tab.</span>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          {phoneInfo.telegramUsername && (
            <button
              onClick={() => window.open(`https://t.me/${phoneInfo.telegramUsername}`, '_blank')}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold text-slate-600 hover:text-slate-900 transition-colors"
            >
              Open in Telegram <ExternalLink />
            </button>
          )}
          <button
            onClick={() => setShowConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-red-600 bg-red-50 ring-1 ring-red-200 rounded-xl hover:bg-red-100 transition-colors ml-auto"
          >
            Disconnect
          </button>
        </div>
      </div>

      {showConfirm && (
        <DisconnectModal
          title="Disconnect Phone Number?"
          message="This will stop syncing messages from your Telegram account to this account."
          onConfirm={handleDisconnect}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </>
  );
}
