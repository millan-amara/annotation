import { COMPANY } from "./company";

/**
 * Content for the contributor portal: projects, the questions each one asks,
 * and the consent wording contributors agree to.
 *
 * Adding a project means adding an entry to PROJECTS: its brief, its
 * questions, its spec and its terms. The pages render whatever is here.
 *
 * Consent wording follows docs/contributor-consent.md (Form A for the roster,
 * Form B per project) and is still a draft for legal review. The exact text of
 * every checkbox is stored with each consent record, so changing wording is
 * safe for past records, but it must come with a new `version`: contributors
 * are asked to agree again whenever the version changes.
 */

/**
 * Account-level consent, asked once at sign-up. It covers holding someone's
 * contact details, nothing project-specific: each project asks for its own
 * consent when someone applies.
 */
export const ROSTER_CONSENT = {
  form: "roster",
  version: "3.0",
  noticeTitle: "How we use your information",
  notice: [
    {
      heading: "What this profile is for",
      body: `${COMPANY.legalName} runs paid data projects with contributors in many countries. Your profile lets us match you to projects that need your languages and skills, and lets you apply to them. Creating one is not an offer of work.`,
    },
    {
      heading: "What we collect and why",
      body: "Your name, phone number and where you live, so we can contact you. Your languages, skills, equipment, availability and experience, so we can match you to projects. Each project asks its own questions when you apply, and once you're accepted we ask for payment details so we can pay you.",
    },
    {
      heading: "Where it is kept",
      body: `With our database provider, which may store it outside your country. It is used by ${COMPANY.legalName} in Kenya.`,
    },
    {
      heading: "How long we keep it",
      body: "Two years from the date you register or from our last contact with you, whichever is later. You can ask us to delete it sooner at any time.",
    },
    {
      heading: "Who sees it",
      body: "Only us. We do not share your profile with clients and we never sell it. If a project involves sharing anything, its terms say what and with whom, and you agree to them separately.",
    },
    {
      heading: "Your rights",
      body: `You can ask for a copy of your information, correct it, delete it, or object to how we use it, by emailing ${COMPANY.email}. You can also complain to the Office of the Data Protection Commissioner in Kenya, or to the data protection authority where you live.`,
    },
  ],
  items: [
    {
      key: "roster",
      required: true,
      text: `${COMPANY.name} may hold the details in my profile, including my languages, skills and availability, to match me to projects and contact me about them.`,
    },
    {
      key: "new_projects",
      required: false,
      text: `${COMPANY.name} may email or message me when a project matches my profile.`,
    },
  ],
};

/**
 * The contributor agreement, accepted once at onboarding. It is what makes
 * the Company page's statement true: every contributor has agreed to
 * confidentiality and IP assignment before touching project material.
 *
 * CONFIRM: draft wording, to go to a Kenyan lawyer with the rest of
 * docs/contributor-consent.md. Bump `version` with any change; everyone is
 * asked to agree again.
 */
