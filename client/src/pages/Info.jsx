import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, BookOpen, Mail, ShieldCheck } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { CONTACT_EMAIL } from '../lib/constants.js';
import { useSeo } from '../lib/seo.js';

const UPDATED = 'December 15, 2026';

const CONTENT = {
  '/about': {
    eyebrow: 'About the Platform',
    title: 'HobbyShare — Rent Hobby Gear from People Nearby',
    updated: UPDATED,
    intro:
      'HobbyShare is a marketplace for renting hobby gear between individuals in supported European countries. The project is operated from Djerba, Tunisia, and is currently an individual initiative, not a registered company. The goal is simple: idle items at home can be put to use, and people can try new hobbies without having to buy everything upfront.',
    sections: [
      {
        heading: 'Why HobbyShare?',
        paragraphs: [
          'Many hobby-related items are expensive to buy and often sit unused for most of the year: cameras, guitars, tents, bicycles, party supplies, or repair tools. At the same time, there are others who would love to try the same hobby but aren’t ready to pay the full price before knowing if they will continue with it.',
          'HobbyShare connects both parties. The item owner rents out what they don’t use, and the renter gets to try the item for as long as they need it. The rental agreement is made directly between the individuals, while the platform organizes the listings, requests, messages, dates, and reviews.',
        ],
      },
      {
        heading: 'A Marketplace for Nearby Communities',
        paragraphs: [
          'HobbyShare is designed to help people in supported European countries find and share hobby equipment in their local communities. Availability depends on the countries shown in the location selector.',
          'Listings are priced in euros. Rentals are arranged directly between members, either face-to-face or through a delivery method they agree on.',
        ],
      },
      {
        heading: 'How Does the Market Work?',
        paragraphs: ['The process from search to rental is short:'],
        bullets: [
          'Browse by category, city, dates, and price per day.',
          'View the listing, item details, and accessories, then send a request for your desired dates.',
          'The item owner can accept or decline. If accepted, the dates are reserved for you.',
          'Communicate through the chat to determine the delivery location, item condition, deposit, and payment method.',
          'Meet to exchange the item, and after returning it, the rental is marked complete, and you can discuss the review.',
        ],
      },
      {
        heading: 'Payment and Deposit: Cash Directly Between People',
        paragraphs: [
          'HobbyShare does not handle payments or hold funds. There are no credit cards or electronic wallets on the platform. Listings show prices in euros; members arrange payment directly with each other.',
          'If both parties want a deposit, they must agree on it in the chat before the rental begins: how much, when it will be returned, and what can be deducted from it. The platform does not hold the deposit or provide insurance. Therefore, written messages and photos at the time of delivery are very important.',
        ],
      },
      {
        heading: 'Honest Listings and Genuine Reviews',
        paragraphs: [
          'We do not sell reviews or import ratings. A review can only be left after a completed rental, and each party can leave one review per rental. A response badge only appears when there are at least two genuine responses, so we don’t judge a new member by a single message.',
          'Listings must describe the item accurately: model, condition, accessories, and any defects. If the photos do not exactly represent the item, the listing must clearly state this. Honesty saves time and reduces disputes.',
        ],
      },
      {
        heading: 'Free and How We Sustain',
        paragraphs: [
          'HobbyShare is free for now: no commission, no booking fee, and no subscription. If we introduce any fees in the future, we will notify you at least 30 days in advance, and they will not apply to bookings already accepted.',
          'Some pages may display clear advertisements from third parties to help cover hosting and development costs. Advertising does not affect the ranking of listings, reviews, or moderation decisions. More details can be found in the privacy policy and cookie policy.',
        ],
      },
      {
        heading: 'Contact Us',
        paragraphs: [
          `Do you have a question, suggestion, or comment? Write to us at ${CONTACT_EMAIL}. We currently provide support in English and try to respond as soon as possible. For frequently asked questions, see the help page.`,
        ],
      },
    ],
  },
  '/safety': {
    eyebrow: 'Trust and Safety',
    title: 'Safety on HobbyShare: Tips for Delivery, Payment, and Returns',
    updated: UPDATED,
    intro:
      'HobbyShare does not own the items and does not oversee the delivery, so safety is ensured through small details: clear photos, written agreements in the chat, inspection at delivery, and a set return time. These simple habits protect both the renter and the item owner.',
    sections: [
      {
        heading: 'Before You Book',
        paragraphs: [
          'Read the listing carefully and check the profile and reviews. If the listing does not clarify the model, condition, or accessories, ask in the chat before sending a request. The item owner can send you real photos of the item you will receive.',
          'Do not send money or a deposit before seeing the item and agreeing on the details. HobbyShare does not require online payment, and anyone asking for a transfer through the platform or one-time codes outside the chat should be reported.',
        ],
        bullets: [
          'Read the description, accessories, and mentioned缺陷',
          'Ask for real photos of the item if they are not clear',
          'Agree on the price, deposit, delivery place, and time in writing',
          'Do not pay until you see and inspect the item',
        ],
      },
      {
        heading: 'At Delivery',
        paragraphs: [
          'Meet in a safe, well-lit place. Inspect the item in person, test its main function, and check the accessories one by one. For cameras, test the picture quality; for bicycles, check the brakes and tires; for guitars, play a few notes. A quick inspection is better than a long discussion.',
          'Take photos of the item and serial number if available, and note any existing scratches in the chat. Both parties should have the same information: what is included with the item, its condition, and the return time and place. If the item is not as expected, you have the right not to proceed with the rental.',
        ],
      },
      {
        heading: 'Payment and Deposit',
        paragraphs: [
          'Payment is arranged directly with the item owner. Listing prices are shown in euros, and the total should be confirmed before pickup. Do not send card details or confirmation codes to anyone through HobbyShare.',
          'If there is a deposit, agree on the amount, return method, and conditions for any deductions beforehand. Keep the agreement in the chat. HobbyShare does not hold the deposit or intervene in financial disputes, but the chat remains a shared record.',
        ],
      },
      {
        heading: 'Use, Care, and Return',
        paragraphs: [
          'Use the item carefully and for its intended purpose. Respect the owner’s instructions, and do not expose it to water, sun, or sand unless permitted. If the item is valuable and sensitive, return it in the same bag and with all its accessories.',
          'Return the item at the agreed time and in the same condition, considering normal use. If you need more time, agree with the owner before the due date. At the time of return, inspect the item together and compare it with the delivery photos, then the owner will mark the rental as complete.',
        ],
      },
      {
        heading: 'If a Problem Occurs',
        paragraphs: [
          'Calmly inform the other party in the chat about the issue. Most problems can be solved if both parties describe what happened and agree on a solution. If the item is damaged or lost, take photos of the damage and inform the owner immediately; if necessary, contact the police.',
          'If the other party does not cooperate, use the report button on the listing or profile and explain what happened in detail. The moderation team will review the report. False or malicious reports may lead to account restrictions.',
        ],
      },
      {
        heading: 'Prohibited Items',
        paragraphs: [
          'You may not list or rent illegal, stolen, counterfeit, defective, or dangerous items. This includes weapons, ammunition, explosives, drugs, hazardous materials, live animals, and any items requiring a license or insurance that you do not have.',
          'If you see a listing that violates these rules, report it. The moderation team may remove the listing or suspend the account, and will inform the account holder of the reason and how to appeal.',
        ],
      },
    ],
  },
  '/help': {
    eyebrow: 'Help',
    title: 'Frequently Asked Questions and Contact',
    updated: UPDATED,
    intro:
      'Here are some frequently asked questions about accounts, listings, bookings, payments, and privacy. If you don’t find an answer, email us and we will respond.',
    sections: [
      {
        heading: 'How do I rent an item?',
        paragraphs: [
          'Browse the Explore page by city, category, price, or dates. Select a listing to view the details and availability, then choose your pickup and return dates and send a request. The item owner can accept or decline, and if accepted, you can message them to arrange cash payment and delivery.',
        ],
      },
      {
        heading: 'How do I list an item?',
        paragraphs: [
          'Create a free account or log in, then go to the "Rent Your Items" page. Enter a clear title and description, select the category, condition, and supported European country, set the daily price in euros and availability, and add real photos of the item. After publishing, the listing will appear on the Explore page.',
        ],
      },
      {
        heading: 'How do payment and deposits work?',
        paragraphs: [
          'HobbyShare does not handle payments. Prices are listed in euros, and payment is arranged directly between the renter and the item owner. Any deposit is agreed upon by the parties in the chat; the platform does not hold funds or provide insurance. Never send bank details or one-time codes to anyone through the platform.',
        ],
      },
      {
        heading: 'How do I cancel a request or booking?',
        paragraphs: [
          'A pending request can be canceled at any time from your dashboard without any charge. An accepted booking can also be canceled from your dashboard, and the other party will be notified automatically. If the date is near, message the other party to avoid any inconvenience. If the item owner cancels, the dates will become available again.',
        ],
      },
      {
        heading: 'How do reviews work?',
        paragraphs: [
          'Reviews can only be left after a completed rental, and each party can leave one review. There are no purchased or fake reviews. The review must be honest and based on the actual experience, without personal information, threats, or spam. If you see a suspicious review, report it.',
        ],
      },
      {
        heading: 'How do I change my password or account email?',
        paragraphs: [
          'On the login page, select "Forgot Password" and enter your account email to receive a reset link. If you don’t receive the email, check your spam folder or email us from the registered email. To change profile information, go to your dashboard and then to profile settings.',
        ],
      },
      {
        heading: 'Privacy, Cookies, and Advertising',
        paragraphs: [
          'Details about data collection and your rights are in the privacy policy, cookie details are in the cookie policy, and the terms of use are in the terms and conditions. When advertising is enabled, Google may use cookies on ad detail pages according to your consent choices, which you can change in "Privacy Settings" in the footer.',
        ],
      },
      {
        heading: 'How do I contact you?',
        paragraphs: [
          `Email us at ${CONTACT_EMAIL}. To help us respond quickly, include your account address, listing or booking link if available, and a brief description of the issue. We currently provide support in English and try to respond as soon as possible.`,
        ],
      },
    ],
  },
};

