import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight, FileText } from 'lucide-react';
import { buttonClass } from '../components/ui/Button.jsx';
import { CONTACT_EMAIL } from '../lib/constants.js';
import { useSeo } from '../lib/seo.js';

const UPDATED = 'December 15, 2026';

const LEGAL_LINKS = [
  { to: '/terms', label: 'Terms of Service' },
  { to: '/privacy', label: 'Privacy Policy' },
  { to: '/cookies', label: 'Cookie Policy' },
];

const CONTENT = {
  '/terms': {
    eyebrow: 'Legal Information',
    title: 'Terms of Service',
    updated: UPDATED,
    intro:
      'These terms govern your use of HobbyShare, a marketplace for renting and listing recreational equipment between individuals. HobbyShare is an individual project operated from Europe, and is not yet registered as a company. By creating an account, posting a listing, or requesting a rental, you agree to these terms. If you do not agree, do not use the site.',
    sections: [
      {
        heading: '1. Who we are and how to contact us',
        paragraphs: [
          'HobbyShare (“HobbyShare”, “we”, “our”) is an individual project operated from Europe. These terms apply to anyone who visits the site, creates an account, posts a listing, or requests a rental.',
          `You can contact us at ${CONTACT_EMAIL} for any questions about the terms, complaints, disputes regarding a moderation decision, or legal notices. The postal address is available upon request. We communicate in English.`,
          'If you are a consumer, you retain all the mandatory rights granted to you by the law of your country of residence in Europe. If you rent equipment as part of a commercial activity, you are a professional user and section 15 also applies.',
        ],
      },
      {
        heading: '2. What HobbyShare is — and what it is not',
        paragraphs: [
          '“The owner” lists equipment. “The renter” requests it. “The member” can be either an owner or a renter.',
          'HobbyShare is a hosting platform. We provide the site, accounts, listings, messaging, rental requests, reviews, and notifications. We are neither the owner, nor the renter, nor the seller, nor the insurer, nor the payment service provider, nor the carrier, nor the agent of a member. We never take possession of the equipment, do not inspect it, do not set its price, and do not guarantee that it is available, safe, or lawful.',
          'The rental contract is formed directly between the owner and the renter when the owner accepts the request. HobbyShare is not a party to this contract and does not intervene in or execute it.',
          'HobbyShare does not process payments. The prices displayed in the listings are set by the owners and are indicative. The owner and the renter directly agree on the terms and timing of payment, the deposit, and the handover. Never transmit bank details, banking data, or one-time codes to anyone via HobbyShare.',
        ],
      },
      {
        heading: '3. Eligibility and account',
        paragraphs: [
          'You must be at least 18 years old and legally capable of entering into contracts to use HobbyShare.',
          'You are responsible for your account information and its update. The account is personal: do not create an account for someone else, do not impersonate someone else, and do not open additional accounts to bypass moderation.',
          'Keep your password confidential. You are responsible for the activity carried out on your account until you report a breach to us. Contact us immediately if you suspect unauthorized access.',
          'We may ask you to verify your email address or provide other information. We do not generally verify the identity, ownership, insurance, or criminal record of members; conduct your own checks before handover.',
          'You can close your account at any time by contacting us. We may suspend or close an account in accordance with section 16.',
        ],
      },
      {
        heading: '4. Listings posted by owners',
        paragraphs: [
          'Owners are solely responsible for their listings. By posting a listing, you certify that:',
        ],
        bullets: [
          'you are the owner of the equipment or have the owner’s permission to rent it;',
          'the description, photos, condition, location, price, currency, and availability are accurate and up to date;',
          'the equipment is safe, clean, complete, and in the described condition;',
          'you comply with all applicable laws, licenses, insurance, registrations, taxes, and safety rules for the rental;',
          'you honor accepted reservations and update your availability calendar.',
        ],
        paragraphsAfter: [
          'You may not list prohibited, stolen, counterfeit, defective, or dangerous equipment. This includes weapons, ammunition, explosives, drugs, hazardous or radioactive substances, live animals, and any property requiring a license or insurance that you do not hold.',
          'We may remove or hide any listing that violates the terms, is reported, or poses a risk to safety or legality. We will inform you why and how to contest in accordance with section 11. The removal of a listing does not entitle you to any compensation.',
        ],
      },
      {
        heading: '5. Requests, reservations, and rental contract',
        paragraphs: [
          'The renter sends a request for specific dates. The owner can accept or decline. Upon acceptance, a rental contract is formed directly between the owner and the renter, according to what has been agreed and these terms if applicable.',
          'Rental days are counted as calendar days: the handover day and the return day are both counted. An accepted reservation blocks these dates. A request conflicting with an accepted reservation cannot be accepted, and pending requests in conflict are automatically declined.',
          'Before handover, inspect the equipment and the other party’s identity, agree on the condition and return terms, and take photos if useful. Keep the reservation exchanges in the platform’s messaging for both parties to have a record.',
          'If a member cancels, damages property, returns it late, or does not return it, the other party’s rights are exercised against that member, and not against HobbyShare. We may provide information to help resolve a dispute, but we are not obliged to and do not decide who is right.',
        ],
      },
      {
        heading: '6. Handover, use, return, damage, and loss',
        paragraphs: [
          'The renter must use the equipment carefully, only for the intended use, follow the owner’s instructions, keep it safe, and return it on time and in the same condition, considering normal wear and tear.',
          'The owner must hand over the equipment in the agreed condition and provide the necessary safety instructions and accessories. If the parties wish for a deposit or insurance, they agree directly. HobbyShare does not block deposits, provide insurance, and does not compensate for damages, theft, or loss.',
          'In case of damage, loss, or theft, immediately inform the other party, notify the police if necessary, and settle compensation directly. You remain responsible for your property and any damage resulting from your use of the equipment.',
        ],
      },
      {
        heading: '7. Price, payment, money, and taxes',
        paragraphs: [
          'Owners set the prices displayed in their listings. New listings use euros (EUR); any legacy listing still marked in another currency must be repriced by its owner before it can appear in the public marketplace. The binding price is the one agreed upon between the parties.',
          'HobbyShare currently does not charge any commission, booking fee, or subscription. We may add fees in the future with at least 30 days’ notice. The new fees do not apply to reservations accepted before their entry into force. As we do not process payments, we cannot refund, cancel, or block funds.',
          'Each member is responsible for their taxes, declarations, and any license or declaration required to rent equipment. Owners acting in a commercial capacity must display their prices and provide the information required by consumer law.',
        ],
      },
      {
        heading: '8. Cancellation and no-show',
        paragraphs: [
          'Either party can cancel an accepted reservation from their dashboard. The other party is automatically notified. Cancel as early as possible to allow the other party to make arrangements.',
          'If the owner cancels, the renter’s rights against them are governed by the contract and the law. HobbyShare is not liable for compensation for a canceled rental, travel, missed opportunity, or replacement rental. Repeated cancellations, no-shows, and late returns may result in restrictions in accordance with section 16.',
          'If you are a consumer, European consumer-protection law may grant you mandatory rights regarding distance consumer contracts. These rights concern the rental contract between members. Professional owners must provide the required legal information and comply with any applicable exceptions. HobbyShare is not the merchant and does not receive payments.',
        ],
      },
      {
        heading: '9. Reviews and content',
        paragraphs: [
          'Only the renter who has completed a rental can leave a review, once per rental. Reviews must be sincere, based on your experience, and contain no personal data, threats, hate speech, spam, or illegal content. Do not offer or accept money or compensation in exchange for a review.',
          'You retain ownership of the content you upload. You grant us a non-exclusive, worldwide, royalty-free license to store, copy, display, resize, and make available this content as needed for the operation of HobbyShare, including to display listings and reviews to members. The license ends when you delete the content, except for backups and content shared by other members.',
          'We may remove any content that violates the terms or the law and inform you why. You can contest in accordance with section 11. If you send us feedback, we may use it without obligation or compensation.',
        ],
      },
      {
        heading: '10. Prohibited goods and behavior',
        paragraphs: ['Do not use HobbyShare to:'],
        bullets: [
          'publish or rent illegal, stolen, counterfeit, defective, or dangerous goods;',
          'publish weapons, ammunition, explosives, drugs, hazardous or radioactive substances, live animals, or any property requiring a license or insurance that you do not hold;',
          'publish false, misleading, or fraudulent listings, or impersonate the identity of a person or institution;',
          'harass, threaten, stalk, defame, discriminate, or publish private information about others;',
          'send spam, chain messages, unsolicited advertising, or malware;',
          'scrape, crawl, overload the server, probe, or bypass security, or use bots without our written permission;',
          'manipulate reviews, bookings, reports, or rankings;',
          'use the platform for transactions aimed at escaping security or moderation, or for any illegal purpose;',
          'infringe intellectual property rights, privacy, or other rights.',
        ],
        paragraphsAfter: [
          'We may investigate, remove content, restrict accounts, and report potential violations to the authorities. We may retain and disclose data when required by law.',
        ],
      },
      {
        heading: '11. Moderation, reporting, and disputes',
        paragraphs: [
          'Every listing, profile, and review can be reported. Reports are reviewed by a person within a reasonable time, depending on the severity, urgency, and our legal obligations. You can report any content that you believe is illegal or contrary to the terms.',
          'When we hide or remove content, or restrict an account, we send a statement of reasons: what we did, why, what condition or law applies, and how to contest. To contest, reply to this email or write to the above address with your account email, the content link, and your explanation. A person reviews the contestation; we aim to respond within 14 days. We may restore, confirm, or modify the decision.',
          `Our contact point for members and authorities is ${CONTACT_EMAIL}. We communicate in Arabic and French and cooperate with agencies, courts, and authorities. We may use automatic filters against spam and malware, but decisions significantly affecting a member are reviewed by a person.`,
          'Do not abuse the reporting button. False or malicious reports may result in restrictions.',
        ],
      },
      {
        heading: '12. Intellectual property',
        paragraphs: [
          'The name HobbyShare, the logo, the site, the software, the design, and the content we create are our property or that of our licensors and are protected by intellectual property law. You may use the service only in accordance with these terms. You may not copy, modify, distribute, sell, reverse engineer, or create derivative works, except for personal non-commercial use of the listings or where the law expressly permits.',
          `If you believe that content infringes your rights, send an email to ${CONTACT_EMAIL} with the details and evidence. We may remove the content and inform the member who uploaded it.`,
        ],
      },
      {
        heading: '13. Availability, changes, and advertising',
        paragraphs: [
          'HobbyShare is free and provided "as is". We do not guarantee an uninterrupted or error-free service, nor that a listing will be available, nor that a member will respond. Maintenance, supplier outages, and technical limits may interrupt the service.',
          'Some pages may display third-party advertising, including Google AdSense, only for visitors located in supported European countries. Visitors located outside those countries do not receive any advertising or AdSense library. The advertising is chosen and delivered by the provider, not by us, and we do not endorse the advertised products or services. It does not influence the ranking of listings, reviews, or moderation decisions.',
          'We may modify, suspend, or remove features and set reasonable technical limits. When useful, we inform you of significant changes affecting ongoing reservations.',
        ],
      },
      {
        heading: '14. Liability',
        paragraphs: [
          'No provision of these terms excludes or limits our liability in case of death or personal injury caused by our negligence, in case of fraud, intentional misconduct, gross negligence, or any liability that the law does not allow to be limited. No provision affects your mandatory consumer rights.',
          'To the extent permitted by law, HobbyShare is not liable: for the behavior of members; for the quality, safety, legality, condition, or availability of the equipment; for damages, theft, loss, injury, or accidents during the rental; for cancellations, no-shows, or late returns; for payment or deposit disputes; for content published by members; or for third-party services and links.',
          'For any other direct loss caused by our breach of these terms, our total liability is limited to 100 euros per member for any 12-month period, or the amount of fees you have paid us during that period if higher. We are not liable for indirect or consequential losses, lost profits, lost opportunities, reputational damage, or data loss.',
          'You are responsible to other members for your breaches, damages, and losses. If you are a consumer, this section only applies to the extent permitted by mandatory law.',
        ],
      },
      {
        heading: '15. Professional users',
        paragraphs: [
          'If you rent or use HobbyShare as part of a commercial activity, you certify that you are authorized to engage in this activity. You must comply with all applicable rules regarding activity, consumption, advertising, taxation, and safety, provide the pre-contractual information required by law, and maintain adequate insurance.',
          'Professional users indemnify HobbyShare against third-party claims, losses, and reasonable legal fees resulting from their listings, content, rentals, or breaches of these terms, except to the extent that they result from our negligence or intentional misconduct. Consumer members are only liable to the extent permitted by law.',
        ],
      },
      {
        heading: '16. Account suspension and closure',
        paragraphs: [
          'You can stop using HobbyShare at any time and request us to close your account. We may suspend or close an account, remove content, or cancel pending requests if you seriously or repeatedly breach these terms, if the law or a court requires us to do so, or in case of serious risk to safety, fraud, or compromise. We notify and provide reasons, unless immediate action is necessary to prevent harm or comply with the law.',
          'Upon closure, accepted reservations may be continued or canceled, and the other party is informed. Content may be deleted. We retain data in accordance with the privacy policy. The clauses that by their nature should survive, including liability, intellectual property, disputes, and general provisions, remain in effect.',
        ],
      },
      {
        heading: '17. Changes to the terms',
        paragraphs: [
          'We may modify these terms to reflect legal developments, features, or our service. For significant changes, we inform you by email or in the app at least 15 days before they take effect, unless the law or a security imperative requires a shorter notice. If you do not agree, stop using HobbyShare and close your account before the effective date. Continued use after this date constitutes acceptance of the modified terms.',
          'The changes do not affect the rights and obligations related to reservations accepted before the change, unless the law provides otherwise. The date at the top of the page indicates the last update. Previous versions are available upon request.',
        ],
      },
      {
        heading: '18. Complaints, applicable law, and courts',
        paragraphs: [
          `In case of complaint, contact us first at ${CONTACT_EMAIL} with the details. We aim to acknowledge receipt within 5 working days and resolve within 30 days. Many issues are resolved quickly this way.`,
          'These terms are governed by the law of the European country where the operator is based. If you are a consumer, you retain the protection granted to you by the mandatory rules of your country of residence and may bring proceedings in the courts allowed by law. Otherwise, disputes are subject to the competent courts of that country.',
          'We are not currently affiliated with any alternative dispute resolution body. The consumer may seek advice from the competent bodies or the regional directorate of commerce. These services may assist but do not decide your case. Nothing prevents reporting a violation of consumer law to a competent authority.',
        ],
      },
      {
        heading: '19. General provisions',
        paragraphs: ['The following general provisions apply to the terms:'],
        bullets: [
          'If a clause is null or unenforceable, the rest remains in effect and the null clause is replaced by a valid clause close to its purpose.',
          'The failure to enforce a clause once does not constitute a waiver of our right to enforce it later.',
          'You may not assign or transfer your rights and obligations without our written consent. We may assign them to an affiliate or a successor with notice.',
          'We are not liable for a delay or failure caused by events beyond our reasonable control, such as natural disasters, network outages, strikes, or government decisions.',
          'Notifications to you may be sent by email or in the app. Notifications to us must be sent to the above address.',
          'These terms, the privacy policy, the cookie policy, and the reservation details constitute the entire agreement between you and us.',
          'Headings are for reference only. “Including” means “including without limitation”.',
          'The French version of these terms prevails. Any translation is provided for informational purposes.',
        ],
      },
      {
        heading: '20. Contact',
        paragraphs: [
          `HobbyShare — email ${CONTACT_EMAIL}. For privacy-related requests, see the privacy policy. For moderation disputes, provide the reference number of the statement of reasons so we can quickly locate your file.`,
        ],
      },
    ],
  },
  '/privacy': {
    eyebrow: 'Legal Information',
    title: 'Privacy Policy',
    updated: UPDATED,
    intro:
      'This policy explains what personal data HobbyShare collects, why we use it, with whom we share it, how long we keep it, and what your rights are under the General Data Protection Regulation (GDPR) and applicable European and national data-protection laws. We keep the service simple, do not sell your data, and third-party advertising, when activated, is only displayed to visitors located in supported European countries.',
    sections: [
      {
        heading: '1. Who is responsible for your data',
        paragraphs: [
          `HobbyShare, an individual project operated from Europe, is responsible for the personal data processed via HobbyShare and the associated services. You can contact us at ${CONTACT_EMAIL}. The postal address is available upon request.`,
          'We have not designated a data protection officer, as we do not carry out large-scale systematic monitoring or large-scale processing of special categories of data. Questions and requests regarding privacy are addressed to the above address.',
          'This policy applies to visitors, members, owners, and renters. It does not cover third-party sites or services that we do not control.',
        ],
      },
      {
        heading: '2. What data we collect',
        paragraphs: ['We collect the following categories of data:'],
        bullets: [
          'Account and profile: name, email, encrypted password, optional phone number, city and country, profile picture, biography, preferred display currency, email notification settings, role and admin permissions, account dates.',
          'Listings: title, description, category, condition, price per day and currency, photos, location, availability period, and blocked dates.',
          'Reservations and activity: rental dates (in calendar days), number of days, total price and currency, reservation status, other party, associated messages, reviews, and favorites.',
          'Messages and notifications: content sent, sender and recipient, dates, read status, and links.',
          'Reports and moderation: reported listing, profile, or review, reason and description provided, evidence, resolution notes, and decision.',
          'Email delivery: recipient address and name, subject, delivery status, email provider, provider message ID, error details, and dates.',
          'Technical and security data: IP address, browser and user agent information, requested pages, dates, error and security events in the server logs.',
          'Advertising data (only for visitors located in supported European countries when advertising is activated): Google may process your IP address, device and browser information, approximate location, page URL, and your interactions with the advertisement. See section 4 and the cookie policy.',
          'Communications with us: emails, support requests, complaints, and disputes, including any attachments sent.',
        ],
        paragraphsAfter: [
          'We do not collect payment card numbers, bank details, or payment account details, as HobbyShare does not process payments. Never transmit these details via the platform.',
          'Do not publish ID cards, health data, exact home addresses, or other sensitive information in public fields or messages. If you place this information in free content, you do so at your own risk; we may remove it and only process it as part of that content.',
          'To decide if advertising can be loaded, the server resolves the country from your IP address by locally consulting MaxMind’s GeoLite2 database (https://www.maxmind.com). The obtained country is not recorded, and the IP address is not sent to MaxMind for this verification.',
        ],
      },
      {
        heading: '3. Why we use your data and legal basis',
        paragraphs: [
          'We use personal data only when we have a legal basis under applicable European data-protection law (including the GDPR):',
        ],
        bullets: [
          'To create and manage your account, post listings, process rental requests, activate messaging, reviews, and notifications — performance of the contract with you.',
          'To send transactional notifications by email, which you can disable in your profile settings — performance of the contract and our legitimate interest in keeping members informed.',
          'To operate, maintain, improve, and secure the service, prevent fraud and abuse, enforce the terms, and moderate content — our legitimate interests.',
          'To comply with our legal obligations, respond to authorities and courts, and maintain necessary records — legal obligation.',
          'To establish, exercise, or defend rights in court — our legitimate interests.',
          'To understand aggregated usage and improve the service — our legitimate interests, based on aggregated information and not on internal advertising profiles.',
          'To display third-party advertising on listing pages, only to visitors located in supported European countries and when advertising is activated — in compliance with applicable regulations and your rights.',
          'To provide optional features or send marketing communications when the law requires consent — your consent, which you can withdraw at any time.',
        ],
        paragraphsAfter: [
          'We do not sell personal data, do not build advertising profiles, and do not make automated decisions producing legal effects or significantly affecting you. Third-party advertising is delivered by Google only to visitors located in supported European countries; we do not transmit your name, email, or phone number to Google for advertising purposes. When we rely on legitimate interests, we balance these interests against your rights, and you can object to this in accordance with section 8.',
          'We do not use your data for unrelated purposes without a legal basis. If we wish to use data for a new purpose, we will inform you beforehand and request your consent when required by law.',
        ],
      },
      {
        heading: '4. With whom we share the data',
        paragraphs: ['We share personal data only when necessary:'],
        bullets: [
          'Other members: your public profile displays your name, photo, city, country, biography, listings, reviews, and registration date. The other party to a reservation sees your name, photo, city, country, and rental details. We do not publish your email or phone number; communication is via the platform’s messaging.',
          'Authorized HobbyShare administrators: the owner and administrators whose role requires it can access account, listing, reservation, message, report, and email delivery data when necessary for assistance, moderation, security, or legal compliance. Access is role-dependent and logged in our systems where applicable.',
          'Hosting: Render hosts the site and the application programming interface (API), processes requests, and retains server logs. Render is located in the United States and acts under a data processing agreement with appropriate safeguards.',
          'Database: MongoDB Atlas stores account, listing, reservation, and message data as part of a data processing agreement, with access limited to authorized administrators.',
          'Photos: Cloudinary hosts listing photos and profile photos and delivers them via its distribution network. Cloudinary receives the uploaded image, and when displayed, the IP address and user agent information. It acts under a data processing agreement.',
          'Email delivery: Google’s Gmail API sends notification, email verification, and password reset emails and processes the recipient’s address, name, and message content according to Google Cloud’s data processing terms. Google may process data outside your country.',
          'Advertising: when advertising is activated, Google AdSense (Google Ireland Limited and Google LLC) displays ads on listing pages only to visitors located in supported European countries and may process your IP address, device and browser information, approximate location, page URL, and your interactions with the advertisement according to Google’s terms. Visitors located outside those countries do not load the AdSense library and do not receive any ads. We do not transmit your name, email, or phone number to Google for advertising purposes.',
          'Professional advisors, auditors, and insurers where applicable, under confidentiality obligations.',
          'Authorities, courts, and agencies when required by law or when necessary to protect our rights, safety, or those of others.',
          'Successors in the event of a merger, acquisition, or transfer of the service, in accordance with this policy and with prior notification.',
        ],
        paragraphsAfter: [
          'We do not sell or rent personal data and do not share it with data brokers. The only advertising provider is Google AdSense, charged only for visitors located in supported European countries. Other providers act on our instructions and must protect the data they process.',
          'Some pages load images from Unsplash and illustration photos from randomuser.me. These providers receive your IP address and user agent information and apply their own privacy policies. We do not control them.',
          'Listing and profile photos are stored by Cloudinary. Map tiles come from OpenStreetMap servers, with Esri as a fallback solution when not available; your browser requests the tiles directly from these providers, who receive your IP address and user agent information according to their policies. When a city of a listing is not in our local table, the city and country are sent to OpenStreetMap’s Nominatim service to obtain approximate coordinates; no account data is sent.',
        ],
      },
      {
        heading: '5. Transfers outside Europe',
        paragraphs: [
          'We are based in Europe. Some of our providers, including Render, Google, MongoDB, and Cloudinary, may process data in the United States or other countries outside Europe.',
          'When personal data is transferred outside Europe, we rely on appropriate safeguards under European data-protection law, such as the European Commission standard contractual clauses or an adequacy decision. You can request information about the available safeguards at the above address.',
        ],
      },
      {
        heading: '6. Data retention periods',
        paragraphs: ['We retain personal data only as long as necessary:'],
        bullets: [
          'Account, profile, listing, reservation, message, review, favorite, and notification data: as long as your account is active. After a verified deletion request, we delete or anonymize them within 30 days, unless their retention is necessary for a claim or legal obligation.',
          'Reports and moderation records: up to two years after the case is closed, to prevent recidivism and defend against potential claims.',
          'Email delivery logs: 90 days.',
          'Email verification and password reset tokens: we only store their SHA-256 hash; verification tokens expire after 24 hours and reset tokens after one hour, and both are deleted after use.',
          'Server and security logs: generally up to 30 days. The host may retain its own logs according to its policy.',
          'Backups: up to 30 days after deletion.',
          'Records that are legally required to be retained, such as tax and accounting records: for the period required by law, up to 7 years if applicable.',
          'Aggregated or anonymized information that no longer identifies you: retained indefinitely for statistics and service improvement.',
        ],
        paragraphsAfter: [
          'Upon expiration of the retention period, we delete or anonymize the data. Deletion in backups may take some time, and we may retain data in case of legal obligation or active dispute.',
          'Advertising data processed by Google is retained according to Google’s policies. You can manage your advertising preferences at any time via Google Ads settings or your browser settings.',
        ],
      },
      {
        heading: '7. How we protect your data',
        paragraphs: [
          'We use HTTPS/TLS for data in transit, bcrypt for password hashing, an httpOnly SameSite session cookie, signed session tokens, role-based access control, least privilege for administrators, request rate limiting, and the security measures of our hosts and database.',
          'No system is 100% secure. Use a strong, unique password, keep it confidential, log out from shared devices, and notify us immediately if you suspect unauthorized access to your account.',
          'In case of a personal data breach that may result in a risk to your rights and freedoms, we notify the National Data Protection Authority within 72 hours when required by law and inform the affected members without undue delay, explaining what happened and what you can do.',
        ],
      },
      {
        heading: '8. Your rights',
        paragraphs: ['Under the GDPR, you have the right to:'],
        bullets: [
          'access your personal data and obtain information about its processing;',
          'rectify inaccurate or incomplete data;',
          'erase your data, subject to legal obligations and claims;',
          'limit processing while reviewing a request;',
          'data portability: obtain a structured and machine-readable copy of the data you provided, or request its transfer when technically possible;',
          'object to processing based on our legitimate interests, including direct marketing (we do not send marketing emails);',
          'withdraw your consent at any time, without affecting the lawfulness of the processing based on consent before its withdrawal; where applicable, you can manage your advertising preferences from Google Ads settings;',
          'not be subject to a decision based solely on automated processing producing legal effects or significantly affecting you (we do not make such decisions);',
          'lodge a complaint with the National Data Protection Authority (INPDP).',
        ],
        paragraphsAfter: [
          `To exercise a right, send an email to ${CONTACT_EMAIL} from your account's address specifying the right concerned and the subject of your request. We may request verification of your identity. We respond within one month, and may extend this period by two months for complex requests with notification. Exercising your rights is free, except for manifestly unfounded or excessive requests.`,
          'You can lodge a complaint with the National Data Protection Authority (INPDP) and find its contact details on its official site. We prefer to have the opportunity to resolve the issue with you first.',
        ],
      },
      {
        heading: '9. Minors',
        paragraphs: [
          'HobbyShare is intended for persons aged 18 and over. We do not knowingly collect personal data concerning minors. If you believe that a minor has created an account, contact us and we will immediately delete the account and its data. If you are under 18, do not use HobbyShare.',
        ],
      },
      {
        heading: '10. Cookies and local storage',
        paragraphs: [
          'We use one strictly necessary cookie to keep you logged into your account and local storage in the browser for the display currency. When advertising is activated, it is only loaded for visitors located in supported European countries; Google AdSense may then place advertising cookies on the listing pages. The cookie policy explains what is stored and how to change your choice.',
        ],
      },
      {
        heading: '11. Changes to the policy',
        paragraphs: [
          'We may modify this policy to reflect legal developments, providers, or features. For significant changes, we inform you by email or in the app before the new policy takes effect. The date at the top of the page indicates the last update, and previous versions are available upon request.',
          'When the law requires consent for a new use of your data, we ask for it separately and you can refuse or withdraw it.',
        ],
      },
      {
        heading: '12. Contact',
        paragraphs: [
          `Questions and requests regarding privacy: ${CONTACT_EMAIL}. We aim to respond within a month. For security questions, use the same address with "Security" in the subject.`,
        ],
      },
    ],
  },
  '/cookies': {
    eyebrow: 'Legal Information',
    title: 'Cookie Policy',
    updated: UPDATED,
    intro:
      'HobbyShare limits cookies to the minimum. We use one strictly necessary cookie to keep you logged into your account and local storage for the display currency. When advertising is activated, it is only displayed to visitors located in supported European countries and Google AdSense may then place advertising cookies on the listing pages.',
    sections: [
      {
        heading: '1. What is a cookie and local storage?',
        paragraphs: [
          'A cookie is a small file that a site saves in your browser. Local storage is similar, but keeps data in the browser without sending it with each request. We use both to operate HobbyShare and, for visitors located in supported European countries, to display advertising when activated.',
        ],
      },
      {
        heading: '2. The necessary cookie we use',
        paragraphs: ['HobbyShare places one unique first-party cookie:'],
        bullets: [
          'hs_token — signed session token that keeps you logged into your account. httpOnly (inaccessible to JavaScript), SameSite=Lax, Secure on HTTPS, expiring after 7 days or upon logout. Strictly necessary for providing the service.',
        ],
        paragraphsAfter: [
          'This cookie being strictly necessary, it is placed without requesting consent. If blocked, you cannot log in or use your account.',
        ],
      },
      {
        heading: '3. Local storage',
        paragraphs: ['We store the following preference on your device:'],
        bullets: [
          'hs_currency — the display currency you have chosen. The app reads it to display prices in this currency. It remains on your device until you delete it and is not shared with third parties.',
        ],
        paragraphsAfter: [
          'This preference is saved because you chose the display currency. We do not use other local storage keys.',
        ],
      },
      {
        heading: '4. Advertising cookies (visitors in supported European countries)',
        paragraphs: [
          'When advertising is activated, the Google AdSense library is loaded only for visitors located in supported European countries, and ads are displayed on the listing detail pages. Where consent is required ? for example in the European Economic Area, the United Kingdom, and Switzerland ? the consent message from Google is presented before personalized advertising cookies are used. Visitors outside those countries do not load the AdSense library and do not receive any ads.',
          'For visitors located in supported European countries, Google may process your IP address, device and browser information, approximate location, page URL, and your interactions with the advertisement to deliver and measure it. We do not control Google’s cookies.',
          'Google and its partners may use advertising cookies to display ads based on your visits to this site and other sites. You can manage cookies in your browser or your advertising preferences in Google Ads settings at adssettings.google.com.',
          'We do not use Google Analytics, social widgets, affiliate trackers, or browser fingerprinting.',
        ],
      },
      {
        heading: '5. Other third-party content',
        paragraphs: [
          'Some pages load images from Unsplash, illustration photos from randomuser.me, and map tiles from OpenStreetMap or, as a fallback, Esri. These requests are sent to the providers’ servers, which receive your IP address and user agent information and may place their own cookies according to their policies. We do not control these cookies. If you wish, block third-party images and map tiles in your browser; the rest of the site continues to function.',
        ],
      },
      {
        heading: '6. How to manage cookies and local storage',
        paragraphs: [
          'You can view, delete, and block cookies and clear local storage in your browser settings. Deleting hs_token logs you out. Deleting hs_currency resets the display currency to euros (EUR). Blocking the necessary cookie prevents logging in.',
          'You can manage advertising cookies in your browser settings or via Google Ads settings. For visitors located in supported European countries, "Privacy settings" in the footer may open Google’s privacy tools when available. To delete Google cookies that may have been placed, delete them in your browser or use Google Ads settings.',
        ],
      },
      {
        heading: '7. Changes and contact',
        paragraphs: [
          `We will update this policy if our use of cookies changes, will inform you of significant changes, and will request new consent when the law requires. Questions about cookies or privacy: ${CONTACT_EMAIL}.`,
        ],
      },
    ],
  },
};

