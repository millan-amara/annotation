import { COMPANY } from "../data/company";
import { PAYMENT_TERMS } from "../data/portal";

/**
 * Projects live in the `projects` table (supabase/migrations/006) and are
 * edited under Admin -> Projects. This module turns rows into the shape the
 * pages use, and back. It imports no Supabase code, so the public site can
 * use it without loading the portal.
 */

export const UNITS = {
  minutes: { one: "minute", many: "minutes", hint: "e.g. minutes of audio recorded or transcribed" },
  hours: { one: "hour", many: "hours", hint: "e.g. hours worked on the client's platform" },
  items: { one: "item", many: "items", hint: "e.g. images, files or recordings" },
  tasks: { one: "task", many: "tasks", hint: "e.g. ratings, translations or annotations" },
};

export function deadlinePassed(project, now = new Date()) {
  return Boolean(project.deadline && now.getTime() > Date.parse(project.deadline + "T23:59:59.999+03:00"));
}

export function recruiting(project) {
  return project.open && !deadlinePassed(project);
}

export function deadlineLabel(date) {
  return new Date(date + "T00:00:00Z").toLocaleDateString("en-GB", {
    timeZone: "UTC", day: "numeric", month: "short", year: "numeric",
  }) + " (Nairobi time)";
}

/** "12.5 minutes", "1 task" */
export function formatQuantity(quantity, unit) {
  const n = Number(quantity) || 0;
  const u = UNITS[unit] || UNITS.tasks;
  const shown = Number.isInteger(n) ? n : n.toFixed(1);
  return `${shown} ${n === 1 ? u.one : u.many}`;
}

/** A database row as the pages use it. */
export function projectFromRow(row) {
  return {
    slug: row.slug,
    title: row.title,
    kind: row.kind || "",
    location: row.location || "",
    status: row.status,
    open: row.status === "open",
    deadline: row.application_deadline || "",
    goal: row.contributor_target ?? "",
    workload: row.workload || "",
    instructions: row.instructions || "",
    summary: row.summary || "",
    categoriesLabel: row.categories_label || "",
    categories: row.categories || [],
    needs: row.needs || [],
    checklist: row.checklist || [],
    questions: row.questions || [],
    spec: row.spec || [],
    payment: row.payment || "",
    unit: row.unit || "tasks",
    rate: row.rate === null || row.rate === undefined ? null : Number(row.rate),
    contributorLogging: row.contributor_logging !== false,
    target: row.target || {},
    consent: {
      form: row.slug,
      version: String(row.consent?.version ?? "1"),
      notice: row.consent?.notice || [],
      items: row.consent?.items || [],
    },
    createdAt: row.created_at,
  };
}

/** The page shape back to a row. The consent version is set by the database. */
export function projectToRow(p) {
  return {
    slug: p.slug,
    title: p.title.trim(),
    kind: p.kind.trim() || null,
    location: p.location.trim() || null,
    status: p.status,
    ...(p.deadline !== undefined && { application_deadline: p.deadline || null }),
    ...(p.goal !== undefined && { contributor_target: p.goal ? Number(p.goal) : null }),
    ...(p.workload !== undefined && { workload: p.workload.trim() || null }),
    ...(p.instructions !== undefined && { instructions: p.instructions.trim() || null }),
    summary: p.summary.trim(),
    categories_label: p.categoriesLabel.trim() || null,
    categories: p.categories,
    needs: p.needs,
    checklist: p.checklist,
    questions: p.questions,
    spec: p.spec,
    payment: p.payment.trim(),
    unit: p.unit,
    rate: p.rate === "" || p.rate === null ? null : Number(p.rate),
    contributor_logging: p.contributorLogging,
    target: p.target,
    consent: { notice: p.consent.notice, items: p.consent.items },
  };
}

/** "Spanish speech recording, Spain" -> "spanish-speech-recording-spain" */
export function slugify(text) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

/**
 * Starting terms for a new project, following Form B in
 * docs/contributor-consent.md. The bracketed parts must be replaced for each
 * project before it opens; the editor refuses to open a project while any
 * remain.
 */
export function standardConsent() {
  return {
    form: "",
    version: "1",
    notice: [
      { heading: "What the project involves", body: "[What contributors do, with what equipment, and roughly how long it takes.]" },
      { heading: "What is collected", body: "[The work contributors submit, and any personal data in it, such as their voice. Say what is NOT collected too.]" },
      { heading: "What it is used for", body: "Training and evaluating AI systems for a technology company." },
      { heading: "Who receives it and where it goes", body: "A technology company, which may be based in another country. Your name and contact details are not sent with your work." },
      { heading: "Payment", body: `[The rate, per unit.] ${PAYMENT_TERMS.summary}` },
      { heading: "Withdrawing", body: `You can withdraw at any time before your work is delivered and we will leave it out. After delivery we cannot guarantee removal from the client's dataset. Withdrawing does not affect payment for work already accepted. Questions: ${COMPANY.email}.` },
    ],
    items: [
      { key: "participate", required: true, text: "I agree to take part in this project as described above." },
      { key: "own_work", required: true, text: `The work I submit is my own, and I assign ${COMPANY.legalName} all rights in it, including the right to license it to its clients for training AI systems.` },
      { key: "transfer", required: true, text: "I understand my work may be delivered to a company in another country and that, once delivered, it may not be possible to remove it from their dataset." },
    ],
  };
}

export function emptyProject() {
  return {
    slug: "",
    title: "",
    kind: "",
    location: "",
    status: "draft",
    deadline: "",
    goal: "",
    workload: "",
    instructions: "",
    summary: "",
    categoriesLabel: "",
    categories: [],
    needs: [],
    checklist: [],
    questions: [],
    spec: [],
    payment: "",
    unit: "tasks",
    rate: "",
    contributorLogging: true,
    target: {},
    consent: standardConsent(),
  };
}

/** Why a project can't open yet, or "". */
export function openProblem(p) {
  if (!p.summary.trim()) return "Add a summary before opening the project.";
  if (!p.payment.trim()) return "Say how contributors are paid before opening the project.";
  if (!p.consent.notice.length || !p.consent.items.some((i) => i.required)) {
    return "The project terms need at least one section and one required checkbox.";
  }
  const text = [p.payment, ...p.consent.notice.map((n) => n.body), ...p.consent.items.map((i) => i.text)].join(" ");
  if (/\[[^\]]+\]/.test(text)) return "Replace every [bracketed placeholder] in the payment and terms before opening.";
  return "";
}
