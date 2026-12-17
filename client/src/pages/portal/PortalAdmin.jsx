import { transferDetails } from "../../lib/bankTransfer";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Users, FolderOpen, Inbox, ListChecks, Wallet, ChevronDown, UserCog } from "lucide-react";
import { allRows } from "../../lib/allRows";
import { supabase } from "../../lib/supabase";
import { AuthContext, isProfileComplete, PAYOUT_METHOD_LABELS, useAuth, describePayout, formatAmounts, formatDate, formatMoney, periodLabel } from "../../lib/portal";
import { UNITS, formatQuantity } from "../../lib/projects";
import { summarise } from "../../lib/usePortalData";
import { PAYMENT_TERMS, ROSTER_CONSENT } from "../../data/portal";
import {
  AVAILABILITY, EQUIPMENT, LEVELS, SKILLS,
  availabilityLabel, describeLanguage, describePair, equipmentLabel, skillLabel,
} from "../../data/contributor";
import PortalLayout from "../../components/portal/PortalLayout";
import ProjectsTab from "../../components/portal/AdminProjects";
import TeamTab from "../../components/portal/AdminTeam";
import { Field, Input, Notice, Panel, Select, Spinner, StatusPill, Textarea } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

const TABS = [
  { id: "contributors", icon: Users, label: "Contributors" },
  { id: "projects", icon: FolderOpen, label: "Projects" },
  { id: "team", icon: UserCog, label: "Team" },
  { id: "applications", icon: Inbox, label: "Applications" },
  { id: "review", icon: ListChecks, label: "Review" },
  { id: "payments", icon: Wallet, label: "Payments" },
];

// What a project manager sees: their projects' applications and work.
const MANAGER_TABS = ["applications", "review"];

const APPLICATION_STATUSES = ["applied", "approved", "paused", "rejected", "withdrawn"];
const REVIEW_STATUSES = ["pending", "accepted", "partial", "rejected"];

const filterClass = "min-h-11 max-w-full rounded-lg border border-ink-300 bg-white px-3 text-sm";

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

function useAdminData(includePayments) {
  const request = useRef(0);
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
    const current = ++request.current;
    const results = await Promise.all([
      allRows(() => supabase.from("profiles").select("*").order("created_at", { ascending: false }).order("id")),
      allRows(() => supabase.from("applications").select("*").order("created_at", { ascending: false }).order("id")),
      allRows(() => supabase.from("submissions").select("*").order("created_at", { ascending: false }).order("id")),
      includePayments ? allRows(() => supabase.from("payments").select("*").order("paid_on", { ascending: false }).order("id")) : { data: [] },
      includePayments ? allRows(() => supabase.from("payout_details").select("*").order("user_id")) : { data: [] },
      allRows(() => supabase.from("consents")
        .select("user_id,accepted,form_version,id")
        .eq("form", ROSTER_CONSENT.form).eq("item_key", "new_projects").order("id")),
    ]);
    if (current !== request.current) return;
    const [pr, ap, su, pa, po, alerts] = results;
    // Entries are append-only. The last decision supersedes earlier choices.
    const alertOptIn = new Map((alerts.data || []).map(row => [
      row.user_id, row.accepted && row.form_version === ROSTER_CONSENT.version,
    ]));
    setData({
      profiles: pr.data ?? [],
      alertOptIn,
      applications: ap.data ?? [],
      submissions: su.data ?? [],
      payments: pa.data ?? [],
      payouts: Object.fromEntries((po.data ?? []).map((row) => [row.user_id, row])),
      loaded: true,
      includePayments,
      error: results.find((r) => r.error)?.error.message || "",
    });
  }, [includePayments]);

  useEffect(() => {
    reload();
  }, [reload]);

  // Payment data is fetched the first time the Payments tab opens, then kept.
  return { ...data, loaded: data.loaded && (!includePayments || data.includePayments), reload };
}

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

