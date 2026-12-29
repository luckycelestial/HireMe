/**
 * Grant a temporary free job-posting (ad) pass to employers.
 *
 * Usage:
 *   node scripts/grantFreePass.js --all --days=7
 *   node scripts/grantFreePass.js --email=employer@example.com --days=7
 *   node scripts/grantFreePass.js --all --days=7 --only-inactive --dry-run
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import path from 'path';
import { fileURLToPath } from 'url';
import User from '../models/User.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '../.env') });

const args = process.argv.slice(2);
const getArgValue = (prefix) => {
  const match = args.find((a) => a.startsWith(`${prefix}=`));
  return match ? match.slice(prefix.length + 1).trim() : null;
};

const isAll = args.includes('--all');
const onlyInactive = args.includes('--only-inactive');
const dryRun = args.includes('--dry-run');
const email = getArgValue('--email');
const daysRaw = getArgValue('--days');
const days = daysRaw ? Number(daysRaw) : 7;

if ((!isAll && !email) || Number.isNaN(days) || days <= 0) {
  console.error(
    'Usage:\n' +
      '  node scripts/grantFreePass.js --all [--days=7] [--only-inactive] [--dry-run]\n' +
      '  node scripts/grantFreePass.js --email=employer@example.com [--days=7] [--dry-run]'
  );
  process.exit(1);
}

async function main() {
  const uri = process.env.MONGODB_URI || process.env.MONGO_URI;
  if (!uri) {
    console.error('MONGODB_URI is not set in server/.env');
    process.exit(1);
  }

  await mongoose.connect(uri);

  const filter = { role: 'company' };
  if (email) {
    filter.email = email.toLowerCase();
  }
  if (onlyInactive) {
    filter.$or = [
      { canPostJobs: { $ne: true } },
      { adAccessExpiresAt: { $lt: new Date() } },
    ];
  }

  const expiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);
  const targets = await User.find(filter).select('email companyName canPostJobs adAccessExpiresAt');

  if (targets.length === 0) {
    console.log('No matching company accounts found.');
    await mongoose.disconnect();
    return;
  }

  console.log(
    `${dryRun ? '[DRY RUN] ' : ''}Granting ${days}-day free posting pass (until ${expiresAt.toISOString()}) to ${targets.length} company account(s):`
  );
  for (const company of targets) {
    console.log(`  - ${company.companyName || '(unnamed)'} <${company.email}>`);
  }

  if (!dryRun) {
    const result = await User.updateMany(filter, {
      $set: {
        canPostJobs: true,
        adAccessExpiresAt: expiresAt,
      },
    });
    console.log(`Updated ${result.modifiedCount} account(s).`);
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error('Failed to grant free pass:', err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
