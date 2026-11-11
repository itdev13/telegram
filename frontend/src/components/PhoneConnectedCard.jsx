import { useState } from 'react';
import { PhoneIcon, TelegramIcon, ExternalLink } from './Icons';
import DisconnectModal from './DisconnectModal';
import { api } from '../api';
import { useT } from '../i18n/I18nContext';

export default function PhoneConnectedCard({ phoneInfo, user, ssoPayload, onDisconnect }) {
  const t = useT();
  const [showConfirm, setShowConfirm] = useState(false);

  const maskedPhone = phoneInfo.phoneNumber
    ? phoneInfo.phoneNumber.slice(0, 4) + ' ***-***-' + phoneInfo.phoneNumber.slice(-4)
    : t('phoneCard.connected');

  const name = phoneInfo.displayName || t('phoneCard.defaultName');
  // Up-to-two-letter initials from the account name for the avatar.
  const initials = (phoneInfo.displayName || 'TG')
    .trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || 'TG';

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
      <div className="bg-white rounded-2xl ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] hover:shadow-[var(--shadow-card-hover)] transition-shadow overflow-hidden animate-fade-up">
        {/* Hero header — the connected account at a glance */}
        <div className="relative px-6 pt-6 pb-5 bg-gradient-to-br from-tg-light via-white to-white">
          <div className="flex items-center gap-4">
            <div className="relative shrink-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-tg to-tg-dark flex items-center justify-center text-white font-bold text-lg tracking-tight shadow-[var(--shadow-glow-tg)]">
                {initials}
              </div>
              {/* Telegram glyph badge */}
              <span className="absolute -bottom-1.5 -right-1.5 w-6 h-6 rounded-full bg-white ring-1 ring-slate-200 flex items-center justify-center shadow-sm">
                <TelegramIcon size={14} className="text-tg" />
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-slate-900 text-[17px] tracking-[-0.01em] truncate">{name}</h3>
              </div>
              <p className="text-[13px] text-slate-500 tabular-nums mt-0.5">{maskedPhone}</p>
            </div>
            <span className="shrink-0 inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
              {t('phoneCard.active')}
            </span>
          </div>
        </div>

        <div className="px-6 pb-6">
          {/* Detail rows — a clean two-column set divided by hairlines, no heavy boxes */}
          <dl className="rounded-xl ring-1 ring-slate-100 divide-y divide-slate-100 overflow-hidden mb-4">
            <div className="grid grid-cols-2 divide-x divide-slate-100">
              <Row label={t('phoneCard.phoneLabel')} value={maskedPhone} mono />
              <Row label={t('phoneCard.usernameLabel')} value={phoneInfo.telegramUsername ? `@${phoneInfo.telegramUsername}` : t('phoneCard.notAvailable')} muted={!phoneInfo.telegramUsername} />
            </div>
            <Row label={t('phoneCard.nameLabel')} value={phoneInfo.displayName || t('phoneCard.notAvailable')} muted={!phoneInfo.displayName} />
          </dl>

          <div className="flex items-start gap-2.5 p-3.5 bg-tg-light rounded-xl text-[13px] text-tg-dark mb-5 ring-1 ring-tg/10">
            <PhoneIcon size={16} className="mt-0.5 shrink-0 text-tg" />
            <span>{t('phoneCard.infoBefore')} <span className="font-semibold">{t('phoneCard.infoConversations')}</span> {t('phoneCard.infoAfter')}</span>
          </div>

          <div className="flex flex-wrap gap-2 items-center">
            {phoneInfo.telegramUsername && (
              <button
                onClick={() => window.open(`https://t.me/${phoneInfo.telegramUsername}`, '_blank')}
                className="inline-flex items-center gap-1.5 px-4 h-10 text-[13px] font-semibold text-tg-dark bg-tg-light ring-1 ring-tg/15 rounded-xl hover:brightness-[0.98] transition"
              >
                {t('phoneCard.openInTelegram')} <ExternalLink />
              </button>
            )}
            <button
              onClick={() => setShowConfirm(true)}
              className="inline-flex items-center gap-1.5 px-4 h-10 text-[13px] font-semibold text-red-600 bg-red-50 ring-1 ring-red-200 rounded-xl hover:bg-red-100 transition ml-auto"
            >
              {t('phoneCard.disconnect')}
            </button>
          </div>
        </div>
      </div>

      {showConfirm && (
        <DisconnectModal
          title={t('phoneCard.disconnectTitle')}
          message={t('phoneCard.disconnectMessage')}
          onConfirm={handleDisconnect}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </>
  );
}

/** One label/value detail cell. */
function Row({ label, value, mono = false, muted = false }) {
  return (
    <div className="px-4 py-3 bg-white">
      <dt className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-1">{label}</dt>
      <dd className={`text-sm font-semibold ${muted ? 'text-slate-400' : 'text-slate-900'} ${mono ? 'tabular-nums' : ''}`}>{value}</dd>
    </div>
  );
}
