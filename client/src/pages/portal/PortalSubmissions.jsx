import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Check, ExternalLink, Trash2 } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth, applicationFor, hasConsented, formatDate, formatMoney } from "../../lib/portal";
import { UNITS, formatQuantity } from "../../lib/projects";
import { useContributorData } from "../../lib/usePortalData";
import PortalLayout from "../../components/portal/PortalLayout";
import { Field, Input, Notice, Panel, Select, Spinner, StatusPill, Textarea } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

const EMPTY = { project: "", category: "", quantity: "", files_url: "", notes: "" };

function SubmissionForm({ projects, onSaved }) {
  const [params] = useSearchParams();
  const [values, setValues] = useState(() => ({
    ...EMPTY,
    project: (projects.find(p => p.slug === params.get("project")) || projects[0]).slug,
  }));
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const project = projects.find((p) => p.slug === values.project) || projects[0];
  const unit = UNITS[project.unit] || UNITS.tasks;
  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error: insertError } = await supabase.from("submissions").insert({
      project: project.slug,
      category: values.category || null,
      quantity: Number(values.quantity),
      files_url: values.files_url.trim() || null,
      notes: values.notes.trim() || null,
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setValues({ ...EMPTY, project: project.slug });
    setSaved(true);
    onSaved();
  };

  return (
    <form onSubmit={handleSubmit} onChange={() => setSaved(false)} className="space-y-4">
      {projects.length === 1 && <p className="rounded-lg bg-accent-50 px-4 py-3 text-sm font-medium text-accent-700">{project.title}</p>}
      {projects.length > 1 && (
        <Field label="Project">
          <Select value={values.project} onChange={(e) => setValues({ ...EMPTY, project: e.target.value })}>
            {projects.map((p) => (
              <option key={p.slug} value={p.slug}>{p.title}</option>
            ))}
          </Select>
        </Field>
      )}

      {project.categories.length > 0 && (
        <Field label={project.categoriesLabel || "Category"}>
          <Select required value={values.category} onChange={set("category")}>
            <option value="">Choose one</option>
            {project.categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </Field>
      )}

      <Field label={`Number of ${unit.many}`} hint={unit.hint}>
        <Input
          type="number"
          required
          min={project.unit === "minutes" || project.unit === "hours" ? "0.1" : "1"}
          step={project.unit === "minutes" || project.unit === "hours" ? "0.1" : "1"}
          inputMode="decimal"
          value={values.quantity}
          onChange={set("quantity")}
        />
      </Field>

      <Field label="Link to the files" optional>
        <Input type="url" placeholder="https://..." value={values.files_url} onChange={set("files_url")} />
      </Field>

      <Field label="Note for the reviewer" optional>
        <Textarea value={values.notes} onChange={set("notes")} />
      </Field>

      <Notice tone="success">{saved && "Work logged and awaiting review."}</Notice>
      <Notice tone="error">{error}</Notice>
      <Button type="submit" loading={busy} className="w-full sm:w-auto">
        Log work
      </Button>
    </form>
  );
}

function SubmissionItem({ submission, projectTitle, onDelete }) {
  const s = submission;
  const reviewed = s.status !== "pending";
  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-ink-900">
            {projectTitle}
            {s.category && <span className="font-normal text-ink-600"> · {s.category}</span>}
          </p>
          <p className="text-xs text-ink-500">
            {formatDate(s.created_at)} · {formatQuantity(s.quantity, s.unit)}
          </p>
        </div>
        <StatusPill status={s.status} />
      </div>

      {s.notes && <p className="mt-2 text-sm text-ink-700">{s.notes}</p>}

      {reviewed && (
        <p className="mt-2 text-sm text-ink-800">
          Accepted {formatQuantity(s.quantity_accepted, s.unit)}
          {s.amount !== null && ` · ${formatMoney(s.amount, s.currency)}`}
        </p>
      )}
      {s.feedback && (
        <p className="mt-2 rounded-md bg-ink-50 px-3 py-2 text-sm text-ink-700">{s.feedback}</p>
      )}

      {(s.files_url || !reviewed) && (
        <div className="mt-2 flex gap-4 text-sm">
          {s.files_url && (
            <a href={s.files_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-accent-700 hover:underline">
              Files <ExternalLink size={13} aria-hidden="true" />
            </a>
          )}
          {!reviewed && (
            <button onClick={() => onDelete(s)} className="inline-flex min-h-11 items-center gap-1 text-ink-500 hover:text-signal-error">
              <Trash2 size={13} aria-hidden="true" /> Remove
            </button>
          )}
        </div>
      )}
    </li>
  );
}

export default function PortalSubmissions() {
  const { profile, consents, applications, projects, findProject } = useAuth();
  const { submissions, loaded, error, reload } = useContributorData(profile.id);
  const [deleteError, setDeleteError] = useState("");
  // Projects this contributor is approved on, with the current terms agreed.
  const approved = projects.filter(
    (p) =>
      p.open &&
      applicationFor(applications, p.slug)?.status === "approved" &&
      hasConsented(consents, p.slug, p.consent)
  );
  const loggable = approved.filter((p) => p.contributorLogging);

  const handleDelete = async (submission) => {
    if (!window.confirm("Remove this entry? It hasn't been reviewed yet.")) return;
    const { error: removeError } = await supabase.from("submissions").delete().eq("id", submission.id);
    setDeleteError(removeError?.message || "");
    reload();
  };

  const checklistProjects = loggable.filter((p) => p.checklist.length);
  const aside = checklistProjects.length ? (
    <>
      {checklistProjects.map((p) => (
        <Panel key={p.slug} title={checklistProjects.length > 1 ? `Before you log: ${p.title}` : "Before you log work"}>
          <ul className="space-y-2.5">
            {p.checklist.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-ink-700">
                <Check size={16} className="mt-0.5 shrink-0 text-accent-600" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <Link to={`/user/projects/${p.slug}`} className="mt-4 inline-block text-sm font-medium text-accent-700 hover:underline">
            Full brief
          </Link>
        </Panel>
      ))}
    </>
  ) : null;

  return (
    <PortalLayout title="Submissions" intro="Track your work from submission to review." aside={aside}>
      <Panel title="Log work">
        {loggable.length > 0 ? (
          <SubmissionForm projects={loggable} onSaved={reload} />
        ) : approved.length > 0 ? (
          <p className="text-[15px] text-ink-700">
            We record your work from the project platform. Reviews and earnings appear below.
          </p>
        ) : (
          <p className="text-[15px] text-ink-700">
            You can log work once you're accepted on a project.{" "}
            <Link to="/user/projects" className="font-medium text-accent-700 hover:underline">See open projects</Link>
          </p>
        )}
      </Panel>

      <Panel title="Your work">
        <Notice tone="error">{error || deleteError}</Notice>
        {error ? null : !loaded ? (
          <Spinner />
        ) : submissions.length === 0 ? (
          <p className="text-[15px] text-ink-500">Your entries, feedback and accepted earnings will appear here.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {submissions.map((s) => (
              <SubmissionItem
                key={s.id}
                submission={s}
                projectTitle={findProject(s.project)?.title || s.project}
                onDelete={handleDelete}
              />
            ))}
          </ul>
        )}
      </Panel>
    </PortalLayout>
  );
}
