import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, Trash2, Mic, Headphones, Languages, Image, Video, Tags } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth, formatDate, initialAnswers, useConsentAnswers } from "../../lib/portal";
import {
  UNITS, openProblem, projectToRow, standardConsent, deadlineLabel, deadlinePassed,
} from "../../lib/projects";
import { EQUIPMENT, LEVELS, SKILLS } from "../../data/contributor";
import { TEMPLATES, startProject, uniqueSlug, rateDescription, revise } from "../../lib/projectDraft";
import { Brief, Terms } from "./ProjectBrief";
import ProjectQuestions from "./ProjectQuestions";
import { Checkbox, Field, Input, Notice, Panel, Select, StatusPill, Textarea } from "./Controls";
import { Button } from "../ui/Button";

/*
 * Admin -> Projects. A project is drafted here, opened when its brief and
 * terms are ready, and closed when recruiting ends. Contributors only ever
 * see open and closed projects; the database enforces that.
 */

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const QUESTION_TYPES = [
  { id: "multi", label: "Choose any of a list" },
  { id: "number", label: "A number" },
  { id: "text", label: "Free text" },
];
const TARGET_FIELDS = ["language", "region", "level", "country", "skill", "equipment"];

const newKey = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 8)}`;
const toLines = (list) => list.join("\n");
const fromLines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);

/** The project as the form edits it: lists as one item per line. */
function toForm(p) {
  return {
    ...p,
    rate: p.rate ?? "",
    categoriesText: toLines(p.categories),
    needsText: toLines(p.needs),
    checklistText: toLines(p.checklist),
    specText: p.spec.map(([term, detail]) => `${term}: ${detail}`).join("\n"),
    questions: p.questions.map((q) => ({ ...q, optionsText: toLines(q.options || []) })),
    consent: { ...p.consent, notice: [...p.consent.notice], items: [...p.consent.items] },
  };
}

function fromForm(f) {
  return {
    ...f,
    categories: fromLines(f.categoriesText),
    needs: fromLines(f.needsText),
    checklist: fromLines(f.checklistText),
    spec: fromLines(f.specText).map((line) => {
      const at = line.indexOf(":");
      return at === -1 ? [line, ""] : [line.slice(0, at).trim(), line.slice(at + 1).trim()];
    }),
    questions: f.questions.map(({ optionsText, ...q }) => {
      const out = { key: q.key, label: q.label.trim(), type: q.type };
      if (q.type === "multi") out.options = fromLines(optionsText);
      if (q.hint?.trim()) out.hint = q.hint.trim();
      if (q.optional) out.optional = true;
      return out;
    }),
    target: Object.fromEntries(
      TARGET_FIELDS.map((k) => [k, (f.target[k] || "").trim()]).filter(([, v]) => v)
    ),
    consent: {
      ...f.consent,
      notice: f.consent.notice.map((n) => ({ heading: n.heading.trim(), body: n.body.trim() })),
      items: f.consent.items.map((i) => ({ key: i.key, required: i.required, text: i.text.trim() })),
    },
  };
}

function problem(p, isNew, slugs) {
  if (!p.title.trim()) return "Give the project a title.";
  if (!SLUG_PATTERN.test(p.slug)) return "The link name may use only lowercase letters, numbers and single hyphens.";
  if (isNew && slugs.includes(p.slug)) return "Another project already uses that link name.";
  if (p.status === "draft") return "";
  for (const q of p.questions) {
    if (!q.label) return "Every application question needs a label.";
    if (q.type === "multi" && !q.options.length) return `Add options for "${q.label}".`;
  }
  if (p.consent.notice.some(n => n.heading === "What is collected" && !n.body)) return "Describe what is collected in Project terms.";
  if (p.consent.notice.some((n) => !n.heading || !n.body)) return "Every terms section needs a heading and text.";
  if (p.consent.items.some((i) => !i.text)) return "Every terms checkbox needs text.";
  if (p.status === "open") return openProblem(p);
  return "";
}

/** Move item i of a list by d (-1 up, +1 down). */
function move(list, i, d) {
  const j = i + d;
  if (j < 0 || j >= list.length) return list;
  const next = [...list];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
}

function RowTools({ list, i, onChange }) {
  const btn = "rounded p-1 text-ink-500 hover:bg-ink-100 hover:text-ink-900 disabled:opacity-30";
  return (
    <div className="flex gap-1">
      <button type="button" className={btn} onClick={() => onChange(move(list, i, -1))} disabled={i === 0} aria-label="Move up">
        <ArrowUp size={15} />
      </button>
      <button type="button" className={btn} onClick={() => onChange(move(list, i, 1))} disabled={i === list.length - 1} aria-label="Move down">
        <ArrowDown size={15} />
      </button>
      <button type="button" className={btn} onClick={() => onChange(list.filter((_, k) => k !== i))} aria-label="Remove">
        <Trash2 size={15} />
      </button>
    </div>
  );
}

function QuestionsEditor({ questions, onChange }) {
  const update = (i, patch) => onChange(questions.map((q, k) => (k === i ? { ...q, ...patch } : q)));
  return (
    <div className="space-y-4">
      {questions.length === 0 && (
        <p className="text-sm text-ink-500">No questions. Applicants only agree to the terms.</p>
      )}
      {questions.map((q, i) => (
        <div key={q.key} className="rounded-md border border-ink-200 p-3">
          <div className="flex flex-wrap items-start gap-3">
            <div className="grid min-w-48 flex-1 gap-3 lg:grid-cols-[1fr_12rem]">
              <Field label="Question">
                <Input value={q.label} onChange={(e) => update(i, { label: e.target.value })} />
              </Field>
              <Field label="Answer">
                <Select value={q.type} onChange={(e) => update(i, { type: e.target.value })}>
                  {QUESTION_TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
                </Select>
              </Field>
            </div>
            <RowTools list={questions} i={i} onChange={onChange} />
          </div>
          {q.type === "multi" && (
            <div className="mt-3">
              <Field label="Options" hint="One per line.">
                <Textarea rows={3} value={q.optionsText} onChange={(e) => update(i, { optionsText: e.target.value })} />
              </Field>
            </div>
          )}
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Field label="Hint" optional>
              <Input value={q.hint || ""} onChange={(e) => update(i, { hint: e.target.value })} />
            </Field>
            <Checkbox plain checked={!!q.optional} onChange={(v) => update(i, { optional: v })}>
              Optional
            </Checkbox>
          </div>
        </div>
      ))}
      <Button
        type="button"
        variant="secondary"
        onClick={() => onChange([...questions, { key: newKey("q"), label: "", type: "multi", optionsText: "", hint: "", optional: false }])}
      >
        <Plus size={15} aria-hidden="true" /> Add question
      </Button>
    </div>
  );
}

function TermsEditor({ consent, onChange }) {
  const setNotice = (notice) => onChange({ ...consent, notice });
  const setItems = (items) => onChange({ ...consent, items });
  return (
    <div className="space-y-5">
      <div className="space-y-3">
        <p className="text-sm font-medium text-ink-800">What contributors read</p>
        {consent.notice.map((n, i) => (
          <div key={i} className="rounded-md border border-ink-200 p-3">
            <div className="flex flex-wrap items-start gap-3">
              <div className="flex-1">
                <Field label="Heading">
                  <Input
                    value={n.heading}
                    onChange={(e) => setNotice(consent.notice.map((x, k) => (k === i ? { ...x, heading: e.target.value } : x)))}
                  />
                </Field>
              </div>
              <RowTools list={consent.notice} i={i} onChange={setNotice} />
            </div>
            <div className="mt-3">
              <Textarea
                rows={3}
                aria-label={`${n.heading || "Section"} text`}
                value={n.body}
                onChange={(e) => setNotice(consent.notice.map((x, k) => (k === i ? { ...x, body: e.target.value } : x)))}
              />
            </div>
          </div>
        ))}
        <Button type="button" variant="secondary" onClick={() => setNotice([...consent.notice, { heading: "", body: "" }])}>
          <Plus size={15} aria-hidden="true" /> Add section
        </Button>
      </div>

      <div className="space-y-3">
        <p className="text-sm font-medium text-ink-800">What contributors tick</p>
        {consent.items.map((item, i) => (
          <div key={item.key} className="flex flex-wrap items-start gap-3 rounded-md border border-ink-200 p-3">
            <div className="flex-1 space-y-2">
              <Textarea
                rows={2}
                aria-label="Checkbox text"
                value={item.text}
                onChange={(e) => setItems(consent.items.map((x, k) => (k === i ? { ...x, text: e.target.value } : x)))}
              />
              <Checkbox
                plain
                checked={item.required}
                onChange={(v) => setItems(consent.items.map((x, k) => (k === i ? { ...x, required: v } : x)))}
              >
                Required to take part
              </Checkbox>
            </div>
            <RowTools list={consent.items} i={i} onChange={setItems} />
          </div>
        ))}
        <Button
          type="button"
          variant="secondary"
          onClick={() => setItems([...consent.items, { key: newKey("item"), required: true, text: "" }])}
        >
          <Plus size={15} aria-hidden="true" /> Add checkbox
        </Button>
      </div>
    </div>
  );
}

function Preview({ project }) {
  const [answers, setAnswers] = useState(() => initialAnswers(project));
  const consent = useConsentAnswers(project.consent);
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="text-sm font-medium text-accent-700">Contributor preview</div>
      <div>
        <h2 className="text-2xl font-semibold">{project.title || "Untitled project"}</h2>
        <p className="text-sm text-ink-600">{[project.kind, project.location].filter(Boolean).join(" / ")}</p>
      </div>
      <Brief project={project} />
      {project.questions.length > 0 && <Panel title="A few questions">
        <ProjectQuestions questions={project.questions} answers={answers} onChange={setAnswers} />
      </Panel>}
      <Panel title="Project terms"><Terms project={project} consent={consent} /></Panel>
      <Button disabled>Apply to this project</Button>
    </div>
  );
}

const stages = ["Project details", "Work and payment", "Review and publish"];

function ProjectEditor({ original, seed, projects, hasActivity, onDone }) {
  const { refresh } = useAuth();
  const [f, setF] = useState(() => toForm(seed));
  const [stage, setStage] = useState(0);
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  const [error, setError] = useState("");
  const [customLink, setCustomLink] = useState(false);
  const top = useRef(null);
  const slugs = projects.map(p => p.slug);
  const draft = !original || original.status === "draft";
  const slug = original?.slug || (customLink ? f.slug : uniqueSlug(f.title, slugs));
  const project = fromForm({ ...f, slug });
  // Run the saved project through the same form round trip, so key order from
  // the database (jsonb sorts keys) doesn't count as a change in wording.
  const changed = original && JSON.stringify(projectToRow(project).consent) !==
    JSON.stringify(projectToRow(fromForm(toForm(original))).consent);
  const generated = rateDescription(f.rate, f.unit);
  const patch = fields => {
    setF(prev => revise(prev, fields));
    setConfirmed(false);
    setError("");
  };
  const set = key => e => patch({ [key]: e.target.value });
  const moveTo = index => {
    setError("");
    setStage(index);
    setPreview(false);
    top.current?.scrollIntoView({ block: "start" });
  };
  const cancel = () => {
    if (JSON.stringify(f) === JSON.stringify(toForm(seed)) || window.confirm("Leave without saving your changes?")) onDone();
  };
  const save = async status => {
    const next = { ...project, status };
    const why = problem(next, !original, slugs);
    if (why) return setError(why);
    if (!original && ["roster", "agreement"].includes(slug)) return setError("This link is reserved. Choose a different link in Project details.");
    if (f.goal !== "" && (!Number.isInteger(Number(f.goal)) || Number(f.goal) < 1)) return setError("Use a positive whole number for the contributor target.");
    if (f.rate !== "" && (!Number.isFinite(Number(f.rate)) || Number(f.rate) < 0 || !/^(?:\d+|\d*\.\d{1,4})$/.test(String(f.rate)))) {
      return setError("Enter a non-negative rate with up to four decimal places.");
    }
    if (status === "open" && deadlinePassed(next) && (original?.status !== "open" || original.deadline !== next.deadline)) {
      return setError("Choose a current or future deadline in Project details.");
    }
    if (status === "open" && !confirmed) return setError("Review the project terms and confirm the details before publishing.");
    if (changed && !draft && !window.confirm("The terms changed. Approved contributors will need to agree again. Continue?")) return;
    setBusy(true);
    const row = projectToRow(next);
    // Older installations can still save projects without planning fields.
    // Always send an explicit null when clearing a previously saved value.
    const previous = original && projectToRow(original);
    for (const key of ["application_deadline", "contributor_target", "instructions", "workload"]) {
      if (row[key] === null && !previous?.[key]) delete row[key];
    }
    const { error: failure } = original
      ? await supabase.from("projects").update(row).eq("slug", original.slug).select("slug").single()
      : await supabase.from("projects").insert(row).select("slug").single();
    if (failure) {
      setBusy(false);
      setError(failure.code === "PGRST204"
        ? "The project fields are missing in Supabase. Apply migration 007_project_planning.sql before saving these settings."
        : failure.message);
      return;
    }
    await refresh();
    onDone(status === "draft" ? "Draft saved." : status === "closed" ? "Project closed." : "Project published.");
  };

  const remove = async () => {
    if (!window.confirm("Delete this draft permanently?")) return;
    setBusy(true);
    const { error: failure } = await supabase.from("projects").delete().eq("slug", original.slug).eq("status", "draft").select("slug").single();
    if (failure) {
      setBusy(false);
      return setError(failure.message);
    }
    await refresh();
    onDone("Draft deleted.");
  };

  return (
    <div ref={top} className="scroll-mt-20 space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button className="text-sm font-medium text-accent-700" disabled={busy} onClick={cancel}>&larr; Projects</button>
        <Button variant="secondary" disabled={busy} onClick={() => {
          setPreview(!preview);
          top.current?.scrollIntoView({ block: "start" });
        }}>{preview ? "Return to editor" : "Preview"}</Button>
      </div>
      {preview ? <Preview project={project} /> : <>
        <nav className="project-steps" aria-label="Project setup">
          {stages.map((name, i) => <button key={name} disabled={busy} onClick={() => moveTo(i)} aria-current={stage === i ? "step" : undefined}>
            <span>{i + 1}</span>{name}
          </button>)}
        </nav>
        <fieldset disabled={busy} className="min-w-0 space-y-5">
          {stage === 0 && <>
            <Panel title={original ? "Edit project" : "New project"} action={<StatusPill status={f.status} />}>
              <div className="space-y-4">
                <Field label="Project title">
                  <Input value={f.title} onChange={set("title")} placeholder="Spanish speech recording" />
                </Field>
                {f.title && <div className="text-xs text-ink-500">
                  /user/projects/{slug}{" "}
                  {!original && <button className="font-medium text-accent-700" onClick={() => {
                    if (!customLink) patch({ slug });
                    setCustomLink(!customLink);
                  }}>{customLink ? "Generate automatically" : "Edit link"}</button>}
                  {customLink && <Input aria-label="Project link name" value={f.slug} onChange={set("slug")} />}
                </div>}
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="Type of work" optional><Input value={f.kind} onChange={set("kind")} placeholder="Speech recording" /></Field>
                  <Field label="Location" optional><Input value={f.location} onChange={set("location")} placeholder="Remote, based in Spain" /></Field>
                </div>
                <Field label="Description" hint="Shown on the public jobs page. Describe the task and who can apply.">
                  <Textarea rows={4} value={f.summary} onChange={set("summary")} />
                </Field>
                <Field label="Requirements" optional hint="One per line. Include any language, equipment or experience requirements.">
                  <Textarea value={f.needsText} onChange={set("needsText")} />
                </Field>
              </div>
            </Panel>
            <details className="portal-panel portal-disclosure px-5">
              <summary>Recruitment dates and workload {f.deadline || f.workload || f.goal ? "(configured)" : "(optional)"}</summary>
              <div className="grid gap-4 pb-5 sm:grid-cols-3">
                <Field label="Apply by" optional hint="End of day in Nairobi. Approved work continues.">
                  <Input type="date" value={f.deadline} onChange={set("deadline")} />
                </Field>
                <Field label="Contributor target" optional hint="Tracks progress without closing applications.">
                  <Input type="number" min="1" value={f.goal} onChange={set("goal")} />
                </Field>
                <Field label="Estimated workload" optional><Input value={f.workload} onChange={set("workload")} placeholder="2 hours per week" /></Field>
              </div>
            </details>
          </>}
          {stage === 1 && <>
            <Panel title="Work and payment">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  <Field label="Rate (USD)" optional><Input type="number" min="0" step="0.0001" value={f.rate} onChange={set("rate")} placeholder="0.40" /></Field>
                  <Field label="Per accepted"><Select value={f.unit} onChange={set("unit")}>
                    {Object.entries(UNITS).map(([id, u]) => <option key={id} value={id}>{u.one}</option>)}
                  </Select></Field>
                </div>
                <Field label="Payment description" hint="Generated from your rate. Edit for custom arrangements or enter text without a fixed rate.">
                  <Input value={f.payment} onChange={set("payment")} />
                </Field>
                {generated && generated !== f.payment && <button className="text-sm text-accent-700" onClick={() => patch({ payment: generated })}>Use {generated}</button>}
                <Field label="Who records completed work?">
                  <Select value={f.contributorLogging ? "self" : "admin"} onChange={e => patch({ contributorLogging: e.target.value === "self" })}>
                    <option value="self">Contributors submit their work</option>
                    <option value="admin">Admin records work from another platform</option>
                  </Select>
                </Field>
              </div>
            </Panel>
            <details className="portal-panel portal-disclosure px-5">
              <summary>Instructions and specifications {f.instructions || f.specText ? "(configured)" : "(optional)"}</summary>
              <div className="space-y-4 pb-5">
                <Field label="Instructions" hint="Include delivery steps, review times and corrections. Visible to applicants."><Textarea value={f.instructions} onChange={set("instructions")} /></Field>
                <Field label="Technical specifications" hint="One per line, for example Sample rate: 48 kHz"><Textarea value={f.specText} onChange={set("specText")} /></Field>
              </div>
            </details>
            <details className="portal-panel portal-disclosure px-5">
              <summary>Application questions ({f.questions.length})</summary>
              <div className="pb-5"><QuestionsEditor questions={f.questions} onChange={questions => patch({ questions })} /></div>
            </details>
            <details className="portal-panel portal-disclosure px-5">
              <summary>Submission categories {f.contributorLogging && "and checklist"} ({project.categories.length})</summary>
              <div className="space-y-4 pb-5">
                <Field label="Categories" hint="One per line. Leave empty for uncategorised work."><Textarea value={f.categoriesText} onChange={set("categoriesText")} /></Field>
                {project.categories.length > 0 && <Field label="Category label" optional><Input value={f.categoriesLabel} onChange={set("categoriesLabel")} placeholder="Category" /></Field>}
                {f.contributorLogging && <Field label="Before submitting" hint="One check per line."><Textarea value={f.checklistText} onChange={set("checklistText")} /></Field>}
              </div>
            </details>
          </>}
          {stage === 2 && <>
            <Panel title={f.title || "Untitled project"} action={<button className="text-sm text-accent-700" onClick={() => moveTo(0)}>Edit details</button>}>
              <p className="text-sm text-ink-600">{[f.kind, f.location, f.workload].filter(Boolean).join(" / ")}</p>
              <p className="my-4 whitespace-pre-line">{f.summary || "Description missing"}</p>
              <div className="rounded-lg bg-ink-50 p-4 text-sm">
                <p className="font-semibold">{f.payment || "Payment description missing"}</p>
                <p className="mt-1">{f.contributorLogging ? "Contributor submissions" : "Admin records work"} / {f.questions.length} application questions</p>
                {f.deadline && <p>Application deadline: {deadlineLabel(f.deadline)}</p>}
                <button className="mt-2 text-accent-700" onClick={() => moveTo(1)}>Edit work and payment</button>
              </div>
            </Panel>
            <Panel title="Project terms" action={original && <span className="text-xs text-ink-500">Version {Number(original.consent.version) + Number(changed)}</span>}>
              <p className="mb-4 text-sm text-ink-600">Check the data collected, its use, recipients and pay. Replace all bracketed text. Changes to published terms require renewed agreement.</p>
              <div className="space-y-4">
                {f.consent.notice.map((section, i) => section.heading === "What is collected" ? (
                  <Field key={i} label={section.heading} hint="Specify the files and personal details included. Check the wording for this project.">
                    <Textarea value={section.body} onChange={e => patch({ consent: {
                      ...f.consent, notice: f.consent.notice.map((n, k) => k === i ? { ...n, body: e.target.value } : n),
                    } })} />
                  </Field>
                ) : <div key={i}>
                  <h3 className="text-sm font-semibold">{section.heading}</h3>
                  <p className="mt-1 whitespace-pre-line text-sm text-ink-700">{section.body}</p>
                </div>)}
                <ul className="space-y-2 border-t border-ink-200 pt-4 text-sm">
                  {f.consent.items.map(item => <li key={item.key}><strong>{item.required ? "Required" : "Optional"}</strong> &middot; {item.text}</li>)}
                </ul>
              </div>
              <details className="portal-disclosure mt-3">
                <summary>Customise terms and checkboxes</summary>
                <TermsEditor consent={f.consent} onChange={consent => patch({ consent })} />
                <Button variant="secondary" className="mt-4" onClick={() => {
                  if (window.confirm("Replace all current wording and checkboxes with the standard starting terms?")) {
                    const reset = revise({ ...f, consent: standardConsent() }, { payment: f.payment });
                    patch({ consent: reset.consent });
                  }
                }}>Restore standard terms</Button>
              </details>
              <Checkbox checked={confirmed} onChange={setConfirmed}>I have checked the terms and confirmed the pay, data use and delivery requirements for this project.</Checkbox>
            </Panel>
          </>}
        </fieldset>
        <div className="sticky bottom-[calc(4rem+env(safe-area-inset-bottom))] z-10 space-y-2 rounded-xl border border-ink-200 bg-white p-3 shadow-sm md:bottom-3">
          <Notice tone="error">{error}</Notice>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {stage > 0 && <Button variant="secondary" className="mr-auto" disabled={busy} onClick={() => moveTo(stage - 1)}>Back</Button>}
            {draft && <Button variant="secondary" disabled={busy} onClick={() => save("draft")}>Save draft</Button>}
            {stage < 2 ? <Button disabled={busy} onClick={() => moveTo(stage + 1)}>Continue</Button> :
              <>
                {!draft && <Button variant="secondary" disabled={busy} onClick={() => {
                  if (original.status === "closed" || window.confirm("Close applications and stop new contributor submissions?")) save("closed");
                }}>{original.status === "closed" ? "Save closed" : "Close project"}</Button>}
                <Button loading={busy} onClick={() => save("open")}>{draft ? "Publish" : original.status === "closed" ? "Reopen" : "Save changes"}</Button>
              </>}
          </div>
        </div>
        {original && draft && !hasActivity && <button className="text-sm text-signal-error" disabled={busy} onClick={remove}>Delete draft</button>}
      </>}
    </div>
  );
}


export default function ProjectsTab({ applications, submissions, onFindContributors }) {
  const { projects } = useAuth();
  const [editor, setEditor] = useState(null);
  const [choosing, setChoosing] = useState(false);
  const [message, setMessage] = useState("");
  const [matching, setMatching] = useState(null);

  const start = (seed, original = null) => {
    window.scrollTo({ top: 0, behavior: "instant" });
    setMessage("");
    setChoosing(false);
    setEditor({ seed, original });
  };
  if (editor) {
    const slug = editor.original?.slug;
    return <ProjectEditor {...editor} projects={projects}
      hasActivity={applications.some(a => a.project === slug) || submissions.some(s => s.project === slug)}
      onDone={text => { setMessage(text || ""); setEditor(null); }} />;
  }

  if (matching) return <Recruitment project={matching} onBack={() => setMatching(null)} onFindContributors={onFindContributors} />;

  if (choosing) return (
    <Panel title="Start a project" action={<button className="text-sm text-accent-700" onClick={() => setChoosing(false)}>Cancel</button>}>
      <p className="mb-5 text-sm text-ink-600">Choose a starting point. You can change the units, work type and terms before publishing.</p>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {[null, ...TEMPLATES].map((template, index) => {
          const Icon = [Plus, Mic, Headphones, Languages, Image, Video, Tags][index];
          return <button key={index} onClick={() => start(startProject(template))}
            className="flex items-center gap-3 rounded-xl border border-ink-200 p-4 text-left hover:border-accent-300 hover:bg-accent-50">
            <span className="rounded-lg bg-accent-50 p-3 text-accent-700"><Icon size={20}/></span>
            <span className="text-sm font-semibold">{template?.[0] || "Start from scratch"}
              <span className="mt-1 block text-xs font-normal text-ink-500">{template ? "Per " + UNITS[template[1]].one : "Custom project"}</span>
            </span>
          </button>;
        })}
      </div>
      {projects.length > 0 && <div className="mt-5 border-t border-ink-200 pt-4">
        <Field label="Or duplicate an existing project" hint="Copies the brief, pay, questions, terms and search filters. Applications, work, deadlines and targets stay with the original.">
          <Select value="" onChange={e => start(duplicate(projects.find(p => p.slug === e.target.value)))}>
            <option value="" disabled>Choose a project</option>
            {projects.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </Select>
        </Field>
      </div>}
    </Panel>
  );

  return (
    <>
      <Notice tone="success">{message}</Notice>
      <Panel title={`Projects (${projects.length})`} action={<Button onClick={() => setChoosing(true)}><Plus size={16}/> New project</Button>}>
        {!projects.length && <p className="text-sm text-ink-600">Start with a template or create a blank draft.</p>}
        <ul className="divide-y divide-ink-100">
          {projects.map(p => {
            const apps = applications.filter(a => a.project === p.slug);
            const approved = apps.filter(a => a.status === "approved").length;
            const pending = submissions.filter(s => s.project === p.slug && s.status === "pending").length;
            return <li key={p.slug} className="flex flex-wrap items-center justify-between gap-3 py-5">
              <div>
                <div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{p.title}</h3><StatusPill status={p.status} /></div>
                <p className="mt-1 text-sm text-ink-600">{[p.kind, p.location, "Created " + formatDate(p.createdAt)].filter(Boolean).join(" / ")}</p>
                <p className="mt-2 text-sm">{approved}{p.goal && ` of ${p.goal}`} approved &middot; {apps.filter(a => a.status === "applied").length} waiting &middot; {pending} to review</p>
                {p.rate != null && <p className="text-sm text-ink-600">{rateDescription(p.rate, p.unit)}</p>}
                {p.deadline && <p className="text-sm text-ink-600">{deadlinePassed(p) ? "Applications ended " : "Apply by "}{deadlineLabel(p.deadline)}</p>}
              </div>
              <div className="flex flex-wrap gap-x-4 text-sm font-medium text-accent-700 [&>*]:py-3">
                <Link to={`/user/projects/${p.slug}`}>View</Link>
                <button onClick={() => start(p, p)}>Edit</button>
                <button onClick={() => start(duplicate(p))}>Duplicate</button>
                <button onClick={() => setMatching(p)}>Find contributors</button>
              </div>
            </li>;
          })}
        </ul>
      </Panel>
    </>
  );
}

function duplicate(project) {
  return { ...project, title: project.title + " (copy)", slug: "", status: "draft", open: false,
    deadline: "", goal: "", consent: { ...project.consent, form: "", version: "1" } };
}

function Recruitment({ project, onBack, onFindContributors }) {
  const { refresh } = useAuth();
  const [f, setF] = useState({ target: project.target });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const setTarget = key => e => setF({ target: { ...f.target, [key]: e.target.value } });
  const search = async () => {
    const target = Object.fromEntries(TARGET_FIELDS.map(key => [key, (f.target[key] || "").trim()]).filter(([,v]) => v));
    setBusy(true);
    const result = await supabase.from("projects").update({ target }).eq("slug", project.slug).select("slug").single();
    if (result.error) {
      setBusy(false);
      return setError(result.error.message);
    }
    await refresh();
    onFindContributors(target);
  };
  return (
    <Panel title={project.title} action={<button disabled={busy} onClick={onBack}>Back to projects</button>}>
      <p className="mb-5 text-sm text-ink-600">Save recruitment filters for this project and search the roster. These filters do not restrict who can apply.</p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Language" optional><Input value={f.target.language || ""} onChange={setTarget("language")} placeholder="e.g. Spanish" /></Field>
          <Field label="Variety or dialect" optional><Input value={f.target.region || ""} onChange={setTarget("region")} placeholder="e.g. Spain" /></Field>
          <Field label="Minimum proficiency" optional>
            <Select value={f.target.level || ""} onChange={setTarget("level")}>
              <option value="">Default (fluent)</option>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </Select>
          </Field>
          <Field label="Lives in" optional><Input value={f.target.country || ""} onChange={setTarget("country")} placeholder="e.g. Spain" /></Field>
          <Field label="Work" optional>
            <Select value={f.target.skill || ""} onChange={setTarget("skill")}>
              <option value="">Any</option>
              {SKILLS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
          <Field label="Equipment" optional>
            <Select value={f.target.equipment || ""} onChange={setTarget("equipment")}>
              <option value="">Anything</option>
              {EQUIPMENT.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
        </div>

      <div className="mt-5 space-y-3">
        <Notice tone="error">{error}</Notice>
        <Button loading={busy} onClick={search}>Save and find contributors</Button>
      </div>
    </Panel>
  );
}
