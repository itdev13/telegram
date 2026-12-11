import { useCallback, useEffect, useState } from 'react';
import { API_BASE, IS_DEV } from '../api';

export default function useSso() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [ssoPayload, setSsoPayload] = useState(null);
  // The parent CRM's origin (e.g. https://app.leadbude.de). Captured from the postMessage
  // event.origin during SSO — it's the only way to learn the CRM domain from inside the
  // iframe (window.parent.location is cross-origin and blocked). Used to deep-link into
  // sibling apps in the SAME CRM instead of the public marketplace. null until SSO resolves.
  const [crmOrigin, setCrmOrigin] = useState(null);

  const decryptPayload = useCallback(async (encryptedPayload) => {
    try {
      const res = await fetch(`${API_BASE}/auth/sso/decrypt`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'ngrok-skip-browser-warning': 'true' },
        body: JSON.stringify({ payload: encryptedPayload }),
      });
      if (!res.ok) throw new Error('SSO decryption failed');
      const data = await res.json();
      if (!data.success || !data.data.locationId) {
        throw new Error('Please open this page from an account');
      }
      setUser(data.data);
      setSsoPayload(encryptedPayload);
    } catch (err) {
      setError(err.message || 'SSO authentication failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (IS_DEV) {
      setTimeout(() => {
        setUser({
          userId: 'dev_user_001',
          companyId: 'dev_company_001',
          locationId: 'dev_location_001',
          userName: 'Dev User',
          email: 'dev@example.com',
          role: 'admin',
        });
        setSsoPayload('dev-mock-payload');
        setLoading(false);
      }, 1200);
      return;
    }

    let timeout;
    const handleMessage = (event) => {
      if (event.data?.message === 'REQUEST_USER_DATA_RESPONSE') {
        clearTimeout(timeout);
        // event.origin is the parent CRM's real domain — capture it for in-CRM deep links.
        if (event.origin && /^https?:\/\//.test(event.origin)) setCrmOrigin(event.origin);
        decryptPayload(event.data.payload);
      }
    };
    window.addEventListener('message', handleMessage);
    window.parent.postMessage({ message: 'REQUEST_USER_DATA' }, '*');

    timeout = setTimeout(() => {
      setLoading(false);
      setError('Could not connect. Please refresh the page.');
    }, 10000);

    return () => {
      window.removeEventListener('message', handleMessage);
      clearTimeout(timeout);
    };
  }, [decryptPayload]);

  return { user, loading, error, ssoPayload, crmOrigin };
}
