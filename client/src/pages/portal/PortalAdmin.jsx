import { useCallback, useEffect, useMemo, useState } from "react";
import { ExternalLink } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { PAYOUT_METHOD_LABELS, useAuth, describePayout, formatAmounts, formatDate, formatMoney, periodLabel } from "../../lib/portal";
import { UNITS, formatQuantity } from "../../lib/projects";
import { summarise } from "../../lib/usePortalData";
import { PAYMENT_TERMS } from "../../data/portal";
import {
  AVAILABILITY, EQUIPMENT, LEVELS, SKILLS,
  availabilityLabel, describeLanguage, describePair, equipmentLabel, skillLabel,
} from "../../data/contributor";
import PortalLayout from "../../components/portal/PortalLayout";
import ProjectsTab from "../../components/portal/AdminProjects";
import { Field, Input, Notice, Panel, Select, Spinner, StatusPill, Textarea } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

const TABS = [
  { id: "contributors", label: "Contributors" },
  { id: "projects", label: "Projects" },
  { id: "applications", label: "Applications" },
  { id: "review", label: "Review" },
  { id: "payments", label: "Payments" },
];

const APPLICATION_STATUSES = ["applied", "approved", "paused", "rejected", "withdrawn"];
const REVIEW_STATUSES = ["pending", "accepted", "partial", "rejected"];

const filterClass = "rounded-md border border-ink-300 px-2 py-1 text-sm";

function whatsappLink(phone) {
  return `https://wa.me/${(phone || "").replace(/\D/g, "")}`;
}

/** slug -> title, for projects the admin can see (all of them). */
function useProjectTitle() {
  const { findProject } = useAuth();
  return (slug) => findProject(slug)?.title || slug;
}

/** What a quantity earns at the project's rate, or "" if it has none. */
function amountFor(project, quantity) {
  if (!project || project.rate === null || quantity === "" || quantity === null) return "";
  return String(Math.round(Number(quantity) * project.rate * 100) / 100);
}

