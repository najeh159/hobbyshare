import { Link } from 'react-router-dom';
import { ArrowRight, Mail, ShieldCheck, CircleHelp } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { CONTACT_EMAIL } from '../lib/constants.js';
import { getOrigin, useSeo } from '../lib/seo.js';

export default function Contact() {
  useSeo({
    title: 'Contact HobbyShare - Get in Touch',
    description:
      'Contact HobbyShare by email for help with your account, listings, rentals, moderation appeals, or privacy requests.',
    url: `${getOrigin()}/contact`,
  });

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowRight size={14} /> Back to HobbyShare
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft">
            <Mail size={19} />
          </span>
          <div>
            <span className="eyebrow">Contact</span>
            <h1 className="mt-2 text-balance font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              Contact HobbyShare
            </h1>
          </div>
        </div>

        <div className="mt-8 space-y-4 text-[15px] leading-7 text-ink/80">
          <p>
            The fastest way to reach us is by email at{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-semibold text-ink underline underline-offset-4 hover:text-lime-dark"
            >
              {CONTACT_EMAIL}
            </a>
            . We are a small individual project, so replies may take a little while, but we try
            to answer every message.
          </p>

          <h2 className="pt-4 font-display text-xl font-semibold text-ink">
            What you can write to us about
          </h2>
          <ul className="ml-5 list-disc space-y-2">
            <li>Problems signing in, verifying your email, or resetting your password</li>
            <li>Questions about a listing, a rental request, or a booking</li>
            <li>Reporting a listing, message, or member that breaks the rules</li>
            <li>Appealing a moderation decision</li>
            <li>Privacy requests, such as access to or deletion of your personal data</li>
            <li>Anything else about renting or listing hobby gear on HobbyShare</li>
          </ul>

          <p>
            For safety reasons, please never send passwords, bank details, or one-time codes by
            email or through HobbyShare messages. Payments and deposits are always arranged
            directly between members — HobbyShare never asks you to pay through the platform.
          </p>

          <h2 className="pt-4 font-display text-xl font-semibold text-ink">
            Before you write: quick answers
          </h2>
          <p>
            Many common questions about accounts, listings, dates, cash payment, deposits,
            cancellations, and returns are answered on our{' '}
            <Link to="/help" className="font-semibold text-ink underline underline-offset-4 hover:text-lime-dark">
              Help &amp; FAQs page
            </Link>
            . Our{' '}
            <Link to="/safety" className="font-semibold text-ink underline underline-offset-4 hover:text-lime-dark">
              Safety &amp; Trust page
            </Link>{' '}
            explains how handovers and returns work, and the{' '}
            <Link to="/guides" className="font-semibold text-ink underline underline-offset-4 hover:text-lime-dark">
              rental guides
            </Link>{' '}
            cover practical tips step by step.
          </p>
        </div>

        <div className="mt-10 grid gap-4 sm:grid-cols-2">
          <div className="rounded-3xl border border-line bg-surface p-6">
            <CircleHelp size={20} className="text-lime-dark" />
            <h3 className="mt-3 font-display text-lg font-semibold">Help &amp; FAQs</h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              Answers about accounts, listings, bookings, cash payment, and cancellations.
            </p>
            <Link to="/help" className={buttonClass('outline', 'md', 'mt-4')}>
              Read the FAQs
            </Link>
          </div>
          <div className="rounded-3xl border border-line bg-surface p-6">
            <ShieldCheck size={20} className="text-lime-dark" />
            <h3 className="mt-3 font-display text-lg font-semibold">Privacy &amp; data</h3>
            <p className="mt-1 text-sm leading-6 text-muted">
              How HobbyShare collects, uses, and protects your personal data, and your rights.
            </p>
            <Link to="/privacy" className={buttonClass('outline', 'md', 'mt-4')}>
              Privacy Policy
            </Link>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <a href={`mailto:${CONTACT_EMAIL}`} className={buttonClass('dark', 'md')}>
            <Mail size={16} /> Email us at {CONTACT_EMAIL}
          </a>
          <Link to="/about" className={buttonClass('outline', 'md')}>
            About HobbyShare
          </Link>
        </div>
      </div>
    </div>
  );
}