export const CONTRIBUTOR_AGREEMENT = {
  form: "agreement",
  version: "1.0",
  noticeTitle: "Contributor agreement",
  notice: [
    {
      heading: "Who you are contracting with",
      body: `${COMPANY.legalName}, a private limited company registered in Kenya (${COMPANY.registrationNumber}). Each project you join is governed by this agreement plus that project's own brief, rate and terms, which you see and accept before starting.`,
    },
    {
      heading: "Independent contractor",
      body: "You work as an independent contractor, not an employee. You choose which projects to join and when to work within each project's deadlines. You are responsible for any tax due on your earnings where you live.",
    },
    {
      heading: "Confidentiality",
      body: "Project briefs, guidelines, data, tools and the identity of our clients are confidential. Do not share, copy, screenshot or post them, and do not put them into AI tools or translation services unless the project says you may. This continues after a project ends.",
    },
    {
      heading: "Your work",
      body: `Everything you produce for a project (recordings, transcripts, translations, labels, ratings and written work) belongs to ${COMPANY.legalName} from the moment you create it, so that it can be delivered to our clients. You are paid for it under the project's terms.`,
    },
    {
      heading: "Doing the work honestly",
      body: "Do the work yourself, on your own account. Do not share your account, use someone else's, or use AI or machine translation unless the project allows it. Tell us truthfully where you live and which languages you speak: many projects depend on it, and we may check.",
    },
    {
      heading: "Handling project data",
      body: "Keep project material only on devices you control and only for as long as the project needs it, then delete it. Tell us straight away if anything is lost, shared by mistake or accessed by someone else.",
    },
    {
      heading: "Ending",
      body: "Either of us can end this agreement at any time by email. Work already accepted is still paid. Confidentiality and the ownership of work you delivered continue afterwards.",
    },
  ],
  items: [
    {
      key: "contractor",
      required: true,
      text: `I am joining ${COMPANY.legalName} as an independent contractor, and I am responsible for any tax due on my earnings where I live.`,
    },
    {
      key: "confidentiality",
      required: true,
      text: "I will keep project briefs, guidelines, data, tools and client identities confidential, including after a project ends.",
    },
    {
      key: "ip_assignment",
      required: true,
      text: `I assign ${COMPANY.legalName} all rights in the work I produce for its projects, so that it can be delivered to its clients.`,
    },
    {
      key: "honest_work",
      required: true,
      text: "I will do the work myself on my own account, and the information in my profile, including where I live and the languages I speak, is true.",
    },
    {
      key: "data_handling",
      required: true,
      text: "I will keep project material only on devices I control, delete it when the project no longer needs it, and report anything lost or shared by mistake.",
    },
  ],
};

/**
 * How and when contributors are paid, the same for every project. Work counts
 * towards the month we accept it in review (not when the client accepts it),
 * and each month is paid by `payDay` of the following month. Amounts are in
 * USD.
 *
 * Fees follow the usual "shared" rule for international payments: we pay
 * the cost of sending, and the contributor's own bank or provider sets any
 * fee to receive or convert. Kenyan payouts arrive with no fee at all.
 */
export const PAYMENT_TERMS = {
  currency: "USD",
  payDay: 15,
  rateSource: "Central Bank of Kenya mean rate on the day we pay",
  // International bank transfers cost a fixed fee to send, so balances below
  // this carry over to the next month until they reach it. Applies only to
  // bank accounts outside Kenya; every other method is paid in full monthly.
  bankTransferMinimum: 50,
  methods: "Payoneer, bank transfer, PayPal or M-Pesa",
  summary:
    "Paid monthly in US dollars. Everything we accept in a calendar month is paid by the 15th of the next month, by Payoneer, bank transfer, PayPal or M-Pesa.",
  conversion:
    "We pay the fee for sending every payment. Payoneer, PayPal and international bank payments are sent in US dollars; any fee your bank or provider charges to receive or convert them is set by them. International bank transfers are sent once your balance reaches US$50; smaller balances carry over to the next month. Payments to M-Pesa and Kenyan bank accounts are sent in KES at the Central Bank of Kenya mean rate on the day we pay. Each payment shows the amount sent and any rate used.",
};

/**
 * Projects contributors can apply to. Empty while nothing is recruiting.
 *
 * Each entry: { slug, title, kind, location?, open, summary, categories,
 * categoriesLabel, needs, checklist, questions: [{ key, type: "multi" |
 * "number" | "text", label, hint?, options?, optional? }], payment,
 * spec: [[label, text]], consent: { version, notice: [{ heading, body }],
 * items: [{ key, required, text }] } }. Set `open: true` to list it on the
 * contributor page and dashboard. Project consent must say what is collected,
 * what it is used for, who receives it and how to withdraw: see
 * docs/contributor-consent.md (Form B).
 */
export const PROJECTS = [];

export function findProject(slug) {
  return PROJECTS.find((p) => p.slug === slug);
}
