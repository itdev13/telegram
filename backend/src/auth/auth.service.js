const axios = require('axios');
const Installation = require('../schemas/installation.schema');
const CompanyToken = require('../schemas/company-token.schema');
const CompanyLocation = require('../schemas/company-location.schema');
const Referral = require('../schemas/referral.schema');
const AppConfig = require('../schemas/app-config.schema');
const { formatError } = require('../utils/format-error');

// AppConfig key holding a config-driven { locationId: companyId } override map. When a
// location can't resolve a company the normal way (CompanyLocation missing / wrong), or
// its mapped company token is dead, we mint its location token from the company named
// here instead. Add a row in the DB to repair a location without a redeploy:
//   AppConfig: { key: 'locationCompanyOverride', map: { '<locationId>': '<companyId>' } }
const LOCATION_COMPANY_OVERRIDE_KEY = 'locationCompanyOverride';

class AuthService {
  constructor(cryptoService) {
    this.crypto = cryptoService;
    this.ghlApiBase = process.env.GHL_API_BASE;
    if (!this.ghlApiBase) throw new Error('GHL_API_BASE is required');
  }

  // ── OAuth: Exchange authorization code for tokens ──────────

  async handleOAuthCallback(code, state) {
    console.log(`OAuth token exchange starting for code: ${code.substring(0, 8)}...`);
    console.log(`Using redirect_uri: ${process.env.GHL_REDIRECT_URI}`);
    console.log(`Using client_id: ${process.env.GHL_CLIENT_ID.substring(0, 8)}...`);

    let tokenResponse;
    try {
      tokenResponse = await axios.post(
        `${this.ghlApiBase}/oauth/token`,
        new URLSearchParams({
          client_id: process.env.GHL_CLIENT_ID,
          client_secret: process.env.GHL_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: process.env.GHL_REDIRECT_URI,
        }),
      );
      console.log(
        `Token exchange successful, got locationId=${tokenResponse.data.locationId}, companyId=${tokenResponse.data.companyId}`,
      );
    } catch (error) {
      console.error(
        `Token exchange failed: status=${error?.response?.status}, data=${JSON.stringify(error?.response?.data)}`,
      );
      throw error;
    }

    const { access_token, refresh_token, expires_in, locationId, companyId } = tokenResponse.data;

    // Decode referral state if present
    let referralData = {};
    if (state) {
      try {
        referralData = JSON.parse(Buffer.from(state, 'base64').toString('utf8'));
      } catch {
        console.warn('Failed to decode OAuth state parameter');
      }
    }

    const expiresAt = new Date(Date.now() + expires_in * 1000);

    if (locationId) {
      // ── Location-level install ──
      await Installation.findOneAndUpdate(
        { locationId },
        {
          companyId: companyId || '',
          locationId,
          accessToken: this.crypto.encrypt(access_token),
          refreshToken: this.crypto.encrypt(refresh_token),
          tokenExpiresAt: expiresAt,
          status: 'active',
          installedAt: new Date(),
          ...(referralData.ref ? { referralCode: referralData.ref } : {}),
          $setOnInsert: {
            conversationProviderId: process.env.GHL_CONVERSATION_PROVIDER_ID || '',
          },
        },
        { upsert: true, new: true },
      );

      console.log(`OAuth tokens stored for location: ${locationId}`);

      // Track referral if present
      if (referralData.ref) {
        await this._upsertReferral(referralData.ref, companyId, locationId, referralData.campaign);
      }
    } else if (companyId) {
      // ── Company-level install ──
      await CompanyToken.findOneAndUpdate(
        { companyId },
        {
          companyId,
          accessToken: this.crypto.encrypt(access_token),
          refreshToken: this.crypto.encrypt(refresh_token),
          tokenExpiresAt: expiresAt,
          isActive: true,
        },
        { upsert: true, new: true },
      );

      console.log(`Company-level OAuth tokens stored for company: ${companyId}`);

      // Fetch and store all sub-account location IDs
      try {
        const locations = await this._getCompanyLocations(access_token, companyId);
        const locationIds = locations.map((loc) => loc.id);

        await CompanyLocation.findOneAndUpdate(
          { companyId },
          { companyId, locationIds },
          { upsert: true, new: true },
        );

        console.log(`Stored ${locationIds.length} locations for company: ${companyId}`);
      } catch (error) {
        console.error(`Failed to fetch company locations for ${companyId} | ${formatError(error)}`);
      }

      // Track referral if present
      if (referralData.ref) {
        await this._upsertReferral(referralData.ref, companyId, undefined, referralData.campaign);
      }
    } else {
      throw new Error('OAuth response missing both locationId and companyId');
    }
  }