function useAdminData() {
  const [data, setData] = useState({
    profiles: [],
    applications: [],
    submissions: [],
    payments: [],
    payouts: {},
    loaded: false,
    error: "",
  });

  const reload = useCallback(async () => {
    const results = await Promise.all([
      supabase.from("profiles").select("*").order("created_at", { ascending: false }),
      supabase.from("applications").select("*").order("created_at", { ascending: false }),
      supabase.from("submissions").select("*").order("created_at", { ascending: false }),
      supabase.from("payments").select("*").order("paid_on", { ascending: false }),
      supabase.from("payout_details").select("*"),
    ]);
    const [pr, ap, su, pa, po] = results;
    setData({
      profiles: pr.data ?? [],
      applications: ap.data ?? [],
      submissions: su.data ?? [],
      payments: pa.data ?? [],
      payouts: Object.fromEntries((po.data ?? []).map((row) => [row.user_id, row])),
      loaded: true,
      error: results.find((r) => r.error)?.error.message || "",
    });
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  return { ...data, reload };
}

/** Contact, location and payout details for one contributor. */
/** Opens a contributor's CV through a short-lived signed link. */
function CvLink({ path }) {
  const [error, setError] = useState("");
  const open = async () => {
    const tab = window.open("", "_blank");
    const { data, error: signError } = await supabase.storage.from("cvs").createSignedUrl(path, 300);
    if (signError) {
      tab?.close();
      setError(signError.message);
    } else if (tab) tab.location.href = data.signedUrl;
  };
  return (
    <span>
      <button type="button" onClick={open} className="text-accent-700 hover:underline">Open CV</button>
      {error && <span className="ml-2 text-xs text-signal-error">{error}</span>}
    </span>
  );
}

function ContactLines({ profile, payout }) {
  return (
    <div className="mt-2 grid gap-x-6 gap-y-1 text-sm text-ink-700 sm:grid-cols-2">
      <p>
        <a href={whatsappLink(profile.phone)} target="_blank" rel="noreferrer" className="text-accent-700 hover:underline">
          {profile.phone}
        </a>
        {" · "}
        <a href={`mailto:${profile.email}`} className="text-accent-700 hover:underline">{profile.email}</a>
      </p>
      <p>{[profile.city, profile.country].filter(Boolean).join(", ")}</p>
      <p className="sm:col-span-2">
        {payout ? describePayout(payout) : <span className="text-ink-500">No payment details yet</span>}
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------------ */

function ApplicationRow({ application, profile, payout, onSaved }) {
  const [status, setStatus] = useState(application.status);
  const [folder, setFolder] = useState(application.drive_folder_url || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dirty = status !== application.status || folder !== (application.drive_folder_url || "");
  const { findProject } = useAuth();
  const project = findProject(application.project);

  const save = async () => {
    setBusy(true);
    const { error: updateError } = await supabase
      .from("applications")
      .update({ status, drive_folder_url: folder.trim() || null })
      .eq("id", application.id);
    setBusy(false);
    setError(updateError?.message || "");
    if (!updateError) onSaved();
  };

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-ink-900">{profile?.full_name || profile?.email}</p>
          <p className="text-xs text-ink-500">
            {project?.title || application.project} · applied {formatDate(application.created_at)}
          </p>
        </div>
        <StatusPill status={application.status} />
      </div>

      {profile && <ContactLines profile={profile} payout={payout} />}

      {project && (
        <dl className="mt-2 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {project.questions.map((q) => {
            const value = application.answers?.[q.key];
            return (
              <div key={q.key}>
                <dt className="text-xs text-ink-500">{q.label}</dt>
                <dd className="text-ink-800">{(Array.isArray(value) ? value.join(", ") : value) ?? "Not answered"}</dd>
              </div>
            );
          })}
        </dl>
      )}

      <div className="mt-3 grid gap-3 sm:grid-cols-[10rem_1fr_auto] sm:items-end">
        <Field label="Status">
          <Select value={status} onChange={(e) => setStatus(e.target.value)}>
            {APPLICATION_STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </Select>
        </Field>
        <Field label="Work folder or link" optional>
          <Input type="url" value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="https://..." />
        </Field>
        <Button onClick={save} loading={busy} disabled={!dirty}>Save</Button>
      </div>
      <div className="mt-2"><Notice tone="error">{error}</Notice></div>
    </li>
  );
}

function ApplicationsTab({ applications, byId, payouts, reload }) {
  const { projects } = useAuth();
  const [project, setProject] = useState("all");
  const [status, setStatus] = useState("applied");
  const shown = applications.filter(
    (a) => (project === "all" || a.project === project) && (status === "all" || a.status === status)
  );

  return (
    <Panel
      title={`Applications (${shown.length})`}
      action={
        <div className="flex flex-wrap gap-2">
          <select value={project} onChange={(e) => setProject(e.target.value)} className={filterClass} aria-label="Project">
            <option value="all">All projects</option>
            {projects.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={filterClass} aria-label="Status">
            {["all", ...APPLICATION_STATUSES].map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      }
    >
      {shown.length === 0 ? (
        <p className="text-sm text-ink-500">None.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {shown.map((a) => (
            <ApplicationRow
              key={`${a.id}-${a.updated_at}`}
              application={a}
              profile={byId[a.user_id]}
              payout={payouts[a.user_id]}
              onSaved={reload}
            />
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ------------------------------------------------------------------------ */

const LEVEL_RANK = Object.fromEntries(LEVELS.map((l, i) => [l.id, i]));
const norm = (v) => (v || "").trim().toLowerCase();
const EMPTY_FILTERS = {
  language: "", region: "", level: "fluent", pairFrom: "", pairTo: "",
  skill: "", equipment: "", country: "", availability: "", text: "",
};

/** Does a profile match the search? Language, variety and level apply to one language entry together. */
function matches(p, f) {
  if (!p.full_name) return false;
  if (f.language || f.region) {
    const ok = (p.languages || []).some(
      (l) =>
        (!f.language || norm(l.language).includes(norm(f.language))) &&
        (!f.region || norm(l.region).includes(norm(f.region)) || norm(l.dialect).includes(norm(f.region))) &&
        (LEVEL_RANK[l.level] ?? 9) <= LEVEL_RANK[f.level]
    );
    if (!ok) return false;
  }
  if (f.pairFrom || f.pairTo) {
    const ok = (p.translation_pairs || []).some(
      (x) => (!f.pairFrom || norm(x.from).includes(norm(f.pairFrom))) && (!f.pairTo || norm(x.to).includes(norm(f.pairTo)))
    );
    if (!ok) return false;
  }
  if (f.skill && !(p.skills || []).includes(f.skill)) return false;
  if (f.equipment && !(p.equipment || []).includes(f.equipment)) return false;
  if (f.country && p.country !== f.country) return false;
  if (f.availability && p.availability !== f.availability) return false;
  if (f.text) {
    const hay = norm([p.full_name, p.email, p.city, p.experience, p.heard_from].join(" "));
    if (!hay.includes(norm(f.text))) return false;
  }
  return true;
}

function csvCell(value) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(rows, applications, projectTitle) {
  const header = [
    "Name", "Email", "Phone", "Country", "City", "Timezone", "Languages", "Translation pairs",
    "Skills", "Equipment", "Availability", "Experience", "Portfolio", "CV on file", "Heard from", "Projects", "Joined",
  ];
  const lines = rows.map((p) => [
    p.full_name, p.email, p.phone, p.country, p.city, p.timezone,
    (p.languages || []).map(describeLanguage).join("; "),
    (p.translation_pairs || []).map(describePair).join("; "),
    (p.skills || []).map(skillLabel).join("; "),
    (p.equipment || []).map(equipmentLabel).join("; "),
    p.availability ? availabilityLabel(p.availability) : "",
    p.experience, p.portfolio_url, p.cv_path ? "Yes" : "", p.heard_from,
    applications.filter((a) => a.user_id === p.id).map((a) => `${projectTitle(a.project)}: ${a.status}`).join("; "),
    formatDate(p.created_at),
  ]);
  const csv = [header, ...lines].map((r) => r.map(csvCell).join(",")).join("\r\n");
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = `contributors-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

function CountsByLanguage({ profiles }) {
  const counts = {};
  for (const p of profiles) {
    if (!p.full_name) continue;
    for (const l of p.languages || []) {
      if (l.level === "working") continue;
      const key = l.region ? `${l.language} (${l.region})` : l.language;
      counts[key] = (counts[key] || 0) + 1;
    }
  }
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  if (!top.length) return null;
  return (
    <Panel title="Native and fluent speakers on file">
      <div className="flex flex-wrap gap-2">
        {top.map(([name, n]) => (
          <span key={name} className="rounded bg-ink-50 px-2 py-1 text-xs text-ink-700">
            {name} <strong className="tabular-nums text-ink-950">{n}</strong>
          </span>
        ))}
      </div>
    </Panel>
  );
}

/**
 * The contributor pool. Filter to the people a project needs (e.g. native
 * es-ES speakers in Spain with a headset) and export them, or copy their
 * emails to write to them all at once.
 */
function ContributorsTab({ profiles, applications, payouts, initialFilters }) {
  const projectTitle = useProjectTitle();
  const [f, setF] = useState({ ...EMPTY_FILTERS, ...initialFilters });
  const [open, setOpen] = useState(null);
  const [copied, setCopied] = useState(false);
  const set = (key) => (e) => setF({ ...f, [key]: e.target.value });
  const shown = useMemo(() => profiles.filter((p) => matches(p, f)), [profiles, f]);
  const countries = useMemo(
    () => [...new Set(profiles.map((p) => p.country).filter(Boolean))].sort(),
    [profiles]
  );
  const incomplete = profiles.filter((p) => !p.full_name).length;

  const copyEmails = async () => {
    await navigator.clipboard.writeText(shown.map((p) => p.email).join(", "));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <CountsByLanguage profiles={profiles} />

      <Panel title="Find contributors">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Language"><Input value={f.language} onChange={set("language")} placeholder="e.g. Spanish" /></Field>
          <Field label="Variety or dialect"><Input value={f.region} onChange={set("region")} placeholder="e.g. Spain" /></Field>
          <Field label="At least">
            <Select value={f.level} onChange={set("level")}>
              {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
            </Select>
          </Field>
          <Field label="Lives in">
            <Select value={f.country} onChange={set("country")}>
              <option value="">Any country</option>
              {countries.map((c) => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          <Field label="Translates from"><Input value={f.pairFrom} onChange={set("pairFrom")} placeholder="e.g. Urdu" /></Field>
          <Field label="Translates into"><Input value={f.pairTo} onChange={set("pairTo")} placeholder="e.g. English" /></Field>
          <Field label="Work">
            <Select value={f.skill} onChange={set("skill")}>
              <option value="">Any</option>
              {SKILLS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
          <Field label="Has">
            <Select value={f.equipment} onChange={set("equipment")}>
              <option value="">Anything</option>
              {EQUIPMENT.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
          <Field label="Availability">
            <Select value={f.availability} onChange={set("availability")}>
              <option value="">Any</option>
              {AVAILABILITY.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
          <Field label="Name, email, city or experience"><Input value={f.text} onChange={set("text")} /></Field>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setF(EMPTY_FILTERS)}>Clear</Button>
          <Button variant="secondary" onClick={() => downloadCsv(shown, applications, projectTitle)} disabled={!shown.length}>
            Export CSV ({shown.length})
          </Button>
          <Button variant="secondary" onClick={copyEmails} disabled={!shown.length}>
            {copied ? "Copied" : "Copy emails"}
          </Button>
          {incomplete > 0 && (
            <span className="text-xs text-ink-500">{incomplete} signed up without finishing a profile.</span>
          )}
        </div>
      </Panel>

      <Panel title={`Matching (${shown.length})`}>
        {shown.length === 0 ? (
          <p className="text-sm text-ink-500">Nobody matches.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {shown.map((p) => {
              const theirs = applications.filter((a) => a.user_id === p.id);
              const expanded = open === p.id;
              return (
                <li key={p.id} className="py-4 first:pt-0 last:pb-0">
                  <button type="button" onClick={() => setOpen(expanded ? null : p.id)} className="w-full text-left">
                    <p className="text-sm font-medium text-ink-900">
                      {p.full_name}
                      {p.is_admin && <span className="ml-2 text-xs text-accent-700">admin</span>}
                      <span className="font-normal text-ink-500"> · {[p.city, p.country].filter(Boolean).join(", ")}</span>
                    </p>
                    <p className="mt-0.5 text-sm text-ink-700">
                      {(p.languages || []).map(describeLanguage).join(" · ") || "No languages yet"}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-500">
                      {(p.skills || []).map(skillLabel).join(", ")}
                      {p.availability && ` · ${availabilityLabel(p.availability)}`}
                    </p>
                  </button>
                  {expanded && (
                    <div className="mt-3 space-y-2 rounded-md bg-ink-50 p-3 text-sm text-ink-700">
                      <ContactLines profile={p} payout={payouts[p.id]} />
                      {p.translation_pairs?.length > 0 && <p>Translates: {p.translation_pairs.map(describePair).join(", ")}</p>}
                      {p.equipment?.length > 0 && <p>Has: {p.equipment.map(equipmentLabel).join(", ")}</p>}
                      {p.experience && <p className="whitespace-pre-line">Experience: {p.experience}</p>}
                      {p.cv_path && <p><CvLink path={p.cv_path} /></p>}
                      {p.portfolio_url && (
                        <p>
                          <a href={p.portfolio_url} target="_blank" rel="noreferrer" className="text-accent-700 hover:underline">
                            {p.portfolio_url}
                          </a>
                        </p>
                      )}
                      <p className="text-xs text-ink-500">
                        Joined {formatDate(p.created_at)}
                        {p.timezone && ` · ${p.timezone}`}
                        {p.heard_from && ` · heard via ${p.heard_from}`}
                        {" · "}
                        {theirs.length === 0
                          ? "no applications"
                          : theirs.map((a) => `${projectTitle(a.project)}: ${a.status}`).join(", ")}
                      </p>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Panel>
    </>
  );
}

/* ------------------------------------------------------------------------ */

function ReviewRow({ submission, contributor, onSaved }) {
  const s = submission;
  const { findProject } = useAuth();
  const project = findProject(s.project);
  const startQuantity = s.quantity_accepted ?? s.quantity;
  const [values, setValues] = useState({
    status: s.status === "pending" ? "accepted" : s.status,
    quantity_accepted: startQuantity,
    amount: s.amount ?? amountFor(project, startQuantity),
    feedback: s.feedback ?? "",
  });
  // The amount follows the accepted quantity until it is edited by hand.
  const [amountEdited, setAmountEdited] = useState(s.amount !== null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
  const setQuantity = (e) =>
    setValues({
      ...values,
      quantity_accepted: e.target.value,
      amount: amountEdited ? values.amount : amountFor(project, e.target.value),
    });
  const setStatus = (e) => {
    const status = e.target.value;
    setValues({ ...values, status, ...(status === "rejected" && !amountEdited ? { amount: "0" } : {}) });
  };

  const save = async () => {
    setBusy(true);
    const { error: updateError } = await supabase
      .from("submissions")
      .update({
        status: values.status,
        quantity_accepted: values.status === "rejected" ? 0 : Number(values.quantity_accepted),
        amount: values.amount === "" ? null : Number(values.amount),
        currency: PAYMENT_TERMS.currency,
        feedback: values.feedback.trim() || null,
      })
      .eq("id", s.id);
    setBusy(false);
    setError(updateError?.message || "");
    if (!updateError) onSaved();
  };

  return (
    <li className="py-4 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-sm font-medium text-ink-900">
            {contributor?.full_name || contributor?.email}
            {s.category && <span className="font-normal text-ink-600"> · {s.category}</span>}
          </p>
          <p className="text-xs text-ink-500">
            {formatDate(s.created_at)} · {project?.title || s.project} · {formatQuantity(s.quantity, s.unit)}
          </p>
        </div>
        <StatusPill status={s.status} />
      </div>
      {s.notes && <p className="mt-2 text-sm text-ink-700">{s.notes}</p>}
      {s.files_url && (
        <a href={s.files_url} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 text-sm text-accent-700 hover:underline">
          Open files <ExternalLink size={13} aria-hidden="true" />
        </a>
      )}

      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Field label="Result">
          <Select value={values.status} onChange={setStatus}>
            {REVIEW_STATUSES.map((st) => <option key={st} value={st}>{st}</option>)}
          </Select>
        </Field>
        <Field label={`${(UNITS[s.unit] || UNITS.tasks).many} accepted`}>
          <Input type="number" min="0" step="any" value={values.quantity_accepted} onChange={setQuantity} disabled={values.status === "rejected"} />
        </Field>
        <Field label={`Amount (${PAYMENT_TERMS.currency})`} hint={project?.rate != null ? `At ${project.rate} per ${(UNITS[s.unit] || UNITS.tasks).one}` : undefined}>
          <Input
            type="number"
            min="0"
            step="0.01"
            value={values.amount}
            onChange={(e) => {
              setAmountEdited(true);
              set("amount")(e);
            }}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Feedback to contributor">
          <Textarea value={values.feedback} onChange={set("feedback")} placeholder="e.g. Items 3 and 7 missed the spec on background noise; the rest passed." />
        </Field>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <Button onClick={save} loading={busy}>Save review</Button>
        <Notice tone="error">{error}</Notice>
      </div>
    </li>
  );
}

const EMPTY_RECORD = { project: "", user_id: "", category: "", quantity: "", amount: "", notes: "", feedback: "" };

/**
 * Work that happens on a client's platform is recorded here by an admin,
 * already reviewed, instead of being logged by the contributor.
 */
function RecordWork({ applications, byId, onSaved }) {
  const { projects } = useAuth();
  const choices = projects.filter((p) => p.status !== "draft");
  const [v, setV] = useState({ ...EMPTY_RECORD, project: choices.find((p) => !p.contributorLogging)?.slug || choices[0]?.slug || "" });
  const [amountEdited, setAmountEdited] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState("");
  if (!choices.length) return null;

  const project = choices.find((p) => p.slug === v.project);
  const unit = UNITS[project?.unit] || UNITS.tasks;
  const people = applications
    .filter((a) => a.project === v.project && a.status === "approved")
    .map((a) => byId[a.user_id])
    .filter(Boolean)
    .sort((a, b) => (a.full_name || "").localeCompare(b.full_name || ""));
  const set = (key) => (e) => setV({ ...v, [key]: e.target.value });

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    setSaved("");
    const { error: insertError } = await supabase.from("submissions").insert({
      user_id: v.user_id,
      project: v.project,
      category: v.category || null,
      quantity: Number(v.quantity),
      quantity_accepted: Number(v.quantity),
      status: "accepted",
      amount: v.amount === "" ? null : Number(v.amount),
      currency: PAYMENT_TERMS.currency,
      notes: v.notes.trim() || null,
      feedback: v.feedback.trim() || null,
    });
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    setSaved(`Recorded for ${byId[v.user_id]?.full_name}.`);
    setV({ ...EMPTY_RECORD, project: v.project });
    setAmountEdited(false);
    onSaved();
  };

  return (
    <Panel title="Record work">
      <p className="mb-4 text-sm text-ink-600">
        For work done on a client platform: record it here as already accepted. It counts
        towards this month's pay.
      </p>
      <form onSubmit={save} className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Project">
            <Select value={v.project} onChange={(e) => { setV({ ...EMPTY_RECORD, project: e.target.value }); setAmountEdited(false); }}>
              {choices.map((p) => <option key={p.slug} value={p.slug}>{p.title}</option>)}
            </Select>
          </Field>
          <Field label="Contributor" hint={people.length ? undefined : "Nobody is approved on this project yet."}>
            <Select required value={v.user_id} onChange={set("user_id")}>
              <option value="">Choose</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.full_name || p.email}</option>)}
            </Select>
          </Field>
          {project?.categories.length > 0 && (
            <Field label={project.categoriesLabel || "Category"} optional>
              <Select value={v.category} onChange={set("category")}>
                <option value="">None</option>
                {project.categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </Select>
            </Field>
          )}
          <Field label={`${unit.many} accepted`}>
            <Input
              type="number"
              required
              min="0"
              step="any"
              value={v.quantity}
              onChange={(e) =>
                setV({ ...v, quantity: e.target.value, amount: amountEdited ? v.amount : amountFor(project, e.target.value) })
              }
            />
          </Field>
          <Field label={`Amount (${PAYMENT_TERMS.currency})`}>
            <Input
              type="number"
              min="0"
              step="0.01"
              value={v.amount}
              onChange={(e) => {
                setAmountEdited(true);
                set("amount")(e);
              }}
            />
          </Field>
          <Field label="What it covers" optional hint="e.g. 'Week of 7 Dec, platform report'">
            <Input value={v.notes} onChange={set("notes")} />
          </Field>
        </div>
        <Field label="Feedback to contributor" optional>
          <Textarea rows={2} value={v.feedback} onChange={set("feedback")} />
        </Field>
        <div className="flex flex-wrap items-center gap-3">
          <Button type="submit" loading={busy} disabled={!v.user_id}>Record</Button>
          <Notice tone="error">{error}</Notice>
          <Notice tone="success">{saved}</Notice>
        </div>
      </form>
    </Panel>
  );
}

function ReviewTab({ submissions, applications, byId, reload }) {
  const [filter, setFilter] = useState("pending");
  const shown = filter === "all" ? submissions : submissions.filter((s) => s.status === filter);

  return (
    <>
    <RecordWork applications={applications} byId={byId} onSaved={reload} />
    <Panel
      title={`Submissions (${shown.length})`}
      action={
        <select value={filter} onChange={(e) => setFilter(e.target.value)} className="rounded-md border border-ink-300 px-2 py-1 text-sm">
          {["all", ...REVIEW_STATUSES].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
      }
    >
      {shown.length === 0 ? (
        <p className="text-sm text-ink-500">Nothing here.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {shown.map((s) => (
            <ReviewRow key={`${s.id}-${s.reviewed_at}`} submission={s} contributor={byId[s.user_id]} onSaved={reload} />
          ))}
        </ul>
      )}
    </Panel>
    </>
  );
}

/* ------------------------------------------------------------------------ */

const EMPTY_PAYMENT = {
  user_id: "",
  period: "",
  amount: "",
  local_amount: "",
  local_currency: "KES",
  rate_source: "",
  reference: "",
  paid_on: "",
  note: "",
};

/**
 * Payday view. "Owed" lists each contributor's closed months that aren't
 * fully paid (open months are shown but can't be paid yet). Recording a
 * payment ties it to a month, in USD, with the local amount actually sent and
 * the rate used, which the contributor sees on their statement.
 */
function PaymentsTab({ profiles, submissions, payments, payouts, byId, reload }) {
  const [form, setForm] = useState(EMPTY_PAYMENT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });
  const payee = payouts[form.user_id];

  const owed = useMemo(
    () =>
      profiles
        .flatMap((p) =>
          summarise(
            submissions.filter((s) => s.user_id === p.id),
            payments.filter((x) => x.user_id === p.id),
            new Date(),
            payouts[p.id]
          ).statement
            .filter((l) => l.status !== "paid")
            .map((l) => ({ profile: p, ...l }))
        )
        .sort((a, b) => (a.period === b.period ? 0 : a.period < b.period ? -1 : 1)),
    [profiles, submissions, payments, payouts]
  );
  const dueTotals = {};
  for (const l of owed) {
    if (l.status === "due") dueTotals[l.currency] = (dueTotals[l.currency] || 0) + l.outstanding;
  }

  const rate =
    Number(form.amount) > 0 && Number(form.local_amount) > 0
      ? Number(form.local_amount) / Number(form.amount)
      : null;

  const save = async (e) => {
    e.preventDefault();
    setBusy(true);
    const local = form.local_amount !== "";
    const { error: insertError } = await supabase.from("payments").insert({
      user_id: form.user_id,
      period: form.period,
      amount: Number(form.amount),
      currency: PAYMENT_TERMS.currency,
      method: PAYOUT_METHOD_LABELS[payee?.method] || "Bank transfer",
      local_amount: local ? Number(form.local_amount) : null,
      local_currency: local ? form.local_currency : null,
      exchange_rate: local && rate ? Number(rate.toFixed(4)) : null,
      rate_source: local ? form.rate_source.trim() || null : null,
      reference: form.reference.trim().toUpperCase() || null,
      paid_on: form.paid_on || undefined,
      note: form.note.trim() || null,
    });
    setBusy(false);
    setError(insertError?.message || "");
    if (!insertError) {
      setForm(EMPTY_PAYMENT);
      reload();
    }
  };

  return (
    <>
      <Panel
        title="Owed"
        action={<span className="text-sm text-ink-600">Due now: {formatAmounts(dueTotals)}</span>}
      >
        {owed.length === 0 ? (
          <p className="text-sm text-ink-500">Nothing owed.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {owed.map((l) => (
              <li key={`${l.profile.id}-${l.period}-${l.currency}`} className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-ink-900">
                    {l.profile.full_name} · {periodLabel(l.period)}
                  </p>
                  <p className="text-xs text-ink-500">
                    {l.status === "due"
                      ? `Due by ${formatDate(l.payDate)}`
                      : l.status === "carried"
                        ? `Carried over: under the US$${PAYMENT_TERMS.bankTransferMinimum} bank-transfer minimum`
                        : "Month still open"} ·{" "}
                    {payouts[l.profile.id] ? describePayout(payouts[l.profile.id]) : "no payment details yet"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-semibold tabular-nums text-ink-950">
                    {formatMoney(l.outstanding, l.currency)}
                  </span>
                  {l.status === "due" && (
                    <Button
                      variant="secondary"
                      onClick={() =>
                        setForm({
                          ...EMPTY_PAYMENT,
                          user_id: l.profile.id,
                          period: l.period,
                          amount: l.outstanding.toFixed(2),
                          // Kenyan payouts go out in KES at the CBK rate.
                          rate_source: payouts[l.profile.id]?.method === "mpesa" ||
                            payouts[l.profile.id]?.bank_country === "Kenya" ? "CBK mean rate" : "",
                        })
                      }
                    >
                      Pay
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Record a payment">
        <form onSubmit={save} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contributor">
              <Select required value={form.user_id} onChange={set("user_id")}>
                <option value="">Choose</option>
                {profiles.filter((p) => p.full_name).map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </Select>
            </Field>
            <Field label="For the month of">
              <Input type="month" required value={form.period} onChange={set("period")} />
            </Field>
          </div>
          {form.user_id && (
            <Notice tone={payee ? "info" : "error"}>
              {payee
                ? `Pay to: ${describePayout(payee)}`
                : "This contributor hasn't added payment details yet."}
            </Notice>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label={`Amount (${PAYMENT_TERMS.currency})`}>
              <Input type="number" required min="0.01" step="0.01" value={form.amount} onChange={set("amount")} />
            </Field>
            <Field label="Amount sent" hint="What actually went out, if not in USD." optional>
              <Input type="number" min="1" step="1" value={form.local_amount} onChange={set("local_amount")} />
            </Field>
            <Field label="Sent in">
              <Select value={form.local_currency} onChange={set("local_currency")}>
                {["KES", "EUR", "GBP", "PKR", "PLN", "CNY", "INR", "UGX", "TZS", "NGN"].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
          </div>
          {rate && (
            <p className="text-sm text-ink-600">
              Rate: 1 {PAYMENT_TERMS.currency} = {rate.toFixed(2)} {form.local_currency}
            </p>
          )}
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Rate source" hint="Shown to the contributor.">
              <Input value={form.rate_source} onChange={set("rate_source")} />
            </Field>
            <Field label={payee?.method === "mpesa" ? "M-Pesa code" : "Transaction reference"}>
              <Input value={form.reference} onChange={set("reference")} placeholder={payee?.method === "mpesa" ? "e.g. SJK3XXXXXX" : ""} />
            </Field>
            <Field label="Date paid" hint="Leave blank for today.">
              <Input type="date" value={form.paid_on} onChange={set("paid_on")} />
            </Field>
          </div>
          <Field label="Note to contributor" optional>
            <Input value={form.note} onChange={set("note")} />
          </Field>
          <Notice tone="error">{error}</Notice>
          <Button type="submit" loading={busy}>Record payment</Button>
        </form>
      </Panel>

      <Panel title="Recent payments">
        {payments.length === 0 ? (
          <p className="text-sm text-ink-500">None yet.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {payments.slice(0, 50).map((p) => (
              <li key={p.id} className="flex justify-between gap-3 py-2.5 text-sm first:pt-0 last:pb-0">
                <span className="text-ink-800">
                  {formatDate(p.paid_on)} · {byId[p.user_id]?.full_name}
                  {p.period && <span className="text-ink-500"> · {periodLabel(p.period)}</span>}
                  {p.reference && <span className="text-ink-500"> · {p.reference}</span>}
                </span>
                <span className="text-right">
                  <span className="font-medium tabular-nums">{formatMoney(p.amount, p.currency)}</span>
                  {p.local_amount && (
                    <span className="block text-xs text-ink-500">{formatMoney(p.local_amount, p.local_currency)}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}

/* ------------------------------------------------------------------------ */

export default function PortalAdmin() {
  const data = useAdminData();
  const [tab, setTab] = useState("contributors");
  // A search started from a project's "Find matching contributors".
  const [search, setSearch] = useState({ filters: {}, n: 0 });
  const findContributors = (target) => {
    setSearch((prev) => ({ filters: target, n: prev.n + 1 }));
    setTab("contributors");
  };
  const byId = useMemo(
    () => Object.fromEntries(data.profiles.map((p) => [p.id, p])),
    [data.profiles]
  );
  const counts = {
    applications: data.applications.filter((a) => a.status === "applied").length,
    review: data.submissions.filter((s) => s.status === "pending").length,
  };

  return (
    <PortalLayout title="Admin" wide>
      <div className="flex gap-1 border-b border-ink-200">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px border-b-2 px-3 py-2 text-sm font-medium ${
              tab === t.id ? "border-accent-600 text-ink-950" : "border-transparent text-ink-500 hover:text-ink-800"
            }`}
          >
            {t.label}
            {counts[t.id] > 0 && (
              <span className="ml-1.5 rounded bg-accent-50 px-1.5 text-xs text-accent-700">{counts[t.id]}</span>
            )}
          </button>
        ))}
      </div>

      <Notice tone="error">{data.error}</Notice>

      {!data.loaded ? (
        <Spinner />
      ) : (
        <>
          {tab === "applications" && <ApplicationsTab {...data} byId={byId} />}
          {tab === "projects" && (
            <ProjectsTab applications={data.applications} submissions={data.submissions} onFindContributors={findContributors} />
          )}
          {tab === "review" && (
            <ReviewTab submissions={data.submissions} applications={data.applications} byId={byId} reload={data.reload} />
          )}
          {tab === "payments" && <PaymentsTab {...data} byId={byId} />}
          {tab === "contributors" && <ContributorsTab key={search.n} {...data} initialFilters={search.filters} />}
        </>
      )}
    </PortalLayout>
  );
}