const PAGE_ICONS = {
  '/about': BookOpen,
  '/safety': ShieldCheck,
  '/help': Mail,
};

export default function Info() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] || CONTENT['/about'];
  const Icon = PAGE_ICONS[pathname] || BookOpen;

  useSeo({
    title: content.title.includes('HobbyShare') ? content.title : `${content.title} · HobbyShare`,
    description: content.intro.slice(0, 155),
    url: `${window.location.origin}${pathname}`,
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
            <Icon size={19} />
          </span>
          <div>
            <span className="eyebrow">{content.eyebrow}</span>
            <h1 className="mt-2 text-balance font-display text-3xl font-semibold tracking-[-0.03em] sm:text-4xl">
              {content.title}
            </h1>
          </div>
        </div>

        <p className="mt-2 text-xs text-muted">Last updated {content.updated}</p>

        <div className="mt-8 rounded-3xl border border-lime-dark/30 bg-lime-soft/60 px-5 py-4 text-sm leading-7 text-ink/80">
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
          <p className="text-xs leading-6 text-muted">
            Got a question? Email us at{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-ink underline underline-offset-2"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <div className="flex flex-wrap gap-2">
            <Link to="/guides" className={buttonClass('outline', 'sm')}>
              Rental Guides
            </Link>
            <Link to="/explore" className={buttonClass('dark', 'sm')}>
              Browse Items
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
