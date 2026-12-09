import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { User } from '../src/models/index.js';

function fail(message) {
  console.error(`[create-admin] ${message}`);
  process.exitCode = 1;
}

async function run() {
  const email = String(process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = String(process.env.ADMIN_PASSWORD || '');
  const name = String(process.env.ADMIN_NAME || '').trim();
  const resetPassword = process.env.ADMIN_RESET_PASSWORD === '1';

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return fail('Set ADMIN_EMAIL to a valid email address.');
  }
  if (password && password.length < 8) {
    return fail('ADMIN_PASSWORD must be at least 8 characters.');
  }
  if (resetPassword && !password) {
    return fail('ADMIN_RESET_PASSWORD=1 requires ADMIN_PASSWORD.');
  }

  await connectDB();

  try {
    const existing = await User.findOne({ email }).select('+passwordHash');

    if (existing) {
      existing.role = 'admin';
      if (name) existing.name = name;
      if (resetPassword) existing.passwordHash = await bcrypt.hash(password, 10);
      await existing.save();
      console.log(`[create-admin] Promoted existing account ${email} to admin.`);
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
      role: 'admin',
      emailNotifications: false,
    });

    console.log(`[create-admin] Created admin account ${email}.`);
  } finally {
    await disconnectDB();
  }
}

run().catch((error) => {
  fail(error.message);
  process.exitCode = 1;
});
