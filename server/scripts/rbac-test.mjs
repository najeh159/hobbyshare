/**
 * Owner/admin permission regression check.
 * Needs the API on http://127.0.0.1:5055 plus a reachable database; run it
 * after `node server/src/index.js`. It creates and then deletes its own two
 * throwaway accounts, so it never touches real users.
 */
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/index.js';

const BASE = 'http://127.0.0.1:5055';

async function call(path, { method = 'GET', body, cookie } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(cookie ? { cookie } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { raw: text.slice(0, 120) };
  }
  const rawCookie = res.headers.getSetCookie?.()[0] || '';
  return { status: res.status, data, cookie: rawCookie.split(';')[0] };
}

async function register(email, name) {
  const out = await call('/api/auth/register', {
    method: 'POST',
    body: { name, email, password: 'password123', location: { city: 'Amsterdam', countryCode: 'NL' } },
  });
  return out;
}

async function login(email) {
  return call('/api/auth/login', { method: 'POST', body: { email, password: 'password123' } });
}

const results = [];
function check(label, actual, expected) {
  const pass = Array.isArray(expected) ? expected.includes(actual) : actual === expected;
  results.push({ label, actual, expected, pass });
}

const ownerEmail = 'owner.rbac@example.com';
const memberEmail = 'member.rbac@example.com';

// Fresh accounts (ignore 409 if a previous run left them behind).
await register(ownerEmail, 'RBAC Owner');
await register(memberEmail, 'RBAC Member');

await connectDB();
await User.updateOne({ email: ownerEmail }, { $set: { role: 'owner' } });
await User.updateOne({ email: memberEmail }, { $set: { role: 'user' } });
await disconnectDB();

const owner = await login(ownerEmail);
const member = await login(memberEmail);
check('owner login', owner.status, 200);
check('member login', member.status, 200);

const ownerAdmins = await call('/api/admin/admins', { cookie: owner.cookie });
check('owner lists admins', ownerAdmins.status, 200);
check('owner row present', ownerAdmins.data.admins?.some((a) => a.role === 'owner'), true);

const memberAdminList = await call('/api/admin/admins', { cookie: member.cookie });
check('member cannot list admins', memberAdminList.status, 403);

const unknown = await call('/api/admin/admins', {
  method: 'POST',
  cookie: owner.cookie,
  body: { email: 'nobody@example.com' },
});
check('add unknown email rejected', unknown.status, 404);

const promote = await call('/api/admin/admins', {
  method: 'POST',
  cookie: owner.cookie,
  body: { email: memberEmail },
});
check('owner promotes member', promote.status, 201);
check('promoted role', promote.data.admin?.role, 'admin');
check('promoted has all permissions', promote.data.admin?.permissions?.emails, true);

const memberReports = await call('/api/admin/reports', { cookie: member.cookie });
check('new admin can read reports', memberReports.status, 200);
const memberAdminTab = await call('/api/admin/admins', { cookie: member.cookie });
check('admin still cannot manage admins', memberAdminTab.status, 403);

const restricted = await call(`/api/admin/admins/${promote.data.admin.id}`, {
  method: 'PATCH',
  cookie: owner.cookie,
  body: { permissions: { reports: false } },
});
check('owner revokes reports', restricted.status, 200);
check('reports permission off', restricted.data.admin?.permissions?.reports, false);

const blockedReports = await call('/api/admin/reports', { cookie: member.cookie });
check('revoked admin blocked from reports', blockedReports.status, 403);
const stillUsers = await call('/api/admin/users', { cookie: member.cookie });
check('revoked admin keeps members access', stillUsers.status, 200);

const remove = await call(`/api/admin/admins/${promote.data.admin.id}`, {
  method: 'DELETE',
  cookie: owner.cookie,
});
check('owner removes admin', remove.status, 200);

const afterRemoval = await call('/api/admin/reports', { cookie: member.cookie });
check('demoted member blocked', afterRemoval.status, 403);

const ownerRow = ownerAdmins.data.admins?.find((a) => a.role === 'owner');
const removeOwner = await call(`/api/admin/admins/${ownerRow.id}`, {
  method: 'DELETE',
  cookie: owner.cookie,
});
check('owner cannot be removed', removeOwner.status, 400);

// Cleanup test accounts.
await connectDB();
await User.deleteMany({ email: { $in: [ownerEmail, memberEmail] } });
await disconnectDB();

const failed = results.filter((row) => !row.pass);
for (const row of results) {
  console.log(`${row.pass ? 'PASS' : 'FAIL'}  ${row.label}  (got ${row.actual}, expected ${row.expected})`);
}
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exitCode = failed.length ? 1 : 0;
