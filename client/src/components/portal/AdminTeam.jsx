import { useCallback, useEffect, useState } from "react";
import { X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { useAuth } from "../../lib/portal";
import { Field, Input, Notice, Panel, Select, Spinner } from "./Controls";
import { Button } from "../ui/Button";

/*
 * Admin -> Team. Assigns project managers to projects. What a manager can do
 * there is enforced in the database (migration 009), not here.
 */

const missingTable = (error) => ["42P01", "PGRST205"].includes(error?.code);

export default function TeamTab({ profiles }) {
  const { projects } = useAuth();
  const [rows, setRows] = useState(null);
  const [form, setForm] = useState({ email: "", project: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const load = useCallback(async () => {
    const { data, error: loadError } = await supabase
      .from("project_managers")
      .select("project,user_id,created_at")
      .order("created_at");
    if (loadError) {
      setError(missingTable(loadError)
        ? "Project managers need migration 009_project_managers.sql. Apply it, then reload this page."
        : loadError.message);
      setRows([]);
    } else setRows(data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const byId = Object.fromEntries(profiles.map((p) => [p.id, p]));
  const title = (slug) => projects.find((p) => p.slug === slug)?.title || slug;
  const nameOf = (person) => person?.full_name || person?.email || "Unknown account";

  const assign = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    const email = form.email.trim().toLowerCase();
    const person = profiles.find((p) => (p.email || "").toLowerCase() === email);
    if (!person) {
      setError("No account uses that email. Ask them to create one first, then try again.");
      return;
    }
    if (person.is_admin) {
      setError("That person is an admin and already has access to every project.");
      return;
    }
    if (rows.some((r) => r.user_id === person.id && r.project === form.project)) {
      setError("They already manage that project.");
      return;
    }
    setBusy(true);
    const { error: insertError } = await supabase
      .from("project_managers")
      .insert({ user_id: person.id, project: form.project });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setMessage(`${nameOf(person)} now manages ${title(form.project)}.`);
    setForm({ email: "", project: form.project });
    load();
  };

  const remove = async (row) => {
    const person = byId[row.user_id];
    if (!window.confirm(`Remove ${nameOf(person)} from ${title(row.project)}?`)) return;
    setError("");
    setMessage("");
    const { error: deleteError } = await supabase
      .from("project_managers")
      .delete()
      .eq("user_id", row.user_id)
      .eq("project", row.project);
    if (deleteError) setError(deleteError.message);
    else load();
  };

  const people = rows
    ? [...new Set(rows.map((r) => r.user_id))]
        .map((id) => ({ id, person: byId[id], projects: rows.filter((r) => r.user_id === id) }))
        .sort((a, b) => nameOf(a.person).localeCompare(nameOf(b.person)))
    : [];

  return (
    <>
      <Panel title="Assign a project manager">
        <p className="mb-4 text-sm text-ink-600">
          On their projects, a manager can decide applications, see applicants’ profiles and CVs,
          review work and record hours. Amounts come from the project rate. They can’t edit projects,
          see payment details or open other projects. They need to create an account first.
        </p>
        <form onSubmit={assign} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <Field label="Their account email">
            <Input type="email" required list="team-emails" value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })} />
          </Field>
          <datalist id="team-emails">
            {profiles.filter((p) => p.email && !p.is_admin).map((p) => (
              <option key={p.id} value={p.email}>{p.full_name || ""}</option>
            ))}
          </datalist>
          <Field label="Project">
            <Select required value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value })}>
              <option value="">Choose a project</option>
              {projects.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
            </Select>
          </Field>
          <Button type="submit" loading={busy} disabled={rows === null}>Assign</Button>
        </form>
        <div className="mt-4 space-y-2">
          <Notice tone="error">{error}</Notice>
          <Notice tone="success">{message}</Notice>
        </div>
      </Panel>

      <Panel title={`Project managers (${people.length})`}>
        {rows === null ? <Spinner /> : people.length === 0 ? (
          <p className="text-sm text-ink-500">Nobody is assigned yet.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {people.map(({ id, person, projects: assigned }) => (
              <li key={id} className="py-4 first:pt-0 last:pb-0">
                <p className="text-sm font-medium text-ink-900">{nameOf(person)}</p>
                {person?.full_name && <p className="text-xs text-ink-500">{person.email}</p>}
                <ul className="mt-2 flex flex-wrap gap-2">
                  {assigned.map((row) => (
                    <li key={row.project} className="inline-flex items-center gap-1 rounded-full bg-accent-50 py-1 pl-3 pr-1 text-sm text-accent-700">
                      {title(row.project)}
                      <button type="button" onClick={() => remove(row)} aria-label={`Remove from ${title(row.project)}`}
                        className="grid size-7 place-items-center rounded-full hover:bg-accent-100">
                        <X size={14} aria-hidden="true" />
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
