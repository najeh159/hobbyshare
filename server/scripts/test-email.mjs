import { env } from '../src/config/env.js';
import { connectDB, disconnectDB } from '../src/config/db.js';
import { sendEmail } from '../src/utils/mailer.js';

const to = String(process.env.EMAIL_TO || process.env.ADMIN_EMAIL || '').trim().toLowerCase();

if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(to)) {
  console.error('[test-email] Set EMAIL_TO to the address that should receive the test.');
  process.exitCode = 1;
} else {
  const transport = String(env.emailTransport || 'console').trim().toLowerCase();
  console.log(`[test-email] Transport: ${transport}`);
  console.log(`[test-email] From:      ${env.emailFrom}`);
  console.log(`[test-email] To:        ${to}`);

  try {
    await connectDB();
    const record = await sendEmail({
      to,
      subject: 'HobbyShare test email',
      text: 'If you can read this, HobbyShare email delivery is configured correctly.',
      html: '<p>If you can read this, <strong>HobbyShare email delivery</strong> is configured correctly.</p>',
      type: 'system',
    });

    const status = record?.status || 'unknown';
    console.log(`[test-email] Outbox status: ${status}`);
    if (record?.providerId) console.log(`[test-email] Provider id:   ${record.providerId}`);
    if (record?.error) console.error(`[test-email] Provider error: ${record.error}`);
    if (status === 'failed') process.exitCode = 1;
  } catch (error) {
    console.error(`[test-email] Failed: ${error.message}`);
    process.exitCode = 1;
  } finally {
    await disconnectDB();
  }
}
