/**
 * Decrypt a location's stored GHL access token and decode its JWT payload — to inspect
 * the granted OAuth scopes (the `oauth.scope` / `scope` claim) and auth class.
 *
 *   cd /home/ubuntu/apps/telegram/backend
 *   node scripts/decode-token.js <locationId>
 *
 * Read-only. Prints the decoded payload; never logs the raw token.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Installation = require('../src/schemas/installation.schema');
const { connectDatabase } = require('../src/database/connection');
const CryptoService = require('../src/crypto/crypto.service');

function decodeJwt(token) {
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    return JSON.parse(Buffer.from(parts[1], 'base64').toString('utf8'));
  } catch {
    return null;
  }
}

async function main() {
  const locationId = process.argv[2];
  if (!locationId) {
    console.error('Usage: node scripts/decode-token.js <locationId>');
    process.exit(1);
  }

  await connectDatabase();
  const crypto = new CryptoService();

  const inst = await Installation.findOne({ locationId }).select('accessToken companyId').lean();
  if (!inst?.accessToken) {
    console.error(`No stored accessToken for ${locationId}`);
    process.exit(1);
  }

  const jwt = crypto.decrypt(inst.accessToken);
  const payload = decodeJwt(jwt);
  if (!payload) {
    console.error('Token is not a decodable JWT.');
    process.exit(1);
  }

  console.log(`Location: ${locationId} (company ${inst.companyId})`);
  console.log('Decoded JWT payload:');
  console.log(JSON.stringify(payload, null, 2));
  console.log('\nScopes:', payload.oauthMeta?.scopes || payload.scope || payload.scopes || '(no scope claim)');

  await mongoose.connection.close();
  process.exit(0);
}

main().catch((err) => {
  console.error('Failed:', err.message);
  process.exit(1);
});
