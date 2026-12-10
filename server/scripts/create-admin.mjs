import bcrypt from 'bcryptjs';
import dns from 'node:dns';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/index.js';

const DEFAULT_DB_PARAMS = 'retryWrites=true&w=majority';
const PUBLIC_DNS = ['1.1.1.1', '8.8.8.8'];

function fail(message) {
  console.error(`[create-admin] ${message}`);
  process.exitCode = 1;
}

/**
 * Accept either a complete ADMIN_MONGODB_URI, or the pieces of an Atlas URI
 * (ADMIN_DB_HOST / ADMIN_DB_USER / ADMIN_DB_PASSWORD). Building the URI here
 * means passwords containing "/" or "+" are percent-encoded automatically,
 * instead of being mangled by the shell.
 */
function buildMongoUri() {
  const direct = String(process.env.ADMIN_MONGODB_URI || '').trim();
  if (direct) return direct;

  const rawHost = String(process.env.ADMIN_DB_HOST || '').trim();
  const user = String(process.env.ADMIN_DB_USER || '').trim();
  const password = process.env.ADMIN_DB_PASSWORD;

  if (!rawHost || !user || password === undefined) return '';

  const host = rawHost.replace(/^mongodb(\+srv)?:\/\//, '').replace(/\/.*$/, '');
  const scheme = String(process.env.ADMIN_DB_SCHEME || 'mongodb+srv').replace(/:\/\/$/, '');
  const database = String(process.env.ADMIN_DB_NAME || 'hobbyshare').trim();
  const params = String(process.env.ADMIN_DB_PARAMS || DEFAULT_DB_PARAMS).trim();

  return `${scheme}://${encodeURIComponent(user)}:${encodeURIComponent(
    password
  )}@${host}/${database}?${params}`;
}

function srvHost(uri) {
  const rest = uri.slice(uri.indexOf('://') + 3);
  const at = rest.lastIndexOf('@');
  return rest.slice(at + 1).split('/')[0].split('?')[0];
}

/**
 * Some Windows DNS setups refuse SRV queries from Node's resolver, producing
 * `querySrv ECONNREFUSED` even though the host is valid. Retry once with public
 * DNS, or use ADMIN_DNS_SERVERS="ip1,ip2" to choose resolvers explicitly.
 */
async function ensureSrvDns(uri) {
  if (!uri.startsWith('mongodb+srv://')) return;

  const configured = String(process.env.ADMIN_DNS_SERVERS || '')
    .split(',')
    .map((value) => value.trim())
    .filter(Boolean);

  if (configured.length) {
    dns.setServers(configured);
    console.log(`[create-admin] Using DNS servers: ${configured.join(', ')}`);
    return;
  }

  const host = srvHost(uri);
  try {
    await dns.promises.resolveSrv(`_mongodb._tcp.${host}`);
  } catch (error) {
    if (['ECONNREFUSED', 'EREFUSED', 'ETIMEOUT', 'ESERVFAIL'].includes(error.code)) {
      dns.setServers(PUBLIC_DNS);
      console.log(
        `[create-admin] Local DNS refused SRV lookup (${error.code}); using ${PUBLIC_DNS.join(
          ', '
        )} for this run.`
      );
    }
  }
}

async function run() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const name = String(process.env.ADMIN_NAME || '').trim();
  const resetPassword = process.env.ADMIN_RESET_PASSWORD === '1';
  const wantsOwner = process.argv.includes('--owner') || process.env.ADMIN_ROLE === 'owner';
  const role = wantsOwner ? 'owner' : 'admin';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail('Set ADMIN_EMAIL to a valid email address.');
  }
  if (password && password.length < 8) {
    return fail('ADMIN_PASSWORD must be at least 8 characters.');
  }
  if (resetPassword && !password) {
    return fail('ADMIN_RESET_PASSWORD=1 requires ADMIN_PASSWORD.');
  }

  const uri = buildMongoUri();
  let connected = false;

  if (!uri) {
    console.log('[create-admin] No ADMIN_MONGODB_URI / ADMIN_DB_* set — using MONGODB_URI from server/.env.');
  }

  try {
    await ensureSrvDns(uri);
    await connectDB(uri || undefined);
    connected = true;

    const existing = await User.findOne({ email }).select('+passwordHash');

    if (existing) {
      existing.role = role;
      if (name) existing.name = name;
      if (!existing.adminGrantedAt) existing.adminGrantedAt = new Date();
      if (resetPassword) existing.passwordHash = await bcrypt.hash(password, 10);
      await existing.save();
      console.log(`[create-admin] Promoted existing account ${email} to ${role}.`);
      if (!resetPassword) {
        console.log('[create-admin] Password unchanged. Set ADMIN_RESET_PASSWORD=1 to reset it.');
      }
      return;
    }

    if (!password) {
      return fail('Set ADMIN_PASSWORD to create the admin account.');
    }

    await User.create({
      name: name || 'HobbyShare Admin',
      email,
      passwordHash: await bcrypt.hash(password, 10),
      role,
      adminGrantedAt: new Date(),
      emailNotifications: false,
    });

    console.log(`[create-admin] Created ${role} account ${email}.`);
  } catch (error) {
    fail(`Could not complete the admin setup: ${error.message}`);
    console.error(
      '[create-admin] Check the database host, user and password, and that Atlas Network Access allows 0.0.0.0/0.'
    );
  } finally {
    if (connected) await disconnectDB();
  }
}

run().catch((error) => {
  fail(error.message);
  process.exitCode = 1;
});
