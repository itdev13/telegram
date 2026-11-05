import { useState } from 'react';
import { AlertCircle, Loader } from './Icons';
import { api } from '../api';

export default function PhoneSetupCard({ user, ssoPayload, onConnected, onBack }) {
  const [phoneNumber, setPhoneNumber] = useState('');
  const [phoneCode, setPhoneCode] = useState('');
  const [twoFaPassword, setTwoFaPassword] = useState('');
  const [step, setStep] = useState('input'); // input | code | 2fa | connecting
  const [errorMsg, setErrorMsg] = useState('');
  const [transferConflict, setTransferConflict] = useState(null); // { fromLocationId, displayName, telegramUsername, phoneNumber }
  const [transferring, setTransferring] = useState(false);

  const sendCodeRequest = async ({ confirmTransfer = false } = {}) => {
    return api.call('POST', `/settings/${user.locationId}/phone/send-code`, ssoPayload, {
      phoneNumber: phoneNumber.trim(),
      ...(confirmTransfer ? { confirmTransfer: true } : {}),
    });
  };

  const handleSendCode = async () => {
    if (!phoneNumber.trim() || !/^\+[1-9]\d{6,14}$/.test(phoneNumber.trim())) {
      setErrorMsg('Enter a valid phone number (+1234567890)');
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
      setErrorMsg(err.message || 'Failed to send code');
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
      setErrorMsg(err.message || 'Failed to send code');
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
    if (!phoneCode.trim()) { setErrorMsg('Enter the verification code'); return; }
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
      setErrorMsg(err.message || 'Invalid code');
      setStep('code');
    }
  };

  const handleVerify2FA = async () => {
    if (!twoFaPassword.trim()) { setErrorMsg('Enter your 2FA password'); return; }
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
      setErrorMsg(err.message || 'Incorrect password');
      setStep('2fa');
    }
  };

  return (
    <div className="bg-white rounded-2xl p-6 ring-1 ring-slate-200/70 shadow-[var(--shadow-card)] animate-fade-up">
      <button
        onClick={() => { onBack(); setStep('input'); setErrorMsg(''); }}
        className="inline-flex items-center gap-1.5 text-sm bg-white text-slate-700 ring-1 ring-slate-200 rounded-xl shadow-sm font-semibold px-3 py-1.5 hover:border-tg hover:text-tg-dark transition mb-4"
      >
        &#8592; Back
      </button>
      <h2 className="text-lg font-bold tracking-[-0.01em] text-slate-900 mb-1">Connect Phone Number</h2>

      {step === 'input' && (
        <>
          <p className="text-sm text-slate-500 mb-5">
            Enter your Telegram phone number. We'll send a verification code to your Telegram app.
          </p>
          <div className="mb-4">
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">Phone Number</label>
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
            Send Code
          </button>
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
