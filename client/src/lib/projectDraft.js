import { emptyProject, slugify, UNITS, standardConsent } from "./projects";
import { PAYMENT_TERMS } from "../data/portal";

export const TEMPLATES = [
  ["Speech recording", "minutes", "Audio recordings of your voice and the recording details you submit."],
  ["Transcription", "minutes", "Your written transcripts and any speaker or timing labels you submit."],
  ["Translation", "items", "Your translations, language pairs and any notes you submit."],
  ["Image collection", "items", "The images you submit, including visible subjects and any embedded file metadata."],
  ["Video collection", "minutes", "Your submitted videos, including visible subjects, any recorded audio and embedded metadata."],
  ["Data annotation", "tasks", "The labels, ratings and explanations you submit."],
];

export function startProject(template) {
  const project = emptyProject();
  if (template) {
    const [kind, unit, data] = template;
    project.kind = kind;
    project.unit = unit;
    project.consent.notice[1].body = data;
  } else project.consent.notice[1].body = "";
  return project;
}

export function uniqueSlug(title, slugs) {
  const base = slugify(title).replace(/-+$/, "") || "project";
  const taken = new Set([...slugs, "agreement", "roster"]);
  let slug = base;
  for (let i = 2; taken.has(slug); i++) slug = base + "-" + i;
  return slug;
}

export function rateDescription(rate, unit) {
  if (rate === "" || rate == null) return "";
  const price = Number(rate).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return `US$${price} per accepted ${UNITS[unit].one}, paid monthly.`;
}

// Follow edits only while a notice matches the previous generated wording.
// Custom sections (including those on older projects) stay untouched.
export function revise(project, patch) {
  const next = { ...project, ...patch };
  if (!("rate" in patch || "unit" in patch || "summary" in patch || "payment" in patch)) return next;
  if (!("payment" in patch) && (!project.payment || project.payment === rateDescription(project.rate, project.unit))) {
    next.payment = rateDescription(next.rate, next.unit);
  }
  const standard = standardConsent().notice;
  const pay = text => text
    ? `${text.trim()} Accepted work is due by the ${PAYMENT_TERMS.payDay}th of the following month, subject to the transfer minimum below. ${PAYMENT_TERMS.conversion}`
    : standard[4].body;
  const notice = project.consent.notice.map(section => {
    if (section.heading === standard[0].heading &&
        [standard[0].body, project.summary.trim()].includes(section.body)) {
      return { ...section, body: next.summary.trim() || standard[0].body };
    }
    if (section.heading === standard[4].heading &&
        [standard[4].body, pay(project.payment)].includes(section.body)) {
      return { ...section, body: pay(next.payment) };
    }
    return section;
  });
  return { ...next, consent: { ...project.consent, notice } };
}
