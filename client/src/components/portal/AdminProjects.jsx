import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth, formatDate } from "../../lib/portal";
import {
  PROJECT_STATUSES, UNITS, emptyProject, openProblem, projectToRow, slugify, standardConsent,
} from "../../lib/projects";
import { EQUIPMENT, LEVELS, SKILLS } from "../../data/contributor";
import { PAYMENT_TERMS } from "../../data/portal";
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
  for (const q of p.questions) {
    if (!q.label) return "Every application question needs a label.";
    if (q.type === "multi" && !q.options.length) return `Add options for "${q.label}".`;
  }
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
          <div className="flex items-start gap-3">
            <div className="grid flex-1 gap-3 sm:grid-cols-[1fr_12rem]">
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
            <div className="flex items-start gap-3">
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
          <div key={item.key} className="flex items-start gap-3 rounded-md border border-ink-200 p-3">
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

function ProjectEditor({ project, slugs, hasActivity, onDone, onFindContributors }) {
  const { refresh } = useAuth();
  const isNew = !project;
  const [f, setF] = useState(() => toForm(project || emptyProject()));
  const [slugEdited, setSlugEdited] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const setTarget = (key) => (e) => setF({ ...f, target: { ...f.target, [key]: e.target.value } });

  const termsChanged =
    !isNew &&
    JSON.stringify(fromForm(f).consent.notice) + JSON.stringify(fromForm(f).consent.items) !==
      JSON.stringify(project.consent.notice) + JSON.stringify(project.consent.items);

  const save = async (e) => {
    e.preventDefault();
    const p = fromForm(f);
    const why = problem(p, isNew, slugs);
    if (why) {
      setError(why);
      return;
    }
    if (termsChanged && project.status !== "draft" && !window.confirm(
      "You changed the terms. Approved contributors will have to agree to the new version before they log more work. Save?"
    )) return;
    setBusy(true);
    setError("");
    const row = projectToRow(p);
    const { error: saveError } = isNew
      ? await supabase.from("projects").insert(row)
      : await supabase.from("projects").update(row).eq("slug", project.slug);
    if (saveError) {
      setBusy(false);
      setError(saveError.message);
      return;
    }
    await refresh();
    setBusy(false);
    onDone();
  };

  const remove = async () => {
    if (!window.confirm(`Delete the draft "${project.title}"? This can't be undone.`)) return;
    setBusy(true);
    const { error: deleteError } = await supabase.from("projects").delete().eq("slug", project.slug);
    if (deleteError) {
      setBusy(false);
      setError(deleteError.message);
      return;
    }
    await refresh();
    onDone();
  };

  const unit = UNITS[f.unit];

  return (
    <form onSubmit={save} className="space-y-6">
      <Panel
        title={isNew ? "New project" : `Edit: ${project.title}`}
        action={<button type="button" onClick={onDone} className="text-sm text-accent-700 hover:underline">Back to projects</button>}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Title" hint="What contributors see, e.g. 'Spanish (Spain) read speech'.">
            <Input
              required
              value={f.title}
              onChange={(e) =>
                setF({ ...f, title: e.target.value, slug: slugEdited ? f.slug : slugify(e.target.value) })
              }
            />
          </Field>
          <Field
            label="Link name"
            hint={isNew ? "Part of the project's address. Can't be changed once created." : "Fixed once created."}
          >
            <Input
              required
              value={f.slug}
              readOnly={!isNew}
              onChange={(e) => {
                setSlugEdited(true);
                setF({ ...f, slug: e.target.value.toLowerCase() });
              }}
            />
          </Field>
          <Field label="Kind of work" optional hint="e.g. Speech recording, Translation review">
            <Input value={f.kind} onChange={set("kind")} />
          </Field>
          <Field label="Where" optional hint="e.g. Remote, Spain-based speakers">
            <Input value={f.location} onChange={set("location")} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Summary" hint="What the work is, who it suits and roughly how long it takes. Shown on the public jobs page while open.">
            <Textarea rows={5} value={f.summary} onChange={set("summary")} />
          </Field>
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-[12rem_1fr]">
          <Field label="Status">
            <Select value={f.status} onChange={set("status")}>
              {PROJECT_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
            </Select>
          </Field>
          <p className="self-end pb-2 text-xs text-ink-500">
            Draft: only admins see it. Open: listed and taking applications. Closed: existing
            contributors keep access; no new applications.
          </p>
        </div>
      </Panel>

      <Panel title="The brief">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="What you need" optional hint="One per line, e.g. 'A quiet room', 'A USB headset'.">
            <Textarea rows={4} value={f.needsText} onChange={set("needsText")} />
          </Field>
          <Field label="Checklist before logging work" optional hint="One per line. Shown beside the log form.">
            <Textarea rows={4} value={f.checklistText} onChange={set("checklistText")} />
          </Field>
          <Field label="Name for the categories" optional hint="e.g. Scenario, Domain, Language pair">
            <Input value={f.categoriesLabel} onChange={set("categoriesLabel")} />
          </Field>
          <Field label="Categories" optional hint="One per line. Contributors pick one when logging work.">
            <Textarea rows={4} value={f.categoriesText} onChange={set("categoriesText")} />
          </Field>
        </div>
        <div className="mt-4">
          <Field label="Specification" optional hint="One per line as 'Label: requirement', e.g. 'Sample rate: 48 kHz, 24-bit WAV'.">
            <Textarea rows={6} value={f.specText} onChange={set("specText")} />
          </Field>
        </div>
      </Panel>

      <Panel title="Work and pay">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Work is counted in">
            <Select value={f.unit} onChange={set("unit")}>
              {Object.entries(UNITS).map(([id, u]) => <option key={id} value={id}>{u.many}</option>)}
            </Select>
          </Field>
          <Field label={`Rate per ${unit.one} (${PAYMENT_TERMS.currency})`} optional hint="Pre-fills amounts when reviewing.">
            <Input type="number" min="0" step="0.0001" value={f.rate} onChange={set("rate")} />
          </Field>
          <div className="self-end pb-2">
            <Checkbox plain checked={f.contributorLogging} onChange={(v) => setF({ ...f, contributorLogging: v })}>
              Contributors log their own work
            </Checkbox>
          </div>
        </div>
        <p className="mt-2 text-xs text-ink-500">
          Untick when the work happens on a client platform and you record it yourself under Review.
        </p>
        <div className="mt-4">
          <Field label="Payment, as contributors read it" hint="e.g. 'US$0.40 per accepted minute of audio, paid monthly.'">
            <Input value={f.payment} onChange={set("payment")} />
          </Field>
        </div>
      </Panel>

      <Panel title="Application questions">
        <QuestionsEditor questions={f.questions} onChange={(questions) => setF({ ...f, questions })} />
      </Panel>

      <Panel
        title={`Project terms${isNew ? "" : ` (version ${project.consent.version}${termsChanged ? `, saving makes ${Number(project.consent.version) + 1}` : ""})`}`}
        action={
          <button
            type="button"
            className="text-sm text-accent-700 hover:underline"
            onClick={() => {
              if (window.confirm("Replace these terms with the standard starting terms?")) {
                const std = standardConsent();
                setF({ ...f, consent: { ...f.consent, notice: std.notice, items: std.items } });
              }
            }}
          >
            Use standard terms
          </button>
        }
      >
        <p className="mb-4 text-sm text-ink-600">
          Contributors agree to these when applying. Replace every [bracketed placeholder] before
          opening. Each saved change makes a new version, and approved contributors agree again.
        </p>
        <TermsEditor consent={f.consent} onChange={(consent) => setF({ ...f, consent })} />
      </Panel>

      <Panel title="Who we're looking for">
        <p className="mb-4 text-sm text-ink-600">
          Used to search the contributor pool. Not shown to contributors.
        </p>
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Language" optional><Input value={f.target.language || ""} onChange={setTarget("language")} placeholder="e.g. Spanish" /></Field>
          <Field label="Variety or dialect" optional><Input value={f.target.region || ""} onChange={setTarget("region")} placeholder="e.g. Spain" /></Field>
          <Field label="At least" optional>
            <Select value={f.target.level || ""} onChange={setTarget("level")}>
              <option value="">Any level</option>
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
          <Field label="Has" optional>
            <Select value={f.target.equipment || ""} onChange={setTarget("equipment")}>
              <option value="">Anything</option>
              {EQUIPMENT.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
        </div>
        <div className="mt-4">
          <Button type="button" variant="secondary" onClick={() => onFindContributors(fromForm(f).target)}>
            Find matching contributors
          </Button>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center gap-3">
        <Button type="submit" loading={busy}>{isNew ? "Create project" : "Save changes"}</Button>
        {!isNew && project.status === "draft" && !hasActivity && (
          <Button type="button" variant="secondary" onClick={remove} disabled={busy}>Delete draft</Button>
        )}
        <Notice tone="error">{error}</Notice>
      </div>
    </form>
  );
}

export default function ProjectsTab({ applications, submissions, onFindContributors }) {
  const { projects } = useAuth();
  const [editing, setEditing] = useState(null); // null, "new" or a slug

  if (editing) {
    const project = editing === "new" ? null : projects.find((p) => p.slug === editing);
    return (
      <ProjectEditor
        key={editing}
        project={project}
        slugs={projects.map((p) => p.slug)}
        hasActivity={
          !!project &&
          (applications.some((a) => a.project === project.slug) || submissions.some((s) => s.project === project.slug))
        }
        onDone={() => setEditing(null)}
        onFindContributors={onFindContributors}
      />
    );
  }

  return (
    <Panel
      title={`Projects (${projects.length})`}
      action={
        <Button onClick={() => setEditing("new")}>
          <Plus size={15} aria-hidden="true" /> New project
        </Button>
      }
    >
      {projects.length === 0 ? (
        <p className="text-sm text-ink-500">
          No projects yet. Create one as a draft, fill in the brief and terms, then open it.
        </p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {projects.map((p) => {
            const apps = applications.filter((a) => a.project === p.slug);
            const waiting = apps.filter((a) => a.status === "applied").length;
            const approved = apps.filter((a) => a.status === "approved").length;
            const pending = submissions.filter((s) => s.project === p.slug && s.status === "pending").length;
            return (
              <li key={p.slug} className="flex flex-wrap items-start justify-between gap-3 py-4 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-ink-900">
                    {p.title} <StatusPill status={p.status} />
                  </p>
                  <p className="mt-0.5 text-xs text-ink-500">
                    {[p.kind, p.location, `created ${formatDate(p.createdAt)}`].filter(Boolean).join(" · ")}
                  </p>
                  <p className="mt-1 text-sm text-ink-700">
                    {approved} approved · {waiting} waiting · {pending} entries to review
                    {p.rate !== null && ` · ${PAYMENT_TERMS.currency} ${p.rate} per ${UNITS[p.unit].one}`}
                  </p>
                </div>
                <div className="flex gap-4 text-sm">
                  <Link to={`/user/projects/${p.slug}`} className="text-accent-700 hover:underline">View</Link>
                  <button type="button" onClick={() => setEditing(p.slug)} className="font-medium text-accent-700 hover:underline">
                    Edit
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
