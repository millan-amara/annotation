/**
 * Single source of truth for every factual claim the site makes.
 *
 * Rule for this file: if a buyer's procurement team asked you to evidence a
 * line here, you should be able to produce a roster, an invoice, a delivery
 * log or a certificate. Anything you cannot evidence does not belong on the
 * site. Items marked CONFIRM below still need real values from you.
 */

export const COMPANY = {
  name: 'Peskaya',
  email: 'support@peskaya.com',
  linkedin: 'https://www.linkedin.com/company/peskaya',
  city: 'Nairobi',
  country: 'Kenya',
  siteUrl: 'https://www.peskaya.com',

  // From the certificate of incorporation (verified against the BRS record).
  legalName: 'Peskaya Limited',
  registrationNumber: 'PVT-XYULQD3Y',
  incorporated: '12 February 2025',
  phone: '+254 700 487 751',
  // The registered office as filed, so it matches the business register.
  address: 'Silver Apt., High Point, Juja, Kiambu County; P.O. Box 8560-00100 G.P.O. Nairobi',

  // ODPC registration. The ODPC portal declined the application in December
  // 2026 because turnover is below KES 5 million: under regulation 13 of the
  // Data Protection (Registration of Data Controllers and Data Processors)
  // Regulations, 2021, that exempts the company from MANDATORY registration
  // (not from complying with the Act). Hughes checked the Third Schedule
  // (purposes that must register at any turnover); data annotation and
  // collection is not on it. Revisit once turnover passes KES 5m,
  // and replace this with the certificate number when issued.
  dataProtectionRegistration:
    'Below the turnover threshold for mandatory registration with the ODPC; we comply with the Data Protection Act, 2019',
};

/**
 * Named intermediaries we have delivered through. Deliberately EMPTY.
 *
 * Data vendors commonly bar suppliers from naming them publicly, and the
 * aggregate track record below is a stronger credential than three logos
 * anyway. Only add a name here once you have checked that contract and can
 * point to the clause that permits it.
 */
export const DELIVERED_FOR = [];

// Examples for project enquiries. Confirm staffing for each requested locale.
export const PROJECT_LANGUAGES = [
  'Arabic', 'English', 'French', 'German', 'Hausa', 'Hindi',
  'Japanese', 'Polish', 'Portuguese', 'Spanish', 'Swahili', 'Urdu',
];

/**
 * What we tell buyers about how delivery works. These are structural facts
 * about the operating model, not performance statistics.
 */
export const OPERATING_MODEL = [
  {
    label: 'Base of operations',
    value: 'Nairobi, Kenya',
    detail: 'Registered Kenyan company, working with contributors internationally',
  },
  {
    label: 'Contributor payment',
    value: 'Handled by us',
    detail: 'We recruit, pay and manage the workforce; you contract one supplier',
  },
  {
    label: 'Typical turnaround',
    value: 'Days to two months',
    detail: 'Scoped per project against volume and how hard the locale is to source',
  },
  {
    label: 'Reply time',
    value: '1 business day',
    detail: 'On enquiries sent through this site or by email',
  },
];

/**
 * How we handle acceptance.
 *
 * DELIBERATELY NOT A PERCENTAGE. Hughes reports that acceptance "has never been
 * an issue", but that is recollection rather than a measured figure, and an
 * acceptance rate is the first number a procurement team asks you to evidence.
 * What is stated below is the practice that produces the result: a selection
 * rule and an internal QA gate: both of which are true, distinctive, and
 * demonstrable in how an engagement actually runs.
 *
 * Note there is no line here announcing the absence of a percentage. Not
 * publishing a number is right; telling the reader you are not publishing it
 * just points at a hole they had not noticed. Say what you do, and stop.
 *
 * Replace this with real figures once you can pull them from a delivery report.
 */
export const ACCEPTANCE = {
  selection:
    'We only take work we can staff to the standard the project needs. If we cannot ' +
    'recruit the locale, hit the volume or meet the deadline, we say so at scoping.',
  qaGate:
    'We review batches against your specification before they reach you, and rework ' +
    'anything that misses. That happens on our side, before delivery.',
};

/**
 * Compliance posture. Deliberately narrow.
 *
 * Do NOT add HIPAA, PCI-DSS, SOC 2 or ISO claims here unless you hold the
 * certification or have contracted under that framework and can prove it.
 * An unsupported compliance claim is the fastest way to fail a supplier
 * qualification review.
 */
export const COMPLIANCE = {
  gdpr:
    'We handle personal data under GDPR-style terms: documented consent for collected data, ' +
    'restricted access, and deletion on request or at project end.',
  kenya:
    'We operate under the Kenya Data Protection Act, 2019, including contributor consent ' +
    'and data subject rights.',
  contracts:
    'We sign NDAs, data processing agreements and master service agreements, and we hold ' +
    'signed confidentiality and IP assignment agreements with every contributor.',
  notCertified:
    'We do not currently hold HIPAA, PCI-DSS, SOC 2 or ISO certification, and we do not ' +
    'take on projects that require them.',
};

/**
 * Documents we can send a buyer's vendor-onboarding team. Only list what
 * exists and can be produced the same day. Add the NDA, DPA and policy
 * templates here once they are drafted and reviewed.
 *
 * CONFIRM: the KRA PIN certificate (issued with the PIN; reprintable from
 * iTax). Add a KRA tax compliance certificate once one has been obtained:
 * procurement teams often ask for it.
 */
export const DOCUMENTS_AVAILABLE = [
  { name: 'Certificate of incorporation', detail: 'Business Registration Service, Kenya' },
  { name: 'CR12', detail: 'Official record of current directors and shareholders' },
  { name: 'KRA PIN certificate', detail: 'Kenya Revenue Authority tax registration' },
  { name: 'Contributor agreement', detail: 'The terms every contributor accepts: contractor status, confidentiality, IP assignment, data handling' },
];

/**
 * How project data is protected. Each line is either enforced by the
 * contributor agreement or the portal's database rules, or is a commitment
 * we make in every engagement. Nothing here implies a certification; see
 * COMPLIANCE.notCertified.
 */
export const INFORMATION_SECURITY = [
  'Project data is available only to the contributors assigned to that project, for as long as the project needs it.',
  'Contributors agree to keep project material on devices they control, not to put it into outside AI or translation tools unless the project allows it, to delete it when the project ends, and to report any loss or exposure straight away.',
  'Where you provide a tool or platform, the work is done inside it.',
  'Contributor records are kept in an access-controlled database. Payment details are visible only to the contributor and our administrators.',
  'We tell you without undue delay about any incident affecting your data.',
];