export default function Legal() {
  const { pathname } = useLocation();
  const content = CONTENT[pathname] || CONTENT['/terms'];

  useEffect(() => {
    const root = document.documentElement;
    root.lang = 'en';
    root.dir = 'ltr';
    return () => {
      root.lang = 'en';
      root.dir = 'ltr';
    };
  }, [pathname]);

  useSeo({
    title: `${content.title} · HobbyShare`,
    description:
      pathname === '/terms'
        ? 'Terms of service and rental rules on HobbyShare.'
        : pathname === '/privacy'
          ? 'How HobbyShare collects, uses, and protects your personal data.'
          : 'Cookies and similar technologies used by HobbyShare.',
  });

  return (
    <div dir="ltr" lang="en" className="container-page py-10 lg:py-14">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-xs font-medium text-muted transition hover:text-ink"
        >
          <ArrowRight size={14} className="rotate-180" /> Back to HobbyShare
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

        <p className="mt-2 text-xs text-muted">Last updated: {content.updated}</p>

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
            A question about our policies? Write to us at{' '}
            <a
              href={`mailto:${CONTACT_EMAIL}`}
              className="font-medium text-ink underline underline-offset-2"
            >
              {CONTACT_EMAIL}
            </a>
            .
          </p>
          <Link to="/explore" className={buttonClass('dark', 'sm')}>
            Explore equipment
          </Link>
        </div>
      </div>
    </div>
  );
}
