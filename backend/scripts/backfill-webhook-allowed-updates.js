/**
 * Re-register the Telegram webhook for every active BOT connection so the new
 * allowed_updates (callback_query, my_chat_member, chat_member) take effect without
 * waiting for each sub-account to reconnect.
 *
 * SAFE BY DESIGN:
 *   - Reuses each bot's EXISTING stored webhookSecret (never regenerates) — so the
 *     webhook secret and the DB stay in sync; no silent 401s.
 *   - Uses drop_pending_updates:false — queued inbound messages are NOT dropped.
 *   - Staggered (GAP_MS, default 300ms) to avoid Telegram rate limits.
 *   - Idempotent: re-running it just re-sets the same URL+secret with the wider updates.
 *
 * PREREQUISITE: deploy the handler code FIRST (the code that handles callback_query /
 * chat_member). Running this before the handlers are live is harmless (unknown updates
 * are acked and ignored), but there's no point until the handlers exist.
 *
 *   cd /home/ubuntu/apps/telegram/backend
 *   node scripts/backfill-webhook-allowed-updates.js
 *
 * Safe to re-run. Tune the gap with GAP_MS env.
 */
require('dotenv').config();
const axios = require('axios');
const mongoose = require('mongoose');
const Installation = require('../src/schemas/installation.schema');
const { connectDatabase } = require('../src/database/connection');
const CryptoService = require('../src/crypto/crypto.service');

const TELEGRAM_API = 'https://api.telegram.org';
const GAP_MS = Number(process.env.GAP_MS) || 300;
const BACKEND_URL = process.env.BACKEND_URL;
const ALLOWED_UPDATES = ['message', 'edited_message', 'callback_query', 'my_chat_member', 'chat_member'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run() {
  if (!BACKEND_URL) {
    console.error('BACKEND_URL is required (same value the app uses). Aborting.');
    process.exit(1);
  }

  await connectDatabase();
  const crypto = new CryptoService();

  // Active bot connections only: telegramConfig present + active, with a webhook secret.
  const bots = await Installation.find({
    status: 'active',
    'telegramConfig.isActive': true,
    'telegramConfig.webhookSecret': { $exists: true, $ne: '' },
  }).select('locationId telegramConfig.botToken telegramConfig.webhookSecret telegramConfig.botUsername').lean();

  console.log(`Found ${bots.length} active bot connection(s). Re-setting webhooks with allowed_updates=[${ALLOWED_UPDATES.join(', ')}]`);

  let ok = 0;
  const failures = [];

  for (const inst of bots) {
    const { locationId } = inst;
    try {
      const botToken = crypto.decrypt(inst.telegramConfig.botToken);
      const webhookSecret = inst.telegramConfig.webhookSecret; // reuse existing — do NOT regenerate
      const webhookUrl = `${BACKEND_URL}/webhooks/telegram/${locationId}`;

      const res = await axios.post(`${TELEGRAM_API}/bot${botToken}/setWebhook`, {
        url: webhookUrl,
        secret_token: webhookSecret,
        allowed_updates: ALLOWED_UPDATES,
        drop_pending_updates: false,
      });

      if (res.data?.ok) {
        ok++;
        console.log(`  ✓ ${locationId} (@${inst.telegramConfig.botUsername || '?'})`);
      } else {
        failures.push({ locationId, reason: res.data?.description || 'ok:false' });
        console.warn(`  ✗ ${locationId}: ${res.data?.description || 'ok:false'}`);
      }
    } catch (err) {
      const reason = err.response?.data?.description || err.message;
      failures.push({ locationId, reason });
      console.warn(`  ✗ ${locationId}: ${reason}`);
    }
    await sleep(GAP_MS);
  }

  console.log(`\nDone. ${ok}/${bots.length} succeeded.`);
  if (failures.length) {
    console.log('Failures:');
    failures.forEach((f) => console.log(`  ${f.locationId} — ${f.reason}`));
  }

  await mongoose.connection.close();
  process.exit(0);
}

run().catch((err) => {
  console.error('Script failed:', err.message);
  process.exit(1);
});
