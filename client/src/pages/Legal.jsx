import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';

const CONTENT = {
  '/terms': {
    eyebrow: 'Legal',
    title: 'Terms of service',
    updated: '1 January 2026',
    intro:
      'HobbyShare is a demonstration peer-to-peer rental marketplace. These terms describe how the demo works and what you can expect when using it.',
    sections: [
      {
        heading: '1. About this demo',
        paragraphs: [
          'This site is a demonstration build created to showcase a full rental marketplace experience. It is not a commercial service, no real payments are processed, and all listings, users, messages and reviews shown are sample data.',
          'By using the demo you agree to use it for evaluation purposes only and not to upload confidential, sensitive or unlawful content.',
        ],
      },
      {
        heading: '2. Accounts',
        paragraphs: [
          'You may create an account with an email address and password. You are responsible for keeping your credentials secure. In this demo, email verification and password recovery are not implemented.',
        ],
      },
      {
        heading: '3. Listings and rentals',
        paragraphs: [
          'Owners set the item description, daily price, currency and availability window. Renters send a request for specific dates. A rental becomes confirmed only after the owner accepts it.',
          'Requests that overlap an accepted booking are automatically declined. Checkout is simulated: no card details are collected and no money changes hands.',
        ],
        bullets: [
          'Rental days are counted inclusively (pick-up and return days both count).',
          'Owners and renters can cancel an accepted rental from the dashboard.',
          'Completed rentals can be reviewed once by the renter.',
        ],
      },
      {
        heading: '4. Prohibited use',
        paragraphs: [
          'Do not list illegal, dangerous or stolen items, attempt to bypass the rental flow, or use the platform to harass other members. Demo accounts may be reset or removed at any time.',
        ],
      },
      {
        heading: '5. Liability',
        paragraphs: [
          'The demo is provided “as is” without warranties of any kind. HobbyShare is not a party to any rental agreement between members, and no real-world handover, payment or insurance is facilitated.',
        ],
      },
    ],
  },
  '/privacy': {
    eyebrow: 'Legal',
    title: 'Privacy policy',
    updated: '1 January 2026',
    intro:
      'This policy explains what data the HobbyShare demo stores, why it is stored, and how it is handled. It is written for a demonstration environment, not a commercial launch.',
    sections: [
      {
        heading: '1. Data we store',
        paragraphs: [
          'When you register, the demo stores your name, email address, hashed password, city, country and optional phone number. You can add a profile photo, bio and preferred display currency.',
        ],
        bullets: [
          'Email addresses are used only for login and account identification.',
          'Passwords are hashed with bcrypt and never stored in plain text.',
          'Phone numbers are optional and are not shown on public profiles.',
          'Uploaded images are stored on the local server running the demo.',
        ],
      },
      {
        heading: '2. Authentication',
        paragraphs: [
          'Sessions use a signed JSON Web Token stored in an httpOnly, SameSite cookie. The token identifies your account to the demo API. No third-party analytics or advertising trackers are included.',
        ],
      },
      {
        heading: '3. Public information',
        paragraphs: [
          'Your name, avatar, city, country, bio, listings and reviews are visible to other visitors. Your email address and phone number are never included in public API responses.',
        ],
      },
      {
        heading: '4. Data retention and deletion',
        paragraphs: [
          'Seed data is reset when the database is re-seeded. In this demo there is no self-service account deletion flow; removing the local database removes all demo data.',
        ],
      },
      {
        heading: '5. Contact',
        paragraphs: [
          'This is a demonstration project. For questions about the demo, refer to the project README in the repository.',
        ],
      },
    ],
  },
  '/cookies': {
    eyebrow: 'Legal',
    title: 'Cookie policy',
    updated: '1 January 2026',
    intro:
      'HobbyShare keeps cookies to a minimum. There are no advertising cookies, cross-site trackers or third-party analytics in this demo.',
    sections: [
      {
        heading: '1. Essential cookies',
        paragraphs: [
          'A single httpOnly session cookie stores your signed login token. It is required to keep you logged in and is removed when you log out or when it expires.',
        ],
      },
      {
        heading: '2. Local storage',
        paragraphs: [
          'Your chosen display currency is stored in your browser’s local storage so prices stay in the currency you selected. This value never leaves your device except as part of regular API requests for converted listing prices.',
        ],
      },
      {
        heading: '3. No tracking',
        paragraphs: [
          'The demo does not use Google Analytics, advertising pixels, social embeds or any other third-party tracking cookies. External images are loaded from stock photo services and avatar providers.',
        ],
      },
      {
        heading: '4. Managing cookies',
        paragraphs: [
          'You can clear cookies and local storage through your browser settings. Clearing the session cookie logs you out; clearing local storage resets your currency preference to EUR.',
        ],
      },
    ],
  },
};

export default function Legal() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] || CONTENT['/terms'];

  return (
    <div className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft size={14} /> Back to HobbyShare
        </Link>

        <div className="mt-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-2xl bg-lime-soft">
            <FileText size={19} />
          </span>
          <div>
            <span className="eyebrow">{content.eyebrow}</span>
            <h1 className="font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {content.title}
            </h1>
          </div>
        </div>

        <p className="mt-2 text-xs text-muted">Last updated {content.updated}</p>

        <div className="mt-8 rounded-3xl border border-lime-dark/30 bg-lime-soft/60 px-5 py-4 text-sm leading-6 text-ink/80">
          {content.intro}
        </div>

        <div className="legal-prose mt-10">
          {content.sections.map((section) => (
            <section key={section.heading}>
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.bullets && (
                <ul>
                  {section.bullets.map((bullet) => (
                    <li key={bullet}>{bullet}</li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-xs text-muted">
            Questions about the demo? Read the project README or explore the marketplace.
          </p>
          <Link to="/explore" className={buttonClass('dark', 'sm')}>
            Explore gear
          </Link>
        </div>
      </div>
    </div>
  );
}
