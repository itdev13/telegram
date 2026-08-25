/**
 * One-time recovery: clear stale wallet suspensions where funds are now available.
 *
 * Background: a bug made the sync gate block permanently once walletStatus flipped
 * to 'insufficient' — it never re-checked live funds, so locations stayed blocked
 * even after the customer topped up their wallet. This script finds every suspended
 * location, does a live has-funds check, and clears the suspension where funds exist.
 *
 * Run after deploying the auto-recovery fix:
 *   node scripts/recover-stale-suspensions.js
 *
 * Idempotent and safe to re-run. Does NOT clear locations that genuinely have no
 * funds or whose token can't be verified.
 */
require('dotenv').config();
const mongoose = require('mongoose');
const Installation = require('../src/schemas/installation.schema');
const { connectDatabase } = require('../src/database/connection');
const CryptoService = require('../src/crypto/crypto.service');
const AuthService = require('../src/auth/auth.service');
const BillingService = require('../src/billing/billing.service');

async function main() {
  await connectDatabase();

  const crypto = new CryptoService();
  const authService = new AuthService(crypto);
  const billing = new BillingService(authService);

  const suspended = await Installation.find({ walletStatus: 'insufficient' })
    .select('locationId companyId')
    .lean();

  console.log(`Found ${suspended.length} suspended location(s).`);
  let cleared = 0;
  let stillEmpty = 0;
  let undetermined = 0;

  for (const inst of suspended) {
    const { locationId, companyId } = inst;
    let hasFunds;
    try {
      const accessToken = await authService.getAccessToken(locationId);
      hasFunds = await billing.hasFunds(companyId, accessToken);
    } catch (err) {
      console.warn(`  ? ${locationId}: could not verify funds (${err.message}) — leaving suspended`);
      undetermined++;
      continue;
    }

    if (hasFunds) {
      await Installation.updateOne(
        { locationId },
        { walletStatus: 'ok', walletScope: null, walletMessage: '', walletUpdatedAt: new Date() },
      );
      console.log(`  ✓ ${locationId}: funds available — suspension CLEARED`);
      cleared++;
    } else {
      console.log(`  ✗ ${locationId}: still no funds — left suspended`);
      stillEmpty++;
    }
  }

  console.log('\n── Recovery complete ──');
  console.log(`Cleared (funds back): ${cleared}`);
  console.log(`Still empty:          ${stillEmpty}`);
  console.log(`Undetermined:         ${undetermined}`);

  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error('Recovery failed:', err.message);
  process.exit(1);
});
