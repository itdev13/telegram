import { useState, useEffect, useRef, useCallback } from 'react';
import QRCode from 'qrcode';
import { AlertCircle, Loader } from './Icons';
import { api } from '../api';
import { useT } from '../i18n/I18nContext';

export default function PhoneSetupCard({ user, ssoPayload, onConnected, onBack }) {
  const t = useT();
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [twoFaPassword, setTwoFaPassword] = useState('');
  const [step, setStep] = useState('input'); // input | code | 2fa | qr | connecting
  const [errorMsg, setErrorMsg] = useState('');
  const [transferConflict, setTransferConflict] = useState(null); // { fromLocationId, displayName, telegramUsername, phoneNumber }
  const [transferring, setTransferring] = useState(false);

  // QR login state
  const [qrDataUrl, setQrDataUrl] = useState('');     // rendered QR image (data: URI)
  const [qrLoading, setQrLoading] = useState(false);
  const [qr2fa, setQr2fa] = useState(false);          // account needs cloud password
  const qrPollRef = useRef(null);                     // polling interval id
  const qrActiveRef = useRef(false);                  // guards against stale async after unmount/leave

  const sendCodeRequest = async ({ confirmTransfer = false } = {}) => {
    return api.call('POST', `/settings/${user.locationId}/phone/send-code`, ssoPayload, {
      phoneNumber: phoneNumber.trim(),
      ...(confirmTransfer ? { confirmTransfer: true } : {}),
    });
  };

  const handleSendCode = async () => {
    if (!phoneNumber.trim() || !/^\+[1-9]\d{6,14}$/.test(phoneNumber.trim())) {
      setErrorMsg(t('phoneSetup.errInvalidPhone'));
      return;
    }
    setErrorMsg('');
    setStep('connecting');
    try {
      await sendCodeRequest();
      setStep('code');
    } catch (err) {
      // Conflict — same Telegram phone is connected to a different account
      if (err.code === 'PHONE_ALREADY_CONNECTED' && err.details?.requiresTransfer) {
        setTransferConflict(err.details);
        setStep('input');
        return;
      }
      setErrorMsg(err.message || t('phoneSetup.errSendFailed'));
      setStep('input');
    }
  };

  const handleConfirmTransfer = async () => {
    setTransferring(true);
    setErrorMsg('');
    try {
      await sendCodeRequest({ confirmTransfer: true });
      setTransferConflict(null);
      setStep('code');
    } catch (err) {
      setErrorMsg(err.message || t('phoneSetup.errSendFailed'));
      setTransferConflict(null);
      setStep('input');
    } finally {
      setTransferring(false);
    }
  };

  const handleCancelTransfer = () => {
    setTransferConflict(null);
    setStep('input');
  };

  const handleVerifyCode = async () => {
    if (!phoneCode.trim()) { setErrorMsg(t('phoneSetup.errEnterCode')); return; }
    setErrorMsg('');
    setStep('connecting');
    try {
      const result = await api.call('POST', `/settings/${user.locationId}/phone/verify-code`, ssoPayload, {
        phoneCode: phoneCode.trim(),
      });
      if (result.data?.require2FA) {
        setStep('2fa');
      } else if (result.data?.connected) {
        onConnected(result.data.user);
      }
    } catch (err) {
      setErrorMsg(err.message || t('phoneSetup.errInvalidCode'));
      setStep('code');
    }
  };

  const handleVerify2FA = async () => {
    if (!twoFaPassword.trim()) { setErrorMsg(t('phoneSetup.errEnter2fa')); return; }
    setErrorMsg('');
    setStep('connecting');
    try {
      const result = await api.call('POST', `/settings/${user.locationId}/phone/verify-2fa`, ssoPayload, {
        password: twoFaPassword,
      });
      if (result.data?.connected) {
        onConnected(result.data.user);
      }
    } catch (err) {
      setErrorMsg(err.message || t('phoneSetup.errIncorrectPassword'));
      setStep('2fa');
    }
  };

  // ── QR login ──────────────────────────────────────────
  const renderQr = useCallback(async (url) => {
    try {
      const dataUrl = await QRCode.toDataURL(url, {
        width: 240,
        margin: 1,
        color: { dark: '#0f172a', light: '#ffffff' },
      });
      if (qrActiveRef.current) setQrDataUrl(dataUrl);
    } catch {
      /* ignore render errors; status poll will recover/expire */
    }
  }, []);

  const stopQrPolling = useCallback(() => {
    if (qrPollRef.current) {
      clearInterval(qrPollRef.current);
      qrPollRef.current = null;
    }
  }, []);

  const pollQrStatus = useCallback(async () => {
    try {
      const res = await api.call('GET', `/settings/${user.locationId}/phone/qr/status`, ssoPayload);
      const data = res.data || {};
      if (!qrActiveRef.current) return;

      if (data.status === 'waiting') {
        if (data.url) renderQr(data.url); // token may have refreshed
        return;
      }
      if (data.status === 'password') {
        setQr2fa(true);
        return;
      }
      if (data.status === 'success' && data.connected) {
        stopQrPolling();
        qrActiveRef.current = false;
        onConnected(data.user);
        return;
      }
      if (data.status === 'expired') {
        stopQrPolling();
        setErrorMsg(t('phoneSetup.qrExpired'));
        startQrLogin(); // eslint-disable-line no-use-before-define
        return;
      }
    } catch (err) {
      if (!qrActiveRef.current) return;
      setErrorMsg(err.message || t('phoneSetup.qrLoginFailed'));
    }
  }, [user.locationId, ssoPayload, renderQr, stopQrPolling, onConnected]);

  const startQrLogin = useCallback(async () => {
    setErrorMsg('');
    setQr2fa(false);
    setQrDataUrl('');
    setQrLoading(true);
    setStep('qr');
    qrActiveRef.current = true;
    stopQrPolling();
    try {
      const res = await api.call('POST', `/settings/${user.locationId}/phone/qr/start`, ssoPayload);
      const data = res.data || {};
      if (data.url) await renderQr(data.url);
      setQrLoading(false);
      // Poll for scan/acceptance every 2.5s.
      qrPollRef.current = setInterval(pollQrStatus, 2500);
    } catch (err) {
      setQrLoading(false);
      setErrorMsg(err.message || t('phoneSetup.qrStartFailed'));
      setStep('input');
      qrActiveRef.current = false;
    }
  }, [user.locationId, ssoPayload, renderQr, pollQrStatus, stopQrPolling]);

  const handleQrPassword = async () => {
    if (!twoFaPassword.trim()) { setErrorMsg(t('phoneSetup.errEnter2fa')); return; }
    setErrorMsg('');
    setStep('connecting');
    stopQrPolling();
    try {
      const result = await api.call('POST', `/settings/${user.locationId}/phone/qr/2fa`, ssoPayload, {
        password: twoFaPassword,
      });
      if (result.data?.connected) {
        qrActiveRef.current = false;
        onConnected(result.data.user);
      }
    } catch (err) {
      setErrorMsg(err.message || t('phoneSetup.errIncorrectPassword'));
      setStep('qr');
      // resume polling in case they retry
      qrPollRef.current = setInterval(pollQrStatus, 2500);
    }
  };

  const cancelQr = useCallback(() => {
    qrActiveRef.current = false;
    stopQrPolling();
    setQrDataUrl('');
    setQr2fa(false);
    setStep('input');
    // Best-effort server cleanup; ignore result.
    api.call('POST', `/settings/${user.locationId}/phone/qr/cancel`, ssoPayload).catch(() => {});
  }, [user.locationId, ssoPayload, stopQrPolling]);

  // Clean up polling if the card unmounts mid-flow.
  useEffect(() => () => {
    qrActiveRef.current = false;
    if (qrPollRef.current) clearInterval(qrPollRef.current);
  }, []);

  return (
    <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] animate-fade-up">
      <button
        onClick={() => {
          // Tear down any in-flight QR session before leaving.
          if (step === 'qr') { qrActiveRef.current = false; stopQrPolling(); api.call('POST', `/settings/${user.locationId}/phone/qr/cancel`, ssoPayload).catch(() => {}); }
          onBack(); setStep('input'); setErrorMsg('');
        }}
        className="inline-flex items-center gap-1.5 text-sm bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl shadow-sm font-semibold px-3 py-1.5 hover:border-tg hover:text-tg-dark transition mb-4"
      >
        &#8592; {t('phoneSetup.back')}
      </button>
      <h2 className="text-lg font-bold tracking-[-0.01em] text-slate-900 mb-1">{t('phoneSetup.title')}</h2>

      {step === 'input' && (
        <>
          <p className="text-sm text-slate-500 mb-5">
            {t('phoneSetup.inputDesc')}
          </p>
          <div className="mb-4">
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">{t('phoneSetup.phoneLabel')}</label>
            <input
              type="tel"
              placeholder="+1234567890"
              value={phoneNumber}
              onChange={(e) => { setPhoneNumber(e.target.value); setErrorMsg(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleSendCode(); }}
              className={`w-full h-11 px-3.5 rounded-xl bg-white ring-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${errorMsg ? 'ring-red-300 focus:ring-red-400/40' : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'}`}
            />
            {errorMsg && <div className="flex items-center gap-1.5 mt-2 text-sm text-red-600"><AlertCircle /><span>{errorMsg}</span></div>}
          </div>
          <button onClick={handleSendCode} className="w-full h-11 px-5 bg-gradient-to-r from-tg to-tg-dark text-white rounded-xl text-sm font-semibold shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition">
            {t('phoneSetup.sendCode')}
          </button>

          {/* Divider */}
          <div className="flex items-center gap-3 my-4">
            <div className="flex-1 h-px bg-slate-200" />
            <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">{t('phoneSetup.or')}</span>
            <div className="flex-1 h-px bg-slate-200" />
          </div>

          {/* QR login — no code needed, works when SMS/app codes don't arrive */}
          <button
            onClick={startQrLogin}
            className="w-full h-11 px-5 bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-tg hover:text-tg-dark transition inline-flex items-center justify-center gap-2"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth={2} viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 3h3m3 0h-3m0 0v3m0-6v3" />
            </svg>
            {t('phoneSetup.qrLoginBtn')}
          </button>
          <p className="text-[12px] text-slate-400 mt-2 text-center">
            {t('phoneSetup.qrLoginHint')}
          </p>
        </>
      )}

      {step === 'qr' && (
        <>
          {qr2fa ? (
            <>
              <p className="text-sm text-slate-500 mb-5">
                {t('phoneSetup.qr2faDesc')}
              </p>
              <div className="mb-4">
                <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">{t('phoneSetup.twoFaLabel')}</label>
                <input
                  type="password"
                  placeholder={t('phoneSetup.cloudPasswordPlaceholder')}
                  value={twoFaPassword}
                  onChange={(e) => { setTwoFaPassword(e.target.value); setErrorMsg(''); }}
                  onKeyDown={(e) => { if (e.key === 'Enter') handleQrPassword(); }}
                  autoFocus
                  className={`w-full h-11 px-3.5 rounded-xl bg-white ring-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${errorMsg ? 'ring-red-300 focus:ring-red-400/40' : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'}`}
                />
                {errorMsg && <div className="flex items-center gap-1.5 mt-2 text-sm text-red-600"><AlertCircle /><span>{errorMsg}</span></div>}
              </div>
              <button onClick={handleQrPassword} className="w-full h-11 px-5 bg-gradient-to-r from-tg to-tg-dark text-white rounded-xl text-sm font-semibold shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition">
                {t('phoneSetup.submitPassword')}
              </button>
            </>
          ) : (
            <>
              <p className="text-sm text-slate-500 mb-5">
                {t('phoneSetup.qrScanDesc')}
              </p>
              <div className="flex flex-col items-center">
                <div className="w-[248px] h-[248px] rounded-2xl ring-1 ring-slate-200 bg-white flex items-center justify-center overflow-hidden shadow-sm">
                  {qrLoading || !qrDataUrl ? (
                    <div className="flex flex-col items-center gap-2 text-slate-400">
                      <Loader />
                      <span className="text-xs">{t('phoneSetup.generatingQr')}</span>
                    </div>
                  ) : (
                    <img src={qrDataUrl} alt={t('phoneSetup.qrAlt')} className="w-[240px] h-[240px]" />
                  )}
                </div>
                {errorMsg && <div className="flex items-center gap-1.5 mt-3 text-sm text-red-600"><AlertCircle /><span>{errorMsg}</span></div>}
              </div>

              <ol className="mt-5 space-y-2.5">
                {[
                  'Open Telegram on your phone',
                  'Go to Settings → Devices → Link Desktop Device',
                  'Point your phone at this screen to confirm',
                ].map((t, i) => (
                  <li key={i} className="flex items-start gap-2.5 text-[13px] text-slate-600">
                    <span className="shrink-0 w-5 h-5 rounded-full bg-tg-light text-tg-dark text-[11px] font-bold flex items-center justify-center mt-0.5">{i + 1}</span>
                    {t}
                  </li>
                ))}
              </ol>

              <div className="flex items-center justify-center gap-1.5 mt-5 text-xs text-slate-400">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse-dot" />
                Waiting for you to scan…
              </div>

              <button
                onClick={cancelQr}
                className="w-full h-11 mt-4 px-5 bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl text-sm font-semibold shadow-sm hover:border-tg hover:text-tg-dark transition"
              >
                Use phone number instead
              </button>
            </>
          )}
        </>
      )}

      {step === 'code' && (
        <>
          <p className="text-sm text-slate-500 mb-5">
            Enter the code sent to your Telegram app for <strong className="text-slate-700">{phoneNumber}</strong>.
          </p>
          <div className="mb-4">
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">Verification Code</label>
            <input
              type="text"
              placeholder="12345"
              value={phoneCode}
              onChange={(e) => { setPhoneCode(e.target.value); setErrorMsg(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleVerifyCode(); }}
              autoFocus
              className={`w-full h-11 px-3.5 rounded-xl bg-white ring-1 text-sm text-slate-900 tracking-[0.3em] font-semibold placeholder:tracking-normal placeholder:font-normal placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${errorMsg ? 'ring-red-300 focus:ring-red-400/40' : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'}`}
            />
            {errorMsg && <div className="flex items-center gap-1.5 mt-2 text-sm text-red-600"><AlertCircle /><span>{errorMsg}</span></div>}
          </div>
          <button onClick={handleVerifyCode} className="w-full h-11 px-5 bg-gradient-to-r from-tg to-tg-dark text-white rounded-xl text-sm font-semibold shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition">
            Verify Code
          </button>
        </>
      )}

      {step === '2fa' && (
        <>
          <p className="text-sm text-slate-500 mb-5">
            Your account has two-factor authentication. Enter your cloud password.
          </p>
          <div className="mb-4">
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">2FA Password</label>
            <input
              type="password"
              placeholder="Your cloud password"
              value={twoFaPassword}
              onChange={(e) => { setTwoFaPassword(e.target.value); setErrorMsg(''); }}
              onKeyDown={(e) => { if (e.key === 'Enter') handleVerify2FA(); }}
              autoFocus
              className={`w-full h-11 px-3.5 rounded-xl bg-white ring-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${errorMsg ? 'ring-red-300 focus:ring-red-400/40' : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'}`}
            />
            {errorMsg && <div className="flex items-center gap-1.5 mt-2 text-sm text-red-600"><AlertCircle /><span>{errorMsg}</span></div>}
          </div>
          <button onClick={handleVerify2FA} className="w-full h-11 px-5 bg-gradient-to-r from-tg to-tg-dark text-white rounded-xl text-sm font-semibold shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition">
            Submit Password
          </button>
        </>
      )}

      {step === 'connecting' && (
        <div className="flex flex-col items-center justify-center py-12 gap-4 animate-fade-in">
          <Loader />
          <p className="text-sm font-semibold text-slate-700">Connecting...</p>
        </div>
      )}

      {transferConflict && (
        <div className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card-hover)] animate-scale-in">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-10 h-10 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center flex-shrink-0">
                <AlertCircle />
              </div>
              <div>
                <h3 className="text-base font-bold tracking-[-0.01em] text-slate-900">Number already in use</h3>
                <p className="text-sm text-slate-600 mt-1">
                  <strong>{transferConflict.phoneNumber}</strong>
                  {transferConflict.displayName && (
                    <> ({transferConflict.displayName}{transferConflict.telegramUsername ? ` · @${transferConflict.telegramUsername}` : ''})</>
                  )}
                  {' '}is currently connected to another account.
                </p>
              </div>
            </div>
            <div className="bg-amber-50 ring-1 ring-amber-200 rounded-xl p-3 text-sm text-amber-900 mb-5">
              If you continue, the connection on the other account will be removed and this number will be moved here. The other account will fall back to bot-only.
            </div>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancelTransfer}
                disabled={transferring}
                className="px-4 h-10 bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl shadow-sm text-sm font-semibold hover:border-tg hover:text-tg-dark transition disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmTransfer}
                disabled={transferring}
                className="px-4 h-10 rounded-xl text-sm font-semibold text-white bg-gradient-to-r from-tg to-tg-dark shadow-[var(--shadow-glow-tg)] hover:brightness-105 transition disabled:opacity-50"
              >
                {transferring ? 'Moving...' : 'Move it here'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
