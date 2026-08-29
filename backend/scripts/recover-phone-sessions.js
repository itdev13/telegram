/**
 * Recover phone sessions after an AUTH_KEY_DUPLICATED storm (two servers ran at once).
 *
 * The session strings in the DB are still valid — DUPLICATED is a transient conflict,
 * not permanent revocation. This script warms each session up ONE AT A TIME, solo, with
 * a gap between them, so no two connect at once and Telegram's per-key cooldown clears.
 * A session that connects successfully has its (refreshed) session string saved back and
 * is confirmed healthy; ones that fail are reported so you know the real scope.
 *
 * RUN THIS WITH THE MAIN APP STOPPED (pm2 kill), so nothing else is connecting:
 *   cd /home/ubuntu/apps/telegram/backend
 *   pm2 kill                 # ensure the app is NOT running
 *   node scripts/recover-phone-sessions.js
 *
 * Then start the app normally. Safe to re-run. Tune the gap with GAP_MS env (default 4000).
 */
require('dotenv').config();
const mongoose = require('mongoose');
const { TelegramClient } = require('telegram');
const { StringSession } = require('telegram/sessions');
const Installation = require('../src/schemas/installation.schema');
const { connectDatabase } = require('../src/database/connection');
const CryptoService = require('../src/crypto/crypto.service');

const apiId = parseInt(process.env.TELEGRAM_API_ID, 10);
const apiHash = process.env.TELEGRAM_API_HASH;
const GAP_MS = Number(process.env.GAP_MS) || 4000;

// Solo config: NO auto-reconnect, minimal retries — we want a single clean attempt so
// the script fully controls concurrency (never two live connections at once).
const SOLO_CONFIG = { connectionRetries: 1, requestRetries: 1, autoReconnect: false, retryDelay: 1000 };

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function warm(crypto, inst) {
  const { locationId, phoneConfig } = inst;
  const sessionString = crypto.decrypt(phoneConfig.sessionString);
  const client = new TelegramClient(new StringSession(sessionString), apiId, apiHash, SOLO_CONFIG);

  try {
    await client.connect();
    const me = await client.getMe(); // proves the key is live
    const refreshed = client.session.save();

    // Persist the refreshed session + make sure it's marked active again.
    await Installation.updateOne(
      { locationId },
      {
        'phoneConfig.sessionString': crypto.encrypt(refreshed),
        'phoneConfig.isActive': true,
      },
    );
    await client.destroy();
    return { ok: true, who: '@' + (me.username || me.id) };
  } catch (err) {
    try { await client.destroy(); } catch { /* ignore */ }
    // A solo connection that still fails with a dead/duplicated key can't be recovered
    // programmatically — mark it inactive so the app's "reconnect your Telegram" banner
    // prompts the owner to log in again. (Only do this when we're the sole connection,
    // which this script guarantees.)
    const msg = err.message || '';
    if (/AUTH_KEY_DUPLICATED|AUTH_KEY_UNREGISTERED|SESSION_REVOKED/i.test(msg)) {
      await Installation.updateOne({ locationId }, { 'phoneConfig.isActive': false });
    }
    return { ok: false, err: msg };
  }
}

async function main() {
  if (!apiId || !apiHash) throw new Error('TELEGRAM_API_ID / TELEGRAM_API_HASH missing');
  await connectDatabase();
  const crypto = new CryptoService();

  const installs = await Installation.find({
    'phoneConfig.sessionString': { $exists: true, $ne: '' },
  }).select('locationId phoneConfig.sessionString phoneConfig.isActive');

  console.log(`Warming ${installs.length} phone session(s), one at a time, ${GAP_MS}ms apart...\n`);

  let recovered = 0;
  const failed = [];
  let i = 0;
  for (const inst of installs) {
    i++;
    const r = await warm(crypto, inst);
    if (r.ok) {
      recovered++;
      console.log(`  [${i}/${installs.length}] ✓ ${inst.locationId} → ${r.who}`);
    } else {
      failed.push({ locationId: inst.locationId, err: r.err });
      const dup = /AUTH_KEY_DUPLICATED/i.test(r.err);
      const dead = /AUTH_KEY_UNREGISTERED|SESSION_REVOKED/i.test(r.err);
      const tag = dead ? 'REVOKED (needs re-login)' : dup ? 'still duplicated' : r.err;
      console.log(`  [${i}/${installs.length}] ✗ ${inst.locationId} → ${tag}`);
    }
    await sleep(GAP_MS);
  }

  console.log(`\n── Recovery complete ──`);
  console.log(`Recovered: ${recovered}/${installs.length}`);
  console.log(`Failed:    ${failed.length}`);
  const revoked = failed.filter((f) => /AUTH_KEY_UNREGISTERED|SESSION_REVOKED/i.test(f.err));
  const stillDup = failed.filter((f) => /AUTH_KEY_DUPLICATED/i.test(f.err));
  if (revoked.length) console.log(`  Permanently revoked (must re-login): ${revoked.length}`);
  if (stillDup.length) console.log(`  Still duplicated (re-run later): ${stillDup.length}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('Recovery failed:', err.message);
  process.exit(1);
});