function ContactLines({ profile }) {
  return (
    <div className="mt-2 grid gap-x-6 gap-y-1 text-sm text-ink-700 sm:grid-cols-2">
      <p>
        <a href={whatsappLink(profile.phone)} target="_blank" rel="noreferrer" className="text-accent-700 hover:underline">
          {profile.phone}
        </a>
        {" · "}
        <a href={`mailto:${profile.email}`} className="text-accent-700 hover:underline">{profile.email}</a>
      </p>
      <p>{profile.country}</p>

    </div>
  );
}

/* ------------------------------------------------------------------------ */

function ApplicationRow({ application, profile, onSaved }) {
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

      {profile && <>
        <ContactLines profile={profile} />
        {profile.cv_path && <p className="mt-1 text-sm"><CvLink path={profile.cv_path} /></p>}
        <p className="mt-2 text-sm text-ink-600">
          {[
            profile.languages?.map(describeLanguage).join(", "),
            profile.skills?.map(skillLabel).join(", "),
            profile.availability && availabilityLabel(profile.availability),
          ].filter(Boolean).join(" / ")}
        </p>
      </>}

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

function ApplicationsTab({ applications, byId, reload }) {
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
        <p className="text-sm text-ink-500">No applications match these filters.</p>
      ) : (
        <ul className="divide-y divide-ink-100">
          {shown.map((a) => (
            <ApplicationRow
              key={`${a.id}-${a.updated_at}`}
              application={a}
              profile={byId[a.user_id]}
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
    const hay = norm([p.full_name, p.email, p.country, p.experience, p.heard_from].join(" "));
    if (!hay.includes(norm(f.text))) return false;
  }
  return true;
}

function csvCell(value) {
  const raw = String(value ?? "");
  const text = /^\s*[=+@-]/.test(raw) ? "'" + raw : raw;
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

function downloadCsv(rows, applications, projectTitle, alertOptIn) {
  const header = [
    "Name", "Email", "Phone", "Country", "Timezone", "Languages", "Translation pairs",
    "Skills", "Equipment", "Availability", "Experience", "Portfolio", "CV on file", "Heard from", "Projects", "Joined", "Project alerts",
  ];
  const lines = rows.map((p) => [
    p.full_name, p.email, p.phone, p.country, p.timezone,
    (p.languages || []).map(describeLanguage).join("; "),
    (p.translation_pairs || []).map(describePair).join("; "),
    (p.skills || []).map(skillLabel).join("; "),
    (p.equipment || []).map(equipmentLabel).join("; "),
    p.availability ? availabilityLabel(p.availability) : "",
    p.experience, p.portfolio_url, p.cv_path ? "Yes" : "", p.heard_from,
    applications.filter((a) => a.user_id === p.id).map((a) => `${projectTitle(a.project)}: ${a.status}`).join("; "),
    formatDate(p.created_at), alertOptIn.get(p.id) ? "Yes" : "No",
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
  if (!top.length) return <p className="text-sm text-ink-600">No native or fluent languages on file yet.</p>;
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
function ContributorsTab({ profiles, applications, alertOptIn, initialFilters }) {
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
  const incomplete = profiles.filter(p => !isProfileComplete(p)).length;
  const recipients = shown.filter(p => p.email && isProfileComplete(p) && alertOptIn.get(p.id));
  const [copyError, setCopyError] = useState("");

  const copyEmails = async () => {
    setCopyError("");
    try {
      await navigator.clipboard.writeText(recipients.map(p => p.email).join(", "));
    } catch {
      setCopyError("Could not copy the addresses. Check clipboard permissions.");
      return;
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <details className="portal-disclosure">
        <summary>Language coverage</summary>
        <CountsByLanguage profiles={profiles} />
      </details>

      <Panel title="Find contributors">
        <Field label="Search the roster">
          <Input type="search" value={f.text} onChange={set("text")} placeholder="Name, email, country or experience" />
        </Field>
        <details className="portal-disclosure mt-4" open={Object.values(initialFilters).some(Boolean) || undefined}>
          <summary>Language, location and work filters{Object.keys(EMPTY_FILTERS).some(key => key !== "text" && f[key] !== EMPTY_FILTERS[key]) && " (active)"}</summary>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Field label="Language"><Input value={f.language} onChange={set("language")} placeholder="e.g. Spanish" /></Field>
          <Field label="Variety or dialect"><Input value={f.region} onChange={set("region")} placeholder="e.g. Spain" /></Field>
          <Field label="Minimum proficiency">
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
          <Field label="Type of work">
            <Select value={f.skill} onChange={set("skill")}>
              <option value="">Any</option>
              {SKILLS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
            </Select>
          </Field>
          <Field label="Equipment">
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
        </div>
        </details>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button variant="secondary" onClick={() => setF(EMPTY_FILTERS)}>Clear filters</Button>
          <Button variant="secondary" onClick={() => downloadCsv(shown, applications, projectTitle, alertOptIn)} disabled={!shown.length}>
            Export CSV ({shown.length})
          </Button>
          <Button variant="secondary" onClick={copyEmails} disabled={!recipients.length}>
            {copied ? "Copied" : `Copy alert emails (${recipients.length})`}
          </Button>
          <p className="w-full text-xs text-ink-600">CSV includes all matches for internal use. Copy alert emails includes only complete profiles with project alerts enabled. Use BCC for group emails.</p>
          {incomplete > 0 && (
            <span className="text-xs text-ink-500">{incomplete} signed up without finishing a profile.</span>
          )}
        </div>
      </Panel>

      <Notice tone="error">{copyError}</Notice>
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
                  <button type="button" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : p.id)} className="w-full text-left">
                    <p className="text-sm font-medium text-ink-900">
                      <ChevronDown size={16} className={expanded ? "float-right rotate-180" : "float-right"} />{p.full_name}
                      {p.is_admin && <span className="ml-2 text-xs text-accent-700">admin</span>}
                      <span className="font-normal text-ink-500"> · {p.country}</span>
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
                      <ContactLines profile={p} />
                      <p>Project alerts {alertOptIn.get(p.id) ? "enabled" : "off"}</p>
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
  // Project managers can't set amounts: the database works them out from the
  // project rate, and without a rate leaves them for an admin.
  const amountLocked = !useAuth().profile.is_admin;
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
    setValues({ ...values, status });
  };

  const save = async () => {
    const payable = ["accepted", "partial"].includes(values.status);
    const quantity = Number(values.quantity_accepted);
    if (payable && ["items", "tasks"].includes(s.unit) && !Number.isInteger(quantity)) {
      setError("Use a whole number of items or tasks.");
      return;
    }
    if (payable && (quantity <= 0 || quantity > Number(s.quantity))) {
      setError("Accepted quantity must be positive and cannot exceed the submitted quantity.");
      return;
    }
    if (!amountLocked && payable && (values.amount === "" || Number(values.amount) < 0)) {
      setError("Enter the amount earned for this review.");
      return;
    }
    setBusy(true);
    const review = {
      status: values.status,
      quantity_accepted: payable ? quantity : values.status === "pending" ? null : 0,
      currency: PAYMENT_TERMS.currency,
      feedback: values.feedback.trim() || null,
    };
    if (!amountLocked) review.amount = payable ? Number(values.amount) : values.status === "pending" ? null : 0;
    const { error: updateError } = await supabase
      .from("submissions")
      .update(review)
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
          <Input type="number" min="0" step="any" value={values.status === "rejected" ? 0 : values.status === "pending" ? "" : values.quantity_accepted} onChange={setQuantity} disabled={["rejected", "pending"].includes(values.status)} />
        </Field>
        <Field label={`Amount (${PAYMENT_TERMS.currency})`} hint={project?.rate != null
          ? `At ${project.rate} per ${(UNITS[s.unit] || UNITS.tasks).one}`
          : amountLocked ? "No project rate: an admin sets the amount." : undefined}>
          <Input
            type="number"
            min="0"
            step="0.01"
            disabled={amountLocked || ["rejected", "pending"].includes(values.status)}
            value={values.status === "rejected" ? 0 : values.status === "pending" ? ""
              : amountLocked ? (project?.rate != null ? amountFor(project, values.quantity_accepted) : s.amount ?? "") : values.amount}
            onChange={(e) => {
              setAmountEdited(true);
              set("amount")(e);
            }}
          />
        </Field>
      </div>
      <div className="mt-3">
        <Field label="Feedback to contributor" optional>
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
  const { projects, profile } = useAuth();
  const amountLocked = !profile.is_admin;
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
      amount: amountLocked || v.amount === "" ? null : Number(v.amount),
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
    <details className="portal-disclosure">
      <summary>Record work completed on another platform</summary>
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
              min={["tasks", "items"].includes(project.unit) ? 1 : 0.1}
              step={["tasks", "items"].includes(project.unit) ? 1 : 0.1}
              value={v.quantity}
              onChange={(e) =>
                setV({ ...v, quantity: e.target.value, amount: amountEdited ? v.amount : amountFor(project, e.target.value) })
              }
            />
          </Field>
          <Field label={`Amount (${PAYMENT_TERMS.currency})`}
            hint={amountLocked ? (project.rate != null ? "Worked out from the project rate." : "No project rate: an admin sets the amount.") : undefined}>
            <Input
              type="number"
              min="0"
              step="0.01"
              required={!amountLocked}
              disabled={amountLocked}
              value={amountLocked ? amountFor(project, v.quantity) : v.amount}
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
    </details>
  );
}

function ReviewTab({ submissions, applications, byId, reload }) {
  const { projects } = useAuth();
  const [project, setProject] = useState("all");
  const [filter, setFilter] = useState("pending");
  const shown = submissions.filter(s =>
    (project === "all" || s.project === project) && (filter === "all" || s.status === filter)
  );

  return (
    <>
    <RecordWork applications={applications} byId={byId} onSaved={reload} />
    <Panel
      title={`Submissions (${shown.length})`}
      action={
        <div className="flex max-w-full flex-wrap gap-2">
          <select aria-label="Review project" className={filterClass} value={project} onChange={e => setProject(e.target.value)}>
            <option value="all">All projects</option>
            {projects.map(p => <option key={p.slug} value={p.slug}>{p.title}</option>)}
          </select>
        <select aria-label="Review status" value={filter} onChange={(e) => setFilter(e.target.value)} className={filterClass}>
          {["all", ...REVIEW_STATUSES].map((s) => <option key={s} value={s}>{s}</option>)}
        </select>
        </div>
      }
    >
      {shown.length === 0 ? (
        <p className="text-sm text-ink-500">No submissions match these filters.</p>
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
  const [receipt, setReceipt] = useState("");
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
  // A single bank transfer can cover several months. After its first entry,
  // remaining months may fall below the minimum again.
  const recordable = owed.filter(line => line.currency === PAYMENT_TERMS.currency &&
    (line.status === "due" || line.status === "carried"));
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
    const balance = recordable.find(line => line.profile.id === form.user_id && line.period === form.period);
    if (!payee || !balance) {
      setError("Choose a closed month with an outstanding balance and a saved payment method.");
      return;
    }
    if (Number(form.amount) > Number(balance.outstanding.toFixed(2))) {
      setError("This amount exceeds the remaining balance for that month.");
      return;
    }
    const reference = form.reference.trim().toUpperCase();
    if (reference && payments.some(p => p.user_id === form.user_id && p.period === form.period &&
        p.reference?.trim().toUpperCase() === reference)) {
      setError("That reference is already recorded for this contributor and month.");
      return;
    }
    if (balance.status === "carried" && !window.confirm(
      "This balance is below the bank transfer minimum. Only record it if it was included in a transfer already sent. Continue?"
    )) return;
    setBusy(true);
    const local = form.local_amount !== "";
    const { error: insertError } = await supabase.from("payments").insert({
      user_id: form.user_id,
      period: form.period,
      amount: Number(form.amount),
      currency: PAYMENT_TERMS.currency,
      method: PAYOUT_METHOD_LABELS[payee.method],
      local_amount: local ? Number(form.local_amount) : null,
      local_currency: local ? form.local_currency : null,
      exchange_rate: local && rate ? Number(rate.toFixed(4)) : null,
      rate_source: local ? form.rate_source.trim() || null : null,
      reference: reference || null,
      paid_on: form.paid_on || undefined,
      note: form.note.trim() || null,
    });
    setBusy(false);
    setError(insertError?.message || "");
    if (!insertError) {
      setReceipt(`Recorded ${formatMoney(form.amount, PAYMENT_TERMS.currency)} for ${byId[form.user_id].full_name} for ${periodLabel(form.period)}.`);
      setForm(EMPTY_PAYMENT);
      reload();
    }
  };

  return (
    <>
      <Panel
        title="Outstanding balances"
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
                    {payouts[l.profile.id] ? PAYOUT_METHOD_LABELS[payouts[l.profile.id].method] : "no payment details yet"}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-display font-semibold tabular-nums text-ink-950">
                    {formatMoney(l.outstanding, l.currency)}
                  </span>
                  {l.status === "due" && (
                    <Button
                      variant="secondary"
                      disabled={!payouts[l.profile.id]}
                      onClick={() => {
                        setError("");
                        setReceipt("");
                        document.getElementById("record-payment")?.scrollIntoView({ block: "center" });
                        setForm({
                          ...EMPTY_PAYMENT,
                          user_id: l.profile.id,
                          period: l.period,
                          amount: l.outstanding.toFixed(2),
                          // Kenyan payouts go out in KES at the CBK rate.
                          rate_source: payouts[l.profile.id]?.method === "mpesa" ||
                            payouts[l.profile.id]?.bank_country === "Kenya" ? "CBK mean rate" : "",
                        });
                      }}
                    >
                      Record transfer
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title="Record a payment">
        <Notice tone="success">{receipt}</Notice>
        <p id="record-payment" className="mb-4 text-sm text-ink-600">Record a transfer after sending it through your payment provider. Saving this form only updates the statement.</p>
        <form onSubmit={save} onChange={() => { setReceipt(""); setError(""); }} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Contributor">
              <Select required value={form.user_id} onChange={e => setForm({ ...EMPTY_PAYMENT, user_id: e.target.value })}>
                <option value="">Choose</option>
                {profiles.filter(p => recordable.some(l => l.profile.id === p.id)).map((p) => (
                  <option key={p.id} value={p.id}>{p.full_name}</option>
                ))}
              </Select>
            </Field>
            <Field label="For the month of">
              <Select required value={form.period} disabled={!form.user_id} onChange={set("period")}>
                <option value="">Select a closed month</option>
                {recordable.filter(l => l.profile.id === form.user_id)
                  .map(l => <option key={l.period} value={l.period}>{periodLabel(l.period)} ({formatMoney(l.outstanding, l.currency)}){l.status === "carried" && " - carried over"}</option>)}
              </Select>
            </Field>
          </div>
          {payee?.method === "bank" ? (
            <section className="rounded-lg border border-ink-200 p-4">
              <h3 className="font-semibold">Bank transfer details</h3>
              <dl className="mt-3 grid gap-2 text-sm">
                {transferDetails(payee).map(([label, value]) => (
                  <div key={label} className="grid gap-1 sm:grid-cols-[11rem_1fr]">
                    <dt className="text-ink-500">{label}</dt>
                    <dd className="whitespace-pre-line [overflow-wrap:anywhere]">{value}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : form.user_id && (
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
              <Input type="number" min="0.01" step="0.01" value={form.local_amount} onChange={set("local_amount")} />
            </Field>
            <Field label="Sent in">
              <Select disabled={!form.local_amount} value={form.local_currency} onChange={set("local_currency")}>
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
            <Field label="Rate source" optional hint="Shown to the contributor.">
              <Input disabled={!form.local_amount} value={form.rate_source} onChange={set("rate_source")} />
            </Field>
            <Field label={payee?.method === "mpesa" ? "M-Pesa code" : "Transaction reference"} optional>
              <Input value={form.reference} onChange={set("reference")} placeholder={payee?.method === "mpesa" ? "e.g. SJK3XXXXXX" : ""} />
            </Field>
            <Field label="Date paid" optional hint="Leave blank for today.">
              <Input type="date" value={form.paid_on} onChange={set("paid_on")} />
            </Field>
          </div>
          <Field label="Note to contributor" optional>
            <Input value={form.note} onChange={set("note")} />
          </Field>
          <Notice tone="error">{error}</Notice>
          <Button type="submit" disabled={!payee || !form.period} loading={busy}>Record payment</Button>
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
  const auth = useAuth();
  if (auth.profile.is_admin) return <AdminArea isAdmin />;
  // A project manager works inside their assigned projects only. The database
  // enforces this; narrowing the project list keeps every filter and picker
  // on the page to those projects too.
  const projects = auth.projects.filter((p) => auth.managed.includes(p.slug));
  const scoped = { ...auth, projects, findProject: (slug) => projects.find((p) => p.slug === slug) };
  return (
    <AuthContext.Provider value={scoped}>
      <AdminArea isAdmin={false} managed={auth.managed} />
    </AuthContext.Provider>
  );
}

function AdminArea({ isAdmin, managed = [] }) {
  const tabs = isAdmin ? TABS : TABS.filter((t) => MANAGER_TABS.includes(t.id));
  const [tab, setTab] = useState(tabs[0].id);
  const [paymentsOpened, setPaymentsOpened] = useState(false);
  const loaded = useAdminData(paymentsOpened);
  // A manager can also be a contributor elsewhere; leave their own
  // applications and work on other projects out of this view.
  const data = isAdmin ? loaded : {
    ...loaded,
    applications: loaded.applications.filter((a) => managed.includes(a.project)),
    submissions: loaded.submissions.filter((s) => managed.includes(s.project)),
  };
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
    <PortalLayout title={isAdmin ? "Administration" : "Project management"} wide
      intro={isAdmin
        ? "Manage the contributor pool, project applications, work reviews and payments."
        : "Decide applications, review work and record hours for the projects assigned to you."}
      summary={
        <nav aria-label="Administration" className="admin-sections">
          {tabs.map(({ id, label, icon: Icon }) => (
            <button key={id} type="button" aria-pressed={tab === id} onClick={() => {
              setTab(id);
              if (id === "payments") setPaymentsOpened(true);
            }}>
              <Icon size={18} aria-hidden="true" />
              {label}
              {counts[id] > 0 && !data.error && <span>{counts[id]}</span>}
            </button>
          ))}
        </nav>
      }
    >
      <Notice tone="error">{data.error}</Notice>

      {data.error ? (
        <Button variant="secondary" onClick={data.reload}>Retry loading admin data</Button>
      ) : !data.loaded ? (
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
          {tab === "team" && <TeamTab profiles={data.profiles} />}
          {tab === "payments" && <PaymentsTab {...data} byId={byId} />}
          {tab === "contributors" && <ContributorsTab key={search.n} {...data} initialFilters={search.filters} />}
        </>
      )}
    </PortalLayout>
  );
}
