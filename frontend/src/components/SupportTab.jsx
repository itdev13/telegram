import { useState, useRef } from 'react';
import { useT } from '../i18n/I18nContext';

const CALENDAR_URL = 'https://calendar.app.google/gaZfdYSQZfSj6uMg9';
const WHATSAPP_URL = 'https://chat.whatsapp.com/Go5WODTAXAf2ZeCfpBI6bG?s=cl&p=a&iam=2';

export default function SupportTab({ user, ssoPayload }) {
  const t = useT();
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [fileList, setFileList] = useState([]);
  const [previews, setPreviews] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [emailError, setEmailError] = useState('');
  const [previewImage, setPreviewImage] = useState(null);
  const fileInputRef = useRef(null);

  const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:3000';

  const validateEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const handleEmailChange = (e) => {
    const email = e.target.value;
    setFormData({ ...formData, email });
    if (emailError) setEmailError('');
    if (email && !validateEmail(email)) {
      setEmailError(t('support.invalidEmail'));
    }
  };

  const handleFileChange = (e) => {
    const selected = Array.from(e.target.files || []);
    const total = fileList.length + selected.length;

    if (total > 5) {
      alert(t('support.maxImages'));
      return;
    }

    const valid = selected.filter((file) => {
      if (file.size > 5 * 1024 * 1024) {
        alert(t('support.fileTooLarge', { name: file.name }));
        return false;
      }
      if (!file.type.startsWith('image/')) {
        alert(t('support.fileNotImage', { name: file.name }));
        return false;
      }
      return true;
    });

    const newPreviews = valid.map((f) => URL.createObjectURL(f));
    setFileList([...fileList, ...valid]);
    setPreviews([...previews, ...newPreviews]);
    // Reset input so same file can be re-selected
    e.target.value = '';
  };

  const removeFile = (index) => {
    URL.revokeObjectURL(previews[index]);
    setFileList(fileList.filter((_, i) => i !== index));
    setPreviews(previews.filter((_, i) => i !== index));
  };

  const handleSubmit = async () => {
    if (!formData.email || !formData.subject || !formData.message) {
      alert(t('support.fillRequired'));
      return;
    }
    if (!validateEmail(formData.email)) {
      setEmailError(t('support.invalidEmail'));
      return;
    }

    try {
      setSubmitting(true);
      setResult(null);

      const body = new FormData();
      body.append('name', formData.name);
      body.append('email', formData.email);
      body.append('subject', formData.subject);
      body.append('message', formData.message);
      body.append('locationId', user?.locationId || '');
      body.append('userId', user?.userId || '');

      fileList.forEach((file) => {
        body.append('images', file);
      });

      const res = await fetch(`${API_BASE}/support/ticket`, {
        method: 'POST',
        headers: {
          'X-SSO-Payload': ssoPayload || '',
        },
        body,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => null);
        throw new Error(err?.error || t('support.submitFailed'));
      }

      const data = await res.json();

      setResult({
        success: true,
        message: data.message || t('support.submitSuccess'),
      });

      // Reset form
      setFormData({ name: '', email: '', subject: '', message: '' });
      previews.forEach((p) => URL.revokeObjectURL(p));
      setFileList([]);
      setPreviews([]);
    } catch (error) {
      setResult({
        success: false,
        message: error.message || t('support.submitError'),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const isValid = formData.email && formData.subject && formData.message && !emailError;

  return (
    <div className="space-y-5 max-w-2xl mx-auto stagger">
      {/* Header */}
      <div className="flex items-center gap-3 animate-fade-up">
        <div className="w-11 h-11 bg-gradient-to-br from-tg to-tg-dark rounded-xl flex items-center justify-center shadow-[var(--shadow-glow-tg)]">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 5.636l-3.536 3.536m0 5.656l3.536 3.536M9.172 9.172L5.636 5.636m3.536 9.192l-3.536 3.536M21 12a9 9 0 11-18 0 9 9 0 0118 0zm-5 0a4 4 0 11-8 0 4 4 0 018 0z" />
          </svg>
        </div>
        <div>
          <h2 className="text-lg font-bold tracking-[-0.01em] text-slate-900">{t('support.title')}</h2>
          <p className="text-xs text-slate-500">{t('support.subtitle')}</p>
        </div>
      </div>

      {/* WhatsApp community */}
      <div className="bg-white ring-1 ring-slate-200/70 rounded-2xl p-6 shadow-[var(--shadow-card)] animate-fade-up">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center shrink-0 shadow-sm">
            <svg className="w-6 h-6 text-white" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.87 9.87 0 0 0 4.74 1.21h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.82 9.82 0 0 0 12.04 2zm0 1.67c2.2 0 4.27.86 5.83 2.42a8.2 8.2 0 0 1 2.41 5.82c0 4.54-3.7 8.24-8.25 8.24a8.2 8.2 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.18 8.18 0 0 1-1.26-4.38c0-4.54 3.7-8.24 8.24-8.24zm-4.6 4.52c-.15 0-.4.06-.61.28-.21.22-.8.78-.8 1.9 0 1.12.82 2.21.93 2.36.12.15 1.6 2.44 3.87 3.42.54.23.96.37 1.29.48.54.17 1.04.15 1.43.09.44-.06 1.34-.55 1.53-1.08.19-.53.19-.98.13-1.08-.06-.09-.21-.15-.44-.27-.23-.12-1.34-.66-1.55-.74-.21-.08-.36-.12-.51.12-.15.23-.58.73-.72.88-.13.15-.26.17-.49.06-.23-.12-.96-.36-1.84-1.13-.68-.6-1.14-1.35-1.27-1.58-.13-.23-.01-.35.1-.47.1-.1.23-.26.34-.4.11-.13.15-.23.23-.38.08-.15.04-.29-.02-.4-.06-.12-.5-1.25-.69-1.71-.18-.45-.36-.39-.5-.4-.13 0-.28-.01-.43-.01z"/>
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-bold tracking-[-0.01em] text-slate-900 text-sm">{t('support.whatsappTitle')}</h3>
            <p className="text-xs text-slate-500 mt-1 mb-3">{t('support.whatsappBody')}</p>
            <a
              href={WHATSAPP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-2 h-11 px-5 bg-gradient-to-r from-emerald-500 to-green-600 text-white text-sm font-semibold rounded-xl shadow-sm hover:brightness-105 transition"
            >
              {t('support.joinNow')}
            </a>
          </div>
        </div>
      </div>

      {/* Form */}
      <div className="bg-white ring-1 ring-slate-200/70 rounded-2xl p-6 shadow-[var(--shadow-card)] animate-fade-up">
        <div className="space-y-4">
          {/* Name */}
          <div>
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">
              {t('support.nameLabel')} <span className="text-slate-400 font-normal">{t('support.optional')}</span>
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder={t('support.namePlaceholder')}
              className="w-full h-11 px-3.5 rounded-xl bg-white ring-1 ring-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-tg/40 focus:border-tg transition"
            />
          </div>

          {/* Email */}
          <div>
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">
              {t('support.emailLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={handleEmailChange}
              onBlur={() => {
                if (formData.email && !validateEmail(formData.email)) {
                  setEmailError(t('support.invalidEmail'));
                }
              }}
              placeholder="your@email.com"
              className={`w-full h-11 px-3.5 rounded-xl bg-white ring-1 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 transition ${
                emailError
                  ? 'ring-red-300 focus:ring-red-400/40'
                  : 'ring-slate-200 focus:ring-tg/40 focus:border-tg'
              }`}
            />
            {emailError && (
              <div className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                {emailError}
              </div>
            )}
          </div>

          {/* Subject */}
          <div>
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">
              {t('support.subjectLabel')} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder={t('support.subjectPlaceholder')}
              className="w-full h-11 px-3.5 rounded-xl bg-white ring-1 ring-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-tg/40 focus:border-tg transition"
            />
          </div>

          {/* Message */}
          <div>
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">
              {t('support.messageLabel')} <span className="text-red-500">*</span>
            </label>
            <textarea
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder={t('support.messagePlaceholder')}
              rows={5}
              className="w-full px-3.5 py-3 min-h-[120px] rounded-xl bg-white ring-1 ring-slate-200 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-tg/40 focus:border-tg transition resize-y"
            />
          </div>

          {/* Image Upload */}
          <div>
            <label className="text-[13px] font-semibold text-slate-700 mb-1.5 block">
              {t('support.attachmentsLabel')} <span className="text-slate-400 font-normal">{t('support.attachmentsHint')}</span>
            </label>
            <div className="flex flex-wrap gap-2.5 mb-2">
              {previews.map((preview, i) => (
                <div key={i} className="relative w-20 h-20 rounded-xl ring-1 ring-slate-200 overflow-hidden group">
                  <img
                    src={preview}
                    alt={t('support.attachmentAlt', { num: i + 1 })}
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={() => setPreviewImage(preview)}
                  />
                  <button
                    onClick={() => removeFile(i)}
                    className="absolute top-0.5 right-0.5 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] font-bold opacity-0 group-hover:opacity-100 transition-opacity"
                  >
                    ✕
                  </button>
                </div>
              ))}
              {fileList.length < 5 && (
                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="w-20 h-20 rounded-xl border-2 border-dashed border-slate-300 flex flex-col items-center justify-center gap-0.5 hover:border-tg hover:bg-tg-light transition cursor-pointer"
                >
                  <span className="text-xl">📷</span>
                  <span className="text-[10px] text-slate-500">{t('support.upload')}</span>
                </button>
              )}
            </div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFileChange}
              className="hidden"
            />
            <p className="text-[11px] text-slate-400">💡 {t('support.previewHint')}</p>
          </div>

          {/* Submit */}
          <button
            onClick={handleSubmit}
            disabled={!isValid || submitting}
            className={`w-full flex items-center justify-center gap-2 px-5 h-11 rounded-xl text-sm font-semibold transition ${
              isValid && !submitting
                ? 'bg-gradient-to-r from-tg to-tg-dark text-white hover:brightness-105 cursor-pointer shadow-[var(--shadow-glow-tg)]'
                : 'bg-slate-100 text-slate-400 cursor-not-allowed'
            }`}
          >
            <svg className="w-4.5 h-4.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
            </svg>
            {submitting ? t('support.sending') : t('support.submitButton')}
          </button>
        </div>
      </div>

      {/* Result */}
      {result && (
        <div className={`rounded-xl p-4 animate-scale-in ${
          result.success
            ? 'bg-emerald-50 ring-1 ring-emerald-200'
            : 'bg-red-50 ring-1 ring-red-200'
        }`}>
          <div className={`font-semibold text-sm mb-1 ${result.success ? 'text-emerald-700' : 'text-red-700'}`}>
            {result.success ? '✅ Ticket Submitted!' : '❌ Submission Failed'}
          </div>
          <div className={`text-xs ${result.success ? 'text-emerald-600' : 'text-red-600'}`}>
            {result.message}
          </div>
        </div>
      )}

      {/* Info */}
      <div className="bg-tg-light ring-1 ring-tg/10 rounded-2xl p-6 animate-fade-up">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 bg-tg rounded-xl flex items-center justify-center shrink-0 shadow-[var(--shadow-glow-tg)]">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <div className="flex-1">
            <h3 className="font-bold tracking-[-0.01em] text-slate-900 text-sm mb-2">How We Can Help</h3>
            <ul className="space-y-1.5 text-xs text-slate-600">
              {[
                'Technical issues with TeleSync or your Telegram bot',
                'Questions about triggers, actions, or workflow setup',
                'Feature requests or suggestions',
                'Bug reports with screenshots',
              ].map((item, i) => (
                <li key={i} className="flex items-start gap-2">
                  <svg className="w-4 h-4 text-tg shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 text-xs text-tg-dark bg-white/70 ring-1 ring-tg/10 rounded-xl p-2.5">
              <strong>📧 Response Time:</strong> We typically respond within 24 hours. You will receive a reply at the email you provided.
            </div>
            <div className="mt-2 text-xs text-tg-dark bg-white/70 ring-1 ring-tg/10 rounded-xl p-2.5">
              <strong>📅 Need more help?</strong> Book a free one-on-one session with our team:{' '}
              <a href={CALENDAR_URL} target="_blank" rel="noopener noreferrer" className="font-bold text-tg underline hover:text-tg-dark">
                Schedule a Meeting
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Image Preview Modal */}
      {previewImage && (
        <div
          className="fixed inset-0 bg-slate-900/75 backdrop-blur-sm flex items-center justify-center z-50 animate-fade-in"
          onClick={() => setPreviewImage(null)}
        >
          <div className="relative max-w-4xl max-h-screen p-4">
            <button
              onClick={() => setPreviewImage(null)}
              className="absolute top-6 right-6 w-9 h-9 bg-white rounded-full flex items-center justify-center hover:bg-slate-100 shadow-lg z-10 transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img
              src={previewImage}
              alt="Preview"
              className="max-w-full max-h-[85vh] rounded-xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </div>
  );
}
