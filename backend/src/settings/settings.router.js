const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const Installation = require('../schemas/installation.schema');
const PhoneAuthSession = require('../schemas/phone-auth-session.schema');

function createSettingsRouter(settingsService, gramJsService, ssoMiddleware, ghlService) {
  const router = Router();

  router.use(ssoMiddleware);

  // GET /settings/:locationId/locale — the sub-account's preferred UI language,
  // derived from the CRM location's `locale` (e.g. "ru_RU" → "ru"). Used by the
  // frontend to auto-pick the language on first load. Returns { lang: 'ru'|null };
  // null means "no supported match — fall back to browser language / English".
  router.get('/:locationId/locale', async (req, res) => {
    try {
      const lang = ghlService ? await ghlService.getLocationLocale(req.params.locationId) : null;
      res.json({ success: true, data: { lang: lang || null } });
    } catch {
      res.json({ success: true, data: { lang: null } });
    }
  });

  // Per-location rate limiter for phone auth
  const phoneAuthLimiter = rateLimit({
    windowMs: 10 * 60 * 1000, // 10 minutes
    max: 3,
    keyGenerator: (req) => req.params.locationId,
    message: { error: 'Too many code requests. Please wait before trying again.' },
  });

  // GET /settings/:locationId — returns both bot and phone connection status
  router.get('/:locationId', async (req, res) => {
    try {
      const installation = await Installation.findOne({ locationId: req.params.locationId });

      const botConfig = installation?.telegramConfig;
      const phoneConfig = installation?.phoneConfig;

      const botConnected = !!(botConfig && botConfig.isActive);
      const phoneConnected = !!(phoneConfig && phoneConfig.isActive);

      // A phone that was set up but is now inactive means Telegram revoked the
      // session (user logged out / changed password / Telegram expired it). The
      // owner must reconnect — surface it so the UI can prompt them.
      const phoneSessionExpired = !!(phoneConfig && !phoneConfig.isActive);

      // GHL authorization health. A revoked/missing agency token makes the connection
      // look "Active" while nothing actually syncs into Conversations — surface it so the
      // UI can prompt an agency-level reauthorize instead of showing a false-green status.
      // Best-effort: never let this break the settings response.
      let authHealthy = true;
      let authReason;
      try {
        const health = await settingsService.authService.checkTokenHealth(req.params.locationId);
        authHealthy = health.healthy !== false;
        if (!authHealthy) authReason = health.reason;
      } catch (healthErr) {
        console.warn(`[Settings] auth health check failed for ${req.params.locationId} (continuing): ${healthErr.message}`);
      }

      res.json({
        botConnected,
        phoneConnected,
        phoneSessionExpired,
        authHealthy,
        authReason,
        bot: botConnected
          ? {
              username: botConfig.botUsername,
              id: botConfig.botId,
              isActive: botConfig.isActive,
              connectedAt: botConfig.connectedAt,
            }
          : null,
        phone: phoneConnected
          ? {
              phoneNumber: phoneConfig.phoneNumber,
              telegramUsername: phoneConfig.telegramUsername,
              displayName: phoneConfig.displayName,
              isActive: phoneConfig.isActive,
              connectedAt: phoneConfig.connectedAt,
            }
          : null,
        // backward compat
        connectionType: installation?.connectionType || 'none',
        // all active connection types, e.g. ['bot', 'phone']
        connectionTypes: installation?.connectionTypes || [],
        connected: botConnected || phoneConnected,
      });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // POST /settings/:locationId/connect
  router.post('/:locationId/connect', async (req, res) => {
    const { botToken } = req.body;
    if (!botToken || typeof botToken !== 'string') {
      return res.status(400).json({ error: 'botToken is required and must be a string' });
    }

    try {
      console.log(`Connecting bot for location: ${req.params.locationId}`);
      const result = await settingsService.connectBot(req.params.locationId, botToken);
      res.json(result);
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // DELETE /settings/:locationId/disconnect
  router.delete('/:locationId/disconnect', async (req, res) => {
    try {
      console.log(`Disconnecting bot for location: ${req.params.locationId}`);
      const result = await settingsService.disconnectBot(req.params.locationId);
      res.json(result);
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // GET /settings/:locationId/status
  router.get('/:locationId/status', async (req, res) => {
    try {
      const result = await settingsService.checkStatus(req.params.locationId);
      res.json(result);
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // ── Phone Auth Endpoints ──────────────────────────────

  // POST /settings/:locationId/phone/send-code
  router.post('/:locationId/phone/send-code', phoneAuthLimiter, async (req, res) => {
    const { phoneNumber, confirmTransfer } = req.body;
    if (!phoneNumber || typeof phoneNumber !== 'string') {
      return res.status(400).json({ error: 'phoneNumber is required and must be a string' });
    }

    // Basic phone number validation (E.164 format)
    if (!/^\+[1-9]\d{6,14}$/.test(phoneNumber.trim())) {
      return res.status(400).json({
        error: 'Invalid phone number format. Use international format: +1234567890',
      });
    }

    try {
      const result = await gramJsService.sendCode(
        req.params.locationId,
        phoneNumber.trim(),
        { confirmTransfer: !!confirmTransfer },
      );
      res.json({ success: true, data: result });
    } catch (error) {
      const status = error.statusCode || 500;
      const body = { error: error.message };
      if (error.code) body.code = error.code;
      if (error.details) body.details = error.details;
      res.status(status).json(body);
    }
  });

  // POST /settings/:locationId/phone/verify-code
  router.post('/:locationId/phone/verify-code', async (req, res) => {
    const { phoneCode } = req.body;
    if (!phoneCode || typeof phoneCode !== 'string') {
      return res.status(400).json({ error: 'phoneCode is required and must be a string' });
    }

    try {
      const result = await gramJsService.verifyCode(req.params.locationId, phoneCode.trim());
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // POST /settings/:locationId/phone/verify-2fa
  router.post('/:locationId/phone/verify-2fa', async (req, res) => {
    const { password } = req.body;
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ error: 'password is required and must be a string' });
    }

    try {
      const result = await gramJsService.submit2FA(req.params.locationId, password);
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // ── QR login ──────────────────────────────────────────
  // POST /settings/:locationId/phone/qr/start — issue a QR login token
  router.post('/:locationId/phone/qr/start', phoneAuthLimiter, async (req, res) => {
    try {
      const result = await gramJsService.startQrLogin(req.params.locationId);
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // GET /settings/:locationId/phone/qr/status — poll for scan/acceptance
  router.get('/:locationId/phone/qr/status', async (req, res) => {
    try {
      const result = await gramJsService.getQrStatus(req.params.locationId);
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // POST /settings/:locationId/phone/qr/2fa — submit cloud password for a QR login
  router.post('/:locationId/phone/qr/2fa', async (req, res) => {
    const { password } = req.body;
    if (!password || typeof password !== 'string') {
      return res.status(400).json({ error: 'password is required and must be a string' });
    }
    try {
      const result = await gramJsService.submitQrPassword(req.params.locationId, password);
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // POST /settings/:locationId/phone/qr/cancel — abandon a pending QR login
  router.post('/:locationId/phone/qr/cancel', async (req, res) => {
    try {
      const result = await gramJsService.cancelQrLogin(req.params.locationId);
      res.json({ success: true, data: result });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  // DELETE /settings/:locationId/phone/disconnect
  router.delete('/:locationId/phone/disconnect', async (req, res) => {
    try {
      const locationId = req.params.locationId;

      // Destroy GramJS client
      await gramJsService.destroyClient(locationId);

      // Clear phone config only (preserve bot connection if exists). Fall back to
      // 'bot' if a bot is still connected, otherwise 'none'.
      const inst = await Installation.findOne({ locationId }).select('telegramConfig').lean();
      const nextType = inst?.telegramConfig ? 'bot' : 'none';
      await Installation.updateOne(
        { locationId },
        { phoneConfig: null, connectionType: nextType, $pull: { connectionTypes: 'phone' } },
      );

      // Clean up any pending auth sessions
      await PhoneAuthSession.deleteOne({ locationId });

      console.log(`Phone disconnected for location: ${locationId}`);
      res.json({ success: true });
    } catch (error) {
      res.status(error.statusCode || 500).json({ error: error.message });
    }
  });

  return router;
}

module.exports = { createSettingsRouter };
