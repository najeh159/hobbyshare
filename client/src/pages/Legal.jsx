import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, FileText } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { CONTACT_EMAIL } from '../lib/constants.js';
import { useSeo } from '../lib/seo.js';

const UPDATED = '11 December 2026';

const LEGAL_LINKS = [
  { to: '/terms', label: 'Terms of service' },
  { to: '/privacy', label: 'Privacy policy' },
  { to: '/cookies', label: 'Cookie policy' },
];

const CONTENT = {
  '/terms': {
    eyebrow: 'Legal',
    title: 'Terms of service',
    updated: UPDATED,
    intro:
      'These terms govern your use of HobbyShare, a peer-to-peer marketplace where people in Europe list and rent hobby equipment to each other. HobbyShare is operated from the Netherlands. By creating an account, publishing a listing or requesting a rental, you agree to these terms. If you do not agree, please do not use HobbyShare.',
    sections: [
      {
        heading: '1. Who we are and how to reach us',
        paragraphs: [
          'HobbyShare (“HobbyShare”, “we”, “us” or “our”) is an independent online marketplace operated from the Netherlands. These terms apply to everyone who visits the website, creates an account, publishes a listing or requests a rental.',
          `You can contact us at ${CONTACT_EMAIL} for questions about these terms, complaints, moderation appeals and legal notices. Our postal address is available on request. We communicate in English.`,
          'If you act as a consumer, you keep every right given to you by mandatory consumer law. If you rent out equipment in the course of a business, you act as a business user and section 15 also applies.',
        ],
      },
      {
        heading: '2. What HobbyShare is — and what it is not',
        paragraphs: [
          'An “owner” publishes equipment. A “renter” requests it. A “member” is either an owner or a renter.',
          'HobbyShare is a hosting platform. We provide the website, accounts, listings, messaging, booking requests, reviews and notifications. We are not the owner, renter, seller, insurer, payment provider, carrier or agent of any member. We never take possession of equipment, inspect it, set its price or guarantee that it exists, is safe or may lawfully be rented out.',
          'A rental contract is formed directly between the owner and the renter when the owner accepts a request. HobbyShare is not a party to that contract and does not mediate, arbitrate or enforce it.',
          'HobbyShare does not process payments. Prices shown on listings are set by owners and are for information. Owners and renters agree directly how and when payment, any deposit and the handover happen. Never send card details, bank credentials or one-time codes to anyone through HobbyShare.',
        ],
      },
      {
        heading: '3. Eligibility and your account',
        paragraphs: [
          'You must be at least 18 years old and legally able to enter into contracts to use HobbyShare.',
          'You are responsible for the information on your account and for keeping it accurate and up to date. Accounts are personal: do not create an account for someone else, impersonate anyone, or open extra accounts to evade moderation.',
          'Keep your password confidential. You are responsible for activity under your account until you tell us that it has been compromised. Contact us immediately if you suspect unauthorised access.',
          'We may ask you to verify your email address or other details. We do not routinely verify the identity, ownership, insurance or criminal record of members, so you should make your own checks before a handover.',
          'You can close your account at any time by writing to us. We may suspend or close an account under section 16.',
        ],
      },
      {
        heading: '4. Listings published by owners',
        paragraphs: [
          'Owners are solely responsible for their listings. By publishing a listing, you confirm that:',
        ],
        bullets: [
          'you own the item or have the owner’s permission to rent it out;',
          'the description, photos, condition, location, price, currency and availability are accurate and not misleading;',
          'the item is safe, clean, complete and in the condition described;',
          'you comply with every law, licence, insurance, registration, tax and safety rule that applies to the rental;',
          'you will honour accepted bookings and keep your availability calendar up to date.',
        ],
        paragraphsAfter: [
          'You may not list illegal, stolen, counterfeit, recalled or dangerous items. This includes weapons, ammunition, explosives, drugs, hazardous or radioactive materials, live animals, and anything that requires a licence or insurance you do not hold.',
          'We may remove or hide a listing that breaches these terms, is reported, or creates a safety or legal risk. We tell you why and how to appeal under section 11. Removing a listing does not entitle you to compensation.',
        ],
      },
      {
        heading: '5. Requests, bookings and the rental contract',
        paragraphs: [
          'A renter sends a request for specific dates. The owner may accept or decline it. When the owner accepts, a rental contract is formed directly between the owner and the renter, on the terms they agreed plus these terms where relevant.',
          'Rental days are counted inclusively: the pick-up day and the return day both count. An accepted booking blocks those dates. A request that overlaps an accepted booking cannot be accepted, and pending requests that overlap are automatically declined.',
          'Before the handover, check the item and the other member’s identity, agree the condition and return arrangements, and take photos if helpful. Keep booking arrangements in platform messages so both sides have a record.',
          'If a member cancels, damages an item, returns it late or does not return it, the other member’s claim is against that member, not against HobbyShare. We may provide information to help resolve a dispute, but we are not obliged to do so and we do not decide who is right.',
        ],
      },
      {
        heading: '6. Handover, use, return, damage and loss',
        paragraphs: [
          'A renter must use the item carefully, only for its intended purpose, follow the owner’s instructions, keep it secure, return it on time and return it in the same condition, allowing for fair wear and tear.',
          'An owner must hand over the item in the agreed condition and provide any safety instructions and accessories that are needed. If the parties want a deposit or insurance, they must agree it directly. HobbyShare does not hold deposits, provide insurance, or reimburse damage, theft or loss.',
          'If an item is damaged, lost or stolen, tell the other member promptly, report it to the police where appropriate, and settle compensation directly. You remain responsible for your own belongings and for any injury caused by your use of an item.',
        ],
      },
      {
        heading: '7. Prices, payment, fees and taxes',
        paragraphs: [
          'Owners set prices in the currency shown on the listing. Currency conversions on the site are indicative and may change. The binding amount is the price in the listing currency that the members agreed. Your bank or payment provider may apply its own exchange rate and fees.',
          'HobbyShare currently charges no commission, booking fee or subscription. We may introduce fees in the future with at least 30 days’ notice. New fees will not apply retroactively to bookings that were already accepted. Because we do not handle payments, we cannot refund, reverse or hold money.',
          'Each member is responsible for their own taxes, declarations and any licence or registration needed to rent out equipment. Owners acting as businesses must show prices and provide the information required by consumer law.',
        ],
      },
      {
        heading: '8. Cancellations and no-shows',
        paragraphs: [
          'Either member can cancel an accepted booking from the dashboard. The other member is notified automatically. Cancel as early as possible so the other person can make other arrangements.',
          'If an owner cancels, the renter’s rights against the owner under their contract and the law are unaffected. HobbyShare does not owe compensation for a cancelled rental, travel, a lost opportunity or substitute hire. Repeated cancellations, no-shows or late returns may lead to restrictions under section 16.',
          'If you are a consumer, you may have a statutory right to withdraw from a distance contract within 14 days. That right applies to the rental contract between the members. Owners acting in the course of a business must give any legally required withdrawal information and must respect any exception that applies, for example leisure services supplied on a specific date. Private owners acting outside a business are not subject to consumer distance-selling rules. HobbyShare is not the trader and does not receive payments.',
        ],
      },
      {
        heading: '9. Reviews and other content',
        paragraphs: [
          'Only a renter who completed a rental can leave a review, and only once per rental. Reviews must be honest, based on your own experience, and must not contain personal data, threats, hate, spam or illegal content. Do not offer or accept payment or other rewards for a review.',
          'You keep ownership of the content you upload. You grant us a non-exclusive, worldwide, royalty-free licence to store, reproduce, display, resize and make your content available as needed to operate and provide HobbyShare, including showing listings and reviews to other members. This licence ends when you delete the content, except for backup copies and content that other members have already shared.',
          'We may remove content that breaches these terms or the law, and we tell you why. You can appeal under section 11. If you send us feedback, we may use it without obligation or payment.',
        ],
      },
      {
        heading: '10. Prohibited items and conduct',
        paragraphs: ['You must not use HobbyShare to:'],
        bullets: [
          'list or rent illegal, stolen, counterfeit, recalled or unsafe items;',
          'list weapons, ammunition, explosives, drugs, hazardous or radioactive materials, live animals, or anything requiring a licence or insurance you do not hold;',
          'publish false, misleading or fraudulent listings, or impersonate any person or organisation;',
          'harass, threaten, stalk, defame, discriminate against or expose the private information of anyone;',
          'send spam, chain messages, unsolicited advertising or malware;',
          'scrape, crawl, overload, probe or bypass security, or use bots without our written permission;',
          'manipulate reviews, bookings, reports or ratings;',
          'use the platform for transactions that circumvent safety or moderation, or for any other unlawful purpose;',
          'infringe anyone’s intellectual property, privacy or other rights.',
        ],
        paragraphsAfter: [
          'We may investigate, remove content, restrict accounts and report suspected crimes to the authorities. We may preserve and disclose data where the law requires it.',
        ],
      },
      {
        heading: '11. Moderation, reports and appeals',
        paragraphs: [
          'Every listing, profile and review can be reported. Reports are reviewed by a person as soon as reasonably possible, taking account of severity, urgency and our legal obligations. You can report content that you believe is illegal or breaches these terms.',
          'When we hide or remove content, or restrict an account, we send a statement of reasons: what we did, why, which term or law applies, and how to appeal. To appeal, reply to that email or write to the contact address above with your account email, a link to the content and your explanation. A person reviews the appeal; we aim to respond within 14 days. We may reverse, confirm or modify the decision.',
          `Our contact point for members and authorities under the Digital Services Act is ${CONTACT_EMAIL}. We communicate in English and cooperate with regulators, courts and law enforcement. We may use automated filters for spam and malware, but decisions that significantly affect a member are reviewed by a person.`,
          'Please do not abuse the report function. False or malicious reports may lead to restrictions.',
        ],
      },
      {
        heading: '12. Intellectual property',
        paragraphs: [
          'The HobbyShare name, logo, website, software, design and content we create are owned by us or our licensors and are protected by intellectual property law. You may use the service only as these terms allow. You may not copy, modify, distribute, sell, reverse engineer or create derivative works, except for your own personal, non-commercial use of listings or where the law expressly permits it.',
          `If you believe content infringes your rights, email ${CONTACT_EMAIL} with details and supporting evidence. We may remove the content and notify the member who uploaded it.`,
        ],
      },
      {
        heading: '13. Availability and changes to the service',
        paragraphs: [
          'HobbyShare is free and provided on an “as available” basis. We do not guarantee uninterrupted or error-free operation, that a listing will be available, or that a member will respond. Maintenance, third-party outages and technical limits may cause downtime.',
          'Some pages may show third-party advertisements, including Google AdSense. Advertisements are selected and served by the provider, not by us, and we do not endorse the advertised products or services. Ads do not influence listing order, reviews or moderation decisions. Where advertising is enabled, Google’s certified consent message lets you accept or reject advertising cookies, and you can change that choice later through “Privacy settings” in the footer.',
          'We may change, suspend or discontinue features and may set reasonable technical limits. Where practicable, we give notice of material changes that affect active bookings.',
        ],
      },
      {
        heading: '14. Our liability',
        paragraphs: [
          'Nothing in these terms excludes or limits our liability for death or personal injury caused by our negligence, fraud, intentional misconduct, gross negligence, or any liability that cannot be limited by law. Nothing in these terms affects your mandatory consumer rights.',
          'To the fullest extent permitted by law, HobbyShare is not liable for: the conduct of members; the quality, safety, legality, condition or availability of items; damage, theft, loss, injury or accidents during a rental; cancellations, no-shows or late returns; payment or deposit disputes; content posted by members; or third-party services and links.',
          'For other direct loss caused by our breach of these terms, our total liability is limited to €100 per member in any 12-month period, or the fees you paid to us in that period if that amount is higher. We are not liable for indirect or consequential loss, lost profits, lost opportunity, loss of reputation or loss of data.',
          'You are liable to other members for your own breaches, damage and losses. If you are a consumer, this section applies only to the extent permitted by mandatory law.',
        ],
      },
      {
        heading: '15. Business users',
        paragraphs: [
          'If you rent out or use HobbyShare in the course of a business, you confirm that you have authority to bind that business. You must comply with all applicable business, consumer, advertising, tax and safety rules, provide the pre-contract information the law requires, and maintain appropriate insurance.',
          'Business users indemnify HobbyShare against third-party claims, losses and reasonable legal costs arising from their listings, content, rentals or breach of these terms, except to the extent caused by our negligence or wilful misconduct. Consumer members are liable only to the extent permitted by law.',
        ],
      },
      {
        heading: '16. Suspension and closure',
        paragraphs: [
          'You may stop using HobbyShare at any time and ask us to close your account. We may suspend or close an account, remove content or cancel pending requests if you materially or repeatedly breach these terms, if we are required to do so by law or a court, or if there is a serious safety, fraud or security risk. We give notice and reasons, except where immediate action is necessary to prevent harm or comply with the law.',
          'On closure, accepted bookings may be completed or cancelled and we will inform the other member. Content may be removed. We keep data as described in the privacy policy. Sections that by their nature should survive, including liability, intellectual property, disputes and general provisions, continue to apply.',
        ],
      },
      {
        heading: '17. Changes to these terms',
        paragraphs: [
          'We may update these terms to reflect changes in law, our features or how we operate. For material changes, we notify you by email or in-app at least 15 days before the new terms take effect, unless the law or a safety issue requires a shorter period. If you do not agree, stop using HobbyShare and close your account before the effective date. Continued use after that date means you accept the updated terms.',
          'Changes do not affect rights or obligations for bookings accepted before the change, unless the law requires otherwise. The date at the top of this page shows the last update. Previous versions are available on request.',
        ],
      },
      {
        heading: '18. Complaints, applicable law and disputes',
        paragraphs: [
          `If you have a complaint, contact ${CONTACT_EMAIL} first with the details. We aim to acknowledge it within 5 business days and to resolve it within 30 days. Many issues can be solved quickly this way.`,
          'These terms are governed by the laws of the Netherlands. If you are a consumer, you keep the protection of the mandatory rules of the country where you live, and you may bring a claim in the courts of your country of residence. Otherwise, disputes are subject to the courts of Amsterdam, the Netherlands.',
          'We are not currently affiliated with an alternative dispute resolution (ADR) body. Consumers in the EU can seek free advice from the European Consumer Centre in their country. Consumers in the Netherlands can contact ACM ConsuWijzer. These services can help but do not decide your case. Nothing prevents you from reporting a breach of consumer law to a regulator.',
        ],
      },
      {
        heading: '19. General',
        paragraphs: ['These general provisions apply to these terms:'],
        bullets: [
          'If a provision is invalid or unenforceable, the rest remains in force and the invalid provision is replaced by a valid one that comes closest to its purpose.',
          'If we do not enforce a provision once, that is not a waiver of our right to enforce it later.',
          'You may not assign or transfer your rights or obligations without our written consent. We may assign them to an affiliate or successor, with notice to you.',
          'We are not liable for delay or failure caused by events beyond our reasonable control, such as natural disasters, network failures, strikes or government action.',
          'Notices to you may be sent by email or in-app. Notices to us must be sent to the contact address above.',
          'These terms, the privacy policy, the cookie policy and the details of a booking form the entire agreement between you and us.',
          'Headings are for convenience only. “Including” means “including without limitation”.',
          'The English version of these terms prevails. Any translation is provided for information only.',
        ],
      },
      {
        heading: '20. Contact',
        paragraphs: [
          `HobbyShare — email ${CONTACT_EMAIL}. For privacy requests, see the privacy policy. For moderation appeals, include the reference from the statement of reasons so we can find your case quickly.`,
        ],
      },
    ],
  },
  '/privacy': {
    eyebrow: 'Legal',
    title: 'Privacy policy',
    updated: UPDATED,
    intro:
      'This policy explains what personal data HobbyShare collects, why we use it, who we share it with, how long we keep it and the rights you have under the EU General Data Protection Regulation (GDPR). We keep the service simple, do not sell your data, and show third-party ads only where advertising is enabled and subject to your consent choices.',
    sections: [
      {
        heading: '1. Who is responsible for your data',
        paragraphs: [
          `HobbyShare, established in the Netherlands, is the controller of personal data processed through HobbyShare and related services. You can reach us at ${CONTACT_EMAIL}. Our postal address is available on request.`,
          'We have not appointed a Data Protection Officer because we do not carry out large-scale systematic monitoring or large-scale processing of special categories of data. Privacy questions and requests go to the contact address above.',
          'This policy applies to visitors, members, owners and renters. It does not cover third-party websites or services that we do not control.',
        ],
      },
      {
        heading: '2. What data we collect',
        paragraphs: ['We collect the following categories of data:'],
        bullets: [
          'Account and profile: your name, email address, hashed password, optional phone number, city and country, profile photo, bio, preferred display currency, email notification setting, role and admin permissions, and account timestamps.',
          'Listings: title, description, category, condition, daily price and currency, photos, location, availability window and blocked dates.',
          'Bookings and activity: rental dates (counted inclusively), number of days, total price and currency, booking status, the other member, related messages, reviews and favourites.',
          'Messages and notifications: the content you send, sender and recipient, timestamps, read status and links.',
          'Reports and moderation: the reported listing, profile or review, the reason and description you provide, evidence, resolution notes and the decision.',
          'Email delivery: recipient address and name, subject, delivery status, email provider, provider message id, error details and timestamps.',
          'Technical and security data: IP address, browser and user-agent information, requested pages, timestamps, error events and security events in server logs.',
          'Advertising data (only where advertising is enabled and subject to your consent choices): Google may process your IP address, device and browser information, approximate location, the page you are viewing and your interactions with an ad. See section 4 and the cookie policy.',
          'Communications with us: emails, support requests, complaints and appeals, including any attachments you send.',
        ],
        paragraphsAfter: [
          'We do not collect payment card numbers, bank credentials or payment account details because HobbyShare does not process payments. Never send such details through the platform.',
          'Please do not post identity documents, health data, precise home addresses or other sensitive information in public fields or messages. If you include such information in free-text content, you do so voluntarily; we may remove it and process it only as part of that content.',
        ],
      },
      {
        heading: '3. Why we use your data and our legal bases',
        paragraphs: ['We use personal data only when we have a legal basis under Article 6 GDPR:'],
        bullets: [
          'To create and manage your account, publish listings, process booking requests, enable messaging, reviews and notifications — performance of our contract with you (Article 6(1)(b)).',
          'To send transactional notifications by email, which you can turn off in your profile settings — performance of our contract and our legitimate interest in keeping members informed.',
          'To operate, maintain and troubleshoot the service, secure it, prevent fraud and abuse, enforce our terms and moderate content — our legitimate interests (Article 6(1)(f)).',
          'To comply with legal obligations, respond to authorities and courts, and keep required records — legal obligation (Article 6(1)(c)).',
          'To establish, exercise or defend legal claims — our legitimate interests.',
          'To understand aggregate usage and improve the service — our legitimate interests, using aggregated information rather than internal advertising profiles.',
          'To show third-party advertisements on listing pages when advertising is enabled and subject to your consent choices — your consent (Article 6(1)(a)), collected through Google’s certified consent message for EEA and UK visitors.',
          'To provide optional features or send marketing where the law requires consent — your consent (Article 6(1)(a)), which you can withdraw at any time.',
        ],
        paragraphsAfter: [
          'We do not sell personal data, build advertising profiles or make automated decisions that have legal or similarly significant effects on you. Third-party ads are served by Google only in line with your consent choices; we do not send your name, email address or phone number to Google for advertising. Where we rely on legitimate interests, we balance those interests against your rights and you can object as explained in section 8.',
          'We do not use your data for unrelated purposes without a legal basis. If we want to use data for a new purpose, we will tell you first and, where required, ask for consent.',
        ],
      },
      {
        heading: '4. Who we share data with',
        paragraphs: ['We share personal data only where necessary:'],
        bullets: [
          'Other members: your public profile shows your name, photo, city, country, bio, listings, reviews and the date you joined. A booking counterpart sees your name, photo, city, country and the rental details. We do not publish your email address or phone number; contact happens through platform messages.',
          'Authorised HobbyShare administrators: the owner and administrators whose role requires it can access account, listing, booking, message, report and email-delivery data when needed for support, moderation, security or legal compliance. Access is role-based and logged by our systems where applicable.',
          'Hosting: Render hosts the website and API, processes requests and keeps server logs. Render is based in the United States and acts under a data processing agreement with appropriate safeguards.',
          'Database: MongoDB Atlas stores account, listing, booking and message data under a data processing agreement, with access restricted to authorised administrators.',
          'Images: Cloudinary hosts listing photos and avatars and delivers them through its CDN. Cloudinary receives the image you upload and, when the image is displayed, your IP address and user-agent information. It acts under a data processing agreement.',
          'Email delivery: Google’s Gmail API sends notification, email-verification and password-reset emails and processes the recipient address, name and message content under Google Cloud’s data processing terms. Google may process data outside the EEA.',
          'Advertising: where advertising is enabled, Google AdSense (Google Ireland Limited and Google LLC) serves ads on listing pages and may process your IP address, device and browser information, approximate location, the page URL and your interactions with ads under Google’s terms. For EEA and UK visitors, Google’s certified consent message collects your advertising consent before advertising cookies are used. We do not pass your name, email address or phone number to Google for advertising.',
          'Professional advisers, auditors and insurers where necessary, under confidentiality obligations.',
          'Authorities, courts and regulators where required by law, or where necessary to protect our rights, safety or the rights of others.',
          'A successor in a merger, acquisition or transfer of the service, subject to this policy and prior notice.',
        ],
        paragraphsAfter: [
          'We do not sell or rent personal data and do not share it with data brokers. The only advertising provider is Google AdSense, and it receives data only in line with your consent choices. Our other providers act on our instructions and must protect the data they process.',
          'Some pages load images from Unsplash and illustrative avatars from randomuser.me. Those providers receive your IP address and user-agent information and apply their own privacy policies. We do not control them.',
          'Listing photos and avatars are stored by Cloudinary. Basemap tiles come from the OpenStreetMap tile servers, with Esri as a fallback when those are unavailable; your browser requests tiles directly from those providers, which receive your IP address and user-agent information under their policies. When a listing city is not in our local table, the city and country are sent to the OpenStreetMap Nominatim service to obtain approximate coordinates; no account details are included.',
        ],
      },
      {
        heading: '5. International transfers',
        paragraphs: [
          'We are established in the European Economic Area. Some of our providers, including Render, Google, MongoDB and Cloudinary, may process data in the United States or other countries outside the EEA.',
          'Where data is transferred outside the EEA, we rely on the European Commission’s Standard Contractual Clauses and additional safeguards, and where applicable on the EU–US Data Privacy Framework for certified providers. You can ask us for a copy of the relevant safeguards at the contact address above.',
        ],
      },
      {
        heading: '6. How long we keep data',
        paragraphs: ['We keep personal data only as long as we need it:'],
        bullets: [
          'Account, profile, listing, booking, message, review, favourite and notification data: while your account is active. After a verified deletion request, we delete or anonymise it within 30 days, unless we need it for a legal claim or a legal obligation.',
          'Reports and moderation records: up to 2 years after the case is resolved, to prevent repeat abuse and to defend legal claims.',
          'Email delivery logs: 90 days.',
          'Email-verification and password-reset tokens: only a SHA-256 hash is stored; verification tokens expire after 24 hours and reset tokens after one hour, and both are deleted when used.',
          'Server and security logs: generally up to 30 days. Our hosting provider may keep its own logs under its policies.',
          'Backups: up to 30 days after deletion.',
          'Records we must keep by law, such as tax or accounting records: for the period the law requires, which can be up to 7 years where applicable.',
          'Aggregated or anonymised information that can no longer identify you: kept indefinitely for statistics and service improvement.',
        ],
        paragraphsAfter: [
          'When a retention period ends, we delete or anonymise the data. Deletion from backups may take a little longer, and we may keep data where there is a legal hold or an active dispute.',
          'Advertising data processed by Google is retained under Google’s own retention policies. Your advertising consent choice is managed by Google’s consent tooling and can be changed at any time.',
        ],
      },
      {
        heading: '7. How we protect your data',
        paragraphs: [
          'We use HTTPS/TLS for data in transit, bcrypt hashing for passwords, an httpOnly SameSite session cookie, signed session tokens, role-based access controls, least-privilege access for administrators, rate limiting and the security measures of our hosting and database providers.',
          'No system is completely secure. Use a strong, unique password, keep it private, log out on shared devices, and tell us immediately if you suspect unauthorised access to your account.',
          'If a personal data breach is likely to put your rights and freedoms at risk, we notify the Dutch Data Protection Authority within 72 hours where required and inform affected members without undue delay, explaining what happened and what you can do.',
        ],
      },
      {
        heading: '8. Your rights',
        paragraphs: ['Under the GDPR you have the right to:'],
        bullets: [
          'access your personal data and receive information about how we process it;',
          'rectify inaccurate or incomplete data;',
          'erase your data (the right to be forgotten), subject to legal obligations and legal claims;',
          'restrict processing while a dispute is being checked;',
          'data portability: receive a structured, machine-readable copy of the data you provided, or have it transmitted where technically feasible;',
          'object to processing based on our legitimate interests, including direct marketing (we do not send marketing emails);',
          'withdraw consent at any time, without affecting processing that already took place; where advertising is enabled, you can withdraw advertising consent through “Privacy settings” in the footer or Google’s consent message;',
          'not be subject to a decision based solely on automated processing that has legal or similarly significant effects (we do not make such decisions);',
          'lodge a complaint with a supervisory authority.',
        ],
        paragraphsAfter: [
          `To exercise a right, email ${CONTACT_EMAIL} from your account address and tell us which right you want to use and what it concerns. We may ask you to verify your identity. We respond within one month, and may extend that by two months for complex requests with notice. Exercising your rights is free unless a request is manifestly unfounded or excessive.`,
          'You can complain to the Dutch Data Protection Authority (Autoriteit Persoonsgegevens), PO Box 93374, 2509 AJ The Hague, Netherlands, at autoriteitpersoonsgegevens.nl, or to the supervisory authority in your country of residence. We would appreciate the chance to resolve the issue first.',
        ],
      },
      {
        heading: '9. Children',
        paragraphs: [
          'HobbyShare is for people aged 18 and over. We do not knowingly collect personal data from children. If you believe a minor has created an account, email us and we will delete the account and its data promptly. If you are under 18, please do not use HobbyShare.',
        ],
      },
      {
        heading: '10. Cookies and local storage',
        paragraphs: [
          'We use one essential cookie to keep you signed in and browser local storage for your display currency. Where advertising is enabled, Google AdSense may set advertising cookies on listing pages, subject to the choices you make in Google’s certified consent message. The cookie policy explains what is stored and how to change your choice.',
        ],
      },
      {
        heading: '11. Changes to this policy',
        paragraphs: [
          'We may update this policy to reflect changes in law, our providers or our features. For material changes, we notify you by email or in-app before the new policy takes effect. The date at the top of this page shows the last update, and previous versions are available on request.',
          'Where the law requires consent for a new use of your data, we ask for it separately and you can refuse or withdraw it.',
        ],
      },
      {
        heading: '12. Contact',
        paragraphs: [
          `Privacy questions and requests: ${CONTACT_EMAIL}. We aim to respond within one month. For security concerns, use the same address with “Security” in the subject line.`,
        ],
      },
    ],
  },
  '/cookies': {
    eyebrow: 'Legal',
    title: 'Cookie policy',
    updated: UPDATED,
    intro:
      'HobbyShare keeps cookies to a minimum. We use one essential first-party cookie to keep you signed in and local storage for your currency. Where advertising is enabled, Google AdSense may set advertising cookies on listing pages, subject to your consent choices.',
    sections: [
      {
        heading: '1. What cookies and local storage are',
        paragraphs: [
          'Cookies are small files that a website stores in your browser. Local storage is similar, but it keeps data in your browser without sending it with every request. We use both to run HobbyShare and, where advertising is enabled, to show ads in line with your consent choices.',
        ],
      },
      {
        heading: '2. The essential cookie we use',
        paragraphs: ['HobbyShare sets a single first-party cookie:'],
        bullets: [
          'hs_token — a signed session token that keeps you logged in. It is httpOnly (not readable by JavaScript), SameSite=Lax, Secure on HTTPS, and expires after 7 days or when you log out. It is strictly necessary to provide the service.',
        ],
        paragraphsAfter: [
          'Because this cookie is strictly necessary, it is set without asking for consent. If you block it, you cannot log in or use your account.',
        ],
      },
      {
        heading: '3. Local storage',
        paragraphs: ['We store this preference on your device:'],
        bullets: [
          'hs_currency — your chosen display currency. The app reads it to show prices in that currency. It stays on your device until you clear it and is not shared with third parties.',
        ],
        paragraphsAfter: [
          'This preference is stored because you chose a display currency. No other local-storage keys are used.',
        ],
      },
      {
        heading: '4. Advertising cookies and consent',
        paragraphs: [
          'On listing detail pages, where advertising is enabled, we load Google AdSense. For visitors in the EEA and UK, Google shows a certified consent message before using advertising cookies or personalized advertising. Google may process your IP address, device and browser information, approximate location, the page URL and your interactions with ads to serve and measure them. We do not control Google’s cookies.',
          'You can accept, reject or customise advertising cookies in Google’s consent message. Your choice is remembered by Google’s consent tooling. To change it later, use “Privacy settings” in the footer where available, or the privacy settings link in Google’s message. If you do not consent, Google does not use advertising cookies or personalized advertising for you; ads may be limited or not shown.',
          'Google and its partners may use advertising cookies to show ads based on your visits to this and other websites. You can also opt out of personalized advertising in Google Ads Settings at adssettings.google.com, or manage cookies in your browser. Opting out may make ads non-personalized rather than removing them.',
          'We do not use Google Analytics, social plugins, affiliate trackers or browser fingerprinting.',
        ],
      },
      {
        heading: '5. Other third-party content',
        paragraphs: [
          'Some pages load photos from Unsplash, illustrative avatars from randomuser.me and map tiles from OpenStreetMap or, as a fallback, Esri. Those requests go to the providers’ servers, which receive your IP address and user-agent information and may set their own cookies under their policies. We do not control those cookies. If you prefer, block third-party images and map tiles in your browser; the rest of the site still works.',
        ],
      },
      {
        heading: '6. Managing cookies and local storage',
        paragraphs: [
          'You can view, delete and block cookies and clear local storage in your browser settings. Clearing hs_token logs you out. Clearing hs_currency resets your display currency to EUR. Blocking the essential cookie prevents login.',
          'Use “Privacy settings” in the footer (shown when advertising is enabled) or the privacy settings link in Google’s consent message to change your advertising choice at any time. To remove cookies Google may already have set, clear them in your browser or use Google Ads Settings.',
        ],
      },
      {
        heading: '7. Changes and contact',
        paragraphs: [
          `We will update this policy if our use of cookies changes, and we will notify you of material changes and ask for consent again where required. Questions about cookies or privacy: ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
};

export default function Legal() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] || CONTENT['/terms'];

  useSeo({
    title: `${content.title} · HobbyShare`,
    description:
      pathname === '/terms'
        ? 'The rules for renting and listing gear on HobbyShare.'
        : pathname === '/privacy'
          ? 'How HobbyShare collects, uses and protects your personal data.'
          : 'The cookies and similar technologies used by HobbyShare.',
  });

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

        <div className="mt-6 flex flex-wrap gap-2">
          {LEGAL_LINKS.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className={`rounded-full px-3.5 py-2 text-xs font-medium transition ${
                pathname === item.to
                  ? 'bg-ink text-bone'
                  : 'border border-line bg-surface text-muted hover:text-ink'
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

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
              {section.paragraphsAfter?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
            </section>
          ))}
        </div>

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-6">
          <p className="text-xs leading-6 text-muted">
            Questions about these policies? Email{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-ink underline underline-offset-2"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <Link to="/explore" className={buttonClass('dark', 'sm')}>
            Explore gear
          </Link>
        </div>
      </div>
    </div>
  );
}
