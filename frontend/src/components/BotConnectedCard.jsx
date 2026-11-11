import { useState } from 'react';
import { TelegramIcon, CheckCircle, AlertCircle, Loader, ExternalLink } from './Icons';
import DisconnectModal from './DisconnectModal';
import { api } from '../api';
import { useT } from '../i18n/I18nContext';

export default function BotConnectedCard({ botInfo, user, ssoPayload, onDisconnect }) {
  const t = useT();
  const [testResult, setTestResult] = useState(null);
  const [showConfirm, setShowConfirm] = useState(false);

  const handleTest = async () => {
    setTestResult('testing');
    try {
      const result = await api.call('GET', `/settings/${user.locationId}/status`, ssoPayload);
      setTestResult(result.status === 'connected' ? 'success' : 'failed');
    } catch {
      setTestResult('failed');
    }
    if (testResult !== 'success') {
      setTimeout(() => setTestResult(null), 4000);
    }
  };

  const handleDisconnect = async () => {
    setShowConfirm(false);
    try {
      await api.call('DELETE', `/settings/${user.locationId}/disconnect`, ssoPayload);
    } catch (err) {
      console.error('Disconnect failed:', err);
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
          <span className="font-bold text-slate-900 text-[15px]">{t('botCard.title')}</span>
          <span className="ml-auto inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 bg-emerald-50 ring-1 ring-emerald-200 px-2.5 py-1 rounded-full">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse-dot" />
            {t('botCard.active')}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="bg-slate-50 rounded-xl p-3.5 ring-1 ring-slate-100">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">{t('botCard.username')}</div>
            <div className="text-sm font-semibold text-slate-900">@{botInfo.username}</div>
          </div>
          <div className="bg-slate-50 rounded-xl p-3.5 ring-1 ring-slate-100">
            <div className="text-[11px] font-medium text-slate-400 uppercase tracking-wide mb-1">{t('botCard.botId')}</div>
            <div className="text-sm font-semibold text-slate-900 tabular-nums">{botInfo.id}</div>
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3.5 bg-tg-light rounded-xl text-[13px] text-tg-dark mb-4 ring-1 ring-tg/10">
          <TelegramIcon size={16} className="mt-0.5 shrink-0 text-tg" />
          <span>
            {t('botCard.infoBefore')} <strong>@{botInfo.username}</strong> {t('botCard.infoAfter')}
          </span>
        </div>

        <div className="flex flex-wrap gap-2 items-center">
          <button
            onClick={handleTest}
            disabled={testResult === 'testing'}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-slate-700 bg-white ring-1 ring-slate-200 rounded-xl shadow-sm hover:border-tg hover:text-tg-dark transition disabled:opacity-60"
          >
            {testResult === 'testing' ? <><Loader /> {t('botCard.testing')}</> :
             testResult === 'success' ? <><CheckCircle /> {t('botCard.webhookActive')}</> :
             testResult === 'failed' ? <><AlertCircle /> {t('botCard.checkFailed')}</> :
             t('botCard.testConnection')}
          </button>
          <button
            onClick={() => window.open(`https://t.me/${botInfo.username}`, '_blank')}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-[13px] font-semibold text-slate-600 hover:text-slate-900 transition-colors"
          >
            {t('botCard.openInTelegram')} <ExternalLink />
          </button>
          <button
            onClick={() => setShowConfirm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-[13px] font-semibold text-red-600 bg-red-50 ring-1 ring-red-200 rounded-xl hover:bg-red-100 transition-colors ml-auto"
          >
            {t('botCard.disconnect')}
          </button>
        </div>
      </div>

      {showConfirm && (
        <DisconnectModal
          title={t('botCard.disconnectTitle')}
          message={t('botCard.disconnectMessage')}
          onConfirm={handleDisconnect}
          onCancel={() => setShowConfirm(false)}
        />
      )}
    </>
  );
}