  /**
   * Did a valid installation get created in the last few minutes? Used by the OAuth
   * callback to decide whether a reused authorization code ("invalid_grant") means the
   * install genuinely completed on the first hit (show success) or never completed at
   * all (show error). We can't key on locationId here — a reused code never returns one —
   * so we check for a fresh installation with real tokens within the window.
   */
  async wasRecentlyInstalled(windowMs = 5 * 60 * 1000) {
    const since = new Date(Date.now() - windowMs);
    const inst = await Installation.findOne({
      status: 'active',
      accessToken: { $exists: true, $nin: [null, ''] },
      refreshToken: { $exists: true, $nin: [null, ''] },
      installedAt: { $gte: since },
    })
      .sort({ installedAt: -1 })
      .select('_id')
      .lean();
    return !!inst;
  }

  // ── Fetch company locations ──────────────────────────────

  async _getCompanyLocations(accessToken, companyId) {
    const apiVersion = process.env.GHL_API_VERSION;
    const res = await axios.get(`${this.ghlApiBase}/locations/search`, {
      params: { companyId },
      headers: {
        Authorization: `Bearer ${accessToken}`,
        Version: apiVersion,
      },
    });

    return res.data.locations || [];
  }

  // ── Generate location-level token from company token ──

  async generateLocationToken(companyId, locationId) {
    const companyToken = await CompanyToken.findOne({
      companyId,
      isActive: true,
    });

    if (!companyToken) {
      const err = new Error(`No active company token for company: ${companyId}`);
      err.statusCode = 401;
      throw err;
    }

    // Refresh company token if expiring within 5 minutes
    let accessToken = this.crypto.decrypt(companyToken.accessToken);
    const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
    if (companyToken.tokenExpiresAt < fiveMinutesFromNow) {
      accessToken = await this._refreshCompanyToken(companyId);
    }

    try {
      const res = await axios.post(
        `${this.ghlApiBase}/oauth/locationToken`,
        { companyId, locationId },
        {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            Version: process.env.GHL_API_VERSION,
            'Content-Type': 'application/json',
          },
        },
      );

      console.log(`Location token generated for ${locationId} from company ${companyId}`);

      return {
        accessToken: res.data.access_token,
        refreshToken: res.data.refresh_token,
        expiresIn: res.data.expires_in,
      };
    } catch (error) {
      console.error(
        `Failed to generate location token for ${locationId} from company ${companyId}` +
          ` | Status: ${error?.response?.status}` +
          ` | Response: ${JSON.stringify(error?.response?.data)}`,
      );
      throw error;
    }
  }

  // ── Refresh company-level token ──

  async _refreshCompanyToken(companyId) {
    const companyToken = await CompanyToken.findOne({ companyId });
    if (!companyToken) {
      const err = new Error(`No company token for: ${companyId}`);
      err.statusCode = 401;
      throw err;
    }

    const refreshToken = this.crypto.decrypt(companyToken.refreshToken);

    let tokenResponse;
    try {
      tokenResponse = await axios.post(
        `${this.ghlApiBase}/oauth/token`,
        new URLSearchParams({
          client_id: process.env.GHL_CLIENT_ID,
          client_secret: process.env.GHL_CLIENT_SECRET,
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
      );
    } catch (error) {
      // invalid_grant = the agency's refresh token was revoked (uninstall/reauth).
      // Deactivate the company token so we stop retrying it on every message.
      if (error?.response?.data?.error === 'invalid_grant') {
        await CompanyToken.updateOne({ companyId }, { isActive: false });
        console.error(`[Auth] Company ${companyId} refresh token revoked (invalid_grant) — deactivated CompanyToken`);
      }
      throw error;
    }

    const { access_token, refresh_token: newRefreshToken, expires_in } = tokenResponse.data;

    const expiresAt = new Date(Date.now() + expires_in * 1000);

    await CompanyToken.updateOne(
      { companyId },
      {
        accessToken: this.crypto.encrypt(access_token),
        refreshToken: this.crypto.encrypt(newRefreshToken),
        tokenExpiresAt: expiresAt,
      },
    );

    console.log(`Company token refreshed for company: ${companyId}`);
    return access_token;
  }

  // ── OAuth: Refresh expired access token (location-level) ────

  async refreshAccessToken(locationId) {
    const installation = await Installation.findOne({ locationId });

    if (!installation) {
      const err = new Error(`No installation found for location: ${locationId}`);
      err.statusCode = 401;
      throw err;
    }

    const refreshToken = this.crypto.decrypt(installation.refreshToken);

    try {
      const tokenResponse = await axios.post(
        `${this.ghlApiBase}/oauth/token`,
        new URLSearchParams({
          client_id: process.env.GHL_CLIENT_ID,
          client_secret: process.env.GHL_CLIENT_SECRET,
          grant_type: 'refresh_token',
          refresh_token: refreshToken,
        }),
      );

      const { access_token, refresh_token: newRefreshToken, expires_in } = tokenResponse.data;

      const expiresAt = new Date(Date.now() + expires_in * 1000);

      await Installation.updateOne(
        { locationId },
        {
          accessToken: this.crypto.encrypt(access_token),
          refreshToken: this.crypto.encrypt(newRefreshToken),
          tokenExpiresAt: expiresAt,
        },
      );

      console.log(`Access token refreshed for location: ${locationId}`);
      return access_token;
    } catch (error) {
      // Race condition handling: if another process already refreshed
      if (error?.response?.data?.error === 'invalid_grant') {
        console.warn(
          `invalid_grant for ${locationId}, checking if token was refreshed by another process`,
        );

        const freshInstallation = await Installation.findOne({ locationId });
        if (freshInstallation && freshInstallation.accessToken !== installation.accessToken) {
          console.log(`Token was refreshed by another process for ${locationId}`);
          return this.crypto.decrypt(freshInstallation.accessToken);
        }
      }

      throw error;
    }
  }

  // ── Get valid access token (auto-refresh, company fallback) ──

  async getAccessToken(locationId) {
    // Step 1: Check for active installation
    const installation = await Installation.findOne({
      locationId,
      $or: [{ status: 'active' }, { status: { $exists: false } }],
    });

    if (installation && installation.accessToken) {
      const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
      if (installation.tokenExpiresAt && installation.tokenExpiresAt < fiveMinutesFromNow) {
        console.log(`Token expired for ${locationId}, refreshing...`);
        return this.refreshAccessToken(locationId);
      }
      return this.crypto.decrypt(installation.accessToken);
    }

    // Step 2: No tokens — try company token fallback to generate location token.
    // Resolve the company to mint from: a config-driven override wins (so a mis-mapped
    // or broken location can be repaired from the DB), otherwise the CompanyLocation map.
    const companyId = await this.resolveCompanyId(locationId);

    if (companyId) {
      console.log(
        `No valid token for ${locationId}, generating from company ${companyId}`,
      );

      const locationToken = await this.generateLocationToken(
        companyId,
        locationId,
      );

      const expiresAt = new Date(Date.now() + locationToken.expiresIn * 1000);

      // Update or create installation record with generated token
      await Installation.findOneAndUpdate(
        { locationId },
        {
          companyId,
          locationId,
          accessToken: this.crypto.encrypt(locationToken.accessToken),
          refreshToken: this.crypto.encrypt(locationToken.refreshToken),
          tokenExpiresAt: expiresAt,
          status: 'active',
          installedAt: new Date(),
          $setOnInsert: {
            conversationProviderId: process.env.GHL_CONVERSATION_PROVIDER_ID || '',
          },
        },
        { upsert: true, new: true },
      );

      return locationToken.accessToken;
    }

    const err = new Error(`No installation for location: ${locationId}`);
    err.statusCode = 401;
    throw err;
  }

  // ── Resolve which company a location mints its token from ──
  //
  // Preference order:
  //   1. A config-driven override (AppConfig 'locationCompanyOverride' map). Lets support
  //      repair a mis-mapped or broken location from the DB without a redeploy.
  //   2. The CompanyLocation map built during the agency OAuth flow.
  // Returns the companyId string, or null when neither knows this location.
  async resolveCompanyId(locationId) {
    try {
      const overrides = await AppConfig.getMap(LOCATION_COMPANY_OVERRIDE_KEY);
      if (overrides && overrides[locationId]) {
        console.log(`[Auth] Using override company ${overrides[locationId]} for location ${locationId}`);
        return overrides[locationId];
      }
    } catch (err) {
      console.warn(`[Auth] locationCompanyOverride lookup failed for ${locationId} (continuing): ${err.message}`);
    }

    const companyLocation = await CompanyLocation.findOne({ locationIds: locationId });
    return companyLocation?.companyId || null;
  }

  // ── Token health check (non-throwing) ──
  //
  // Reports whether this location can currently obtain a valid GHL access token, WITHOUT
  // throwing — so the UI can warn the merchant ("reauthorize in the Marketplace") instead
  // of silently failing every inbound message. Returns:
  //   { healthy: true }
  //   { healthy: false, reason: 'no_installation' | 'company_token_revoked' | 'token_error',
  //     companyId?, detail? }
  async checkTokenHealth(locationId) {
    // A live location-level token is the happy path.
    const installation = await Installation.findOne({
      locationId,
      $or: [{ status: 'active' }, { status: { $exists: false } }],
    }).lean();

    if (installation && installation.accessToken) {
      const fiveMinutesFromNow = new Date(Date.now() + 5 * 60 * 1000);
      // Not yet near expiry → healthy without any network call.
      if (!installation.tokenExpiresAt || installation.tokenExpiresAt >= fiveMinutesFromNow) {
        return { healthy: true };
      }
      // Near/after expiry — can we refresh? A refresh needs a valid refresh token OR a
      // live company token to fall back on. Check the company token below.
    }

    // No usable location token → everything depends on a live company token.
    const companyId = await this.resolveCompanyId(locationId);
    if (!companyId) {
      return { healthy: false, reason: 'no_installation' };
    }

    const companyToken = await CompanyToken.findOne({ companyId, isActive: true }).lean();
    if (!companyToken) {
      // Either never installed at agency level, or the agency refresh token was revoked
      // (we set isActive:false on invalid_grant). Both are fixed by reauthorizing.
      return { healthy: false, reason: 'company_token_revoked', companyId };
    }

    return { healthy: true };
  }

  // ── Upsert referral record ──

  async _upsertReferral(referralCode, companyId, locationId, campaign) {
    try {
      const filter = { referralCode };
      if (locationId) filter.locationId = locationId;
      else if (companyId) filter.companyId = companyId;

      await Referral.findOneAndUpdate(
        filter,
        {
          referralCode,
          ...(companyId ? { companyId } : {}),
          ...(locationId ? { locationId } : {}),
          ...(campaign ? { campaign } : {}),
          status: 'installed',
          installedAt: new Date(),
          $unset: { uninstalledAt: '' },
        },
        { upsert: true, new: true },
      );

      console.log(
        `Referral tracked: code=${referralCode}, location=${locationId || 'company-level'}`,
      );
    } catch (error) {
      console.error(`Failed to track referral | ${formatError(error)}`);
    }
  }

  // ── SSO: Decrypt Custom Page SSO payload ───────────────────

  decryptSsoPayload(encryptedPayload) {
    try {
      return this.crypto.decryptSsoPayload(encryptedPayload);
    } catch (error) {
      console.error(`SSO decryption failed | ${formatError(error)}`);
      const err = new Error('Invalid or expired SSO session');
      err.statusCode = 401;
      throw err;
    }
  }
}

module.exports = AuthService;
