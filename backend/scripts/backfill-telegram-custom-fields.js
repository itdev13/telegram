/**
 * Create the "Telegram Message Connector" custom-field FOLDER and the 7 Telegram custom
 * fields under it, for every Telegram-connected location. Idempotent: skips the folder
 * and any field that already exists (matched by name), so it's safe to re-run.
 *
 * Why a script: the app auto-creates these on connect going forward, but already-connected
 * locations won't have them (and won't have the folder) until this runs once.
 *
 *   cd /home/ubuntu/apps/telegram/backend
 *   node scripts/backfill-telegram-custom-fields.js
 *
 * Tune the per-location gap with GAP_MS (default 400ms) to stay under GHL rate limits.
 * Add DRY_RUN=1 to only list what WOULD be created, without writing.
 */
require('dotenv').config();
const axios = require('axios');
const mongoose = require('mongoose');
const Installation = require('../src/schemas/installation.schema');
const { connectDatabase } = require('../src/database/connection');
const CryptoService = require('../src/crypto/crypto.service');
const AuthService = require('../src/auth/auth.service');

const API_BASE = process.env.GHL_API_BASE || 'https://services.leadconnectorhq.com';
const API_VERSION = process.env.GHL_API_VERSION || '2021-07-28';
const GAP_MS = Number(process.env.GAP_MS) || 400;
const DRY_RUN = process.env.DRY_RUN === '1';

const FOLDER_NAME = 'Telegram Message Connector';
const FIELDS = [
  'Telegram Username',
  'Telegram Chat ID',
  'Telegram User ID',
  'Telegram Connection',
  'Telegram Bot',
  'Telegram First Seen',
  'Telegram Last Message At',
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function headers(token) {
  return {
    Authorization: `Bearer ${token}`,
    Version: API_VERSION,
    'Content-Type': 'application/json',
    Accept: 'application/json',
  };
}

async function listCustomFields(locationId, token) {
  const res = await axios.get(`${API_BASE}/locations/${locationId}/customFields`, {
    params: { model: 'contact' },
    headers: headers(token),
  });
  return {
    fields: res.data.customFields || [],
    folders: res.data.folders || res.data.customFieldFolders || [],
  };
}

async function createFolder(locationId, token) {
  const res = await axios.post(
    `${API_BASE}/locations/${locationId}/customFields`,
    { name: FOLDER_NAME, model: 'contact', documentType: 'folder', dataType: 'TEXT' },
    { headers: headers(token) },
  );
  return res.data.customFieldFolder?.id || res.data.customField?.id || res.data.id;
}

async function createField(locationId, token, name, folderId) {
  await axios.post(
    `${API_BASE}/locations/${locationId}/customFields`,
    { name, dataType: 'TEXT', model: 'contact', documentType: 'field', parentId: folderId },
    { headers: headers(token) },
  );
}

async function processLocation(authService, locationId) {
  const token = await authService.getAccessToken(locationId);

  // Existing fields + folders (to stay idempotent).
  const { fields, folders } = await listCustomFields(locationId, token);
  const haveFieldNames = new Set(fields.map((f) => (f.name || '').trim().toLowerCase()));
  const existingFolder = folders.find((f) => (f.name || '').trim().toLowerCase() === FOLDER_NAME.toLowerCase());

  let folderId = existingFolder?.id;
  if (!folderId) {
    if (DRY_RUN) { console.log(`  [dry] would create folder "${FOLDER_NAME}"`); folderId = 'DRY_FOLDER'; }
    else { folderId = await createFolder(locationId, token); console.log(`  + folder "${FOLDER_NAME}" (${folderId})`); }
  } else {
    console.log(`  = folder exists (${folderId})`);
  }

  let created = 0, skipped = 0;
  for (const name of FIELDS) {
    if (haveFieldNames.has(name.toLowerCase())) { skipped++; continue; }
    if (DRY_RUN) { console.log(`  [dry] would create field "${name}"`); created++; continue; }
    try {
      await createField(locationId, token, name, folderId);
      console.log(`  + field "${name}"`);
      created++;
    } catch (err) {
      console.warn(`  ! field "${name}" failed: ${err.response?.data?.message || err.message}`);
    }
    await sleep(150);
  }
  return { created, skipped };
}

async function main() {
  await connectDatabase();
  const crypto = new CryptoService();
  const authService = new AuthService(crypto);

  // Telegram-connected = active installation with a bot OR phone connection.
  const locations = await Installation.find({
    status: 'active',
    $or: [{ 'telegramConfig.isActive': true }, { 'phoneConfig.isActive': true }],
  }).select('locationId').lean();

  console.log(`Found ${locations.length} connected location(s).${DRY_RUN ? ' (DRY RUN — no writes)' : ''}\n`);

  let ok = 0;
  const failures = [];
  for (const { locationId } of locations) {
    console.log(`→ ${locationId}`);
    try {
      await processLocation(authService, locationId);
      ok++;
    } catch (err) {
      const reason = err.response?.data?.message || err.message;
      failures.push({ locationId, reason });
      console.warn(`  ✗ ${locationId}: ${reason}`);
    }
    await sleep(GAP_MS);
  }

  console.log(`\nDone. ${ok}/${locations.length} processed.`);
  if (failures.length) {
    console.log('Failures (likely need reconnect / dead token):');
    failures.forEach((f) => console.log(`  ${f.locationId} — ${f.reason}`));
  }

  await mongoose.connection.close();
  process.exit(0);
}

main().catch((err) => {
  console.error('Script failed:', err.message);
  process.exit(1);
});
