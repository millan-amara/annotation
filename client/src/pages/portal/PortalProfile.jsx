import { useState } from "react";
import { supabase } from "../../lib/supabase";
import { useAuth, formatDate, profileFormValues, profileProblem, profileUpdate, latestConsents, consentRows } from "../../lib/portal";
import { ROSTER_CONSENT } from "../../data/portal";
import { COMPANY } from "../../data/company";
import PortalLayout from "../../components/portal/PortalLayout";
import ProfileFields from "../../components/portal/ProfileFields";
import { Notice, Panel, Switch } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

const FORM_NAMES = { roster: "Privacy", agreement: "Contributor agreement" };

function ProjectAlerts() {
  const { user, consents, refresh } = useAuth();
  const item = ROSTER_CONSENT.items.find(i => i.key === "new_projects");
  const last = latestConsents(consents, ROSTER_CONSENT.form)[item.key];
  const enabled = last?.form_version === ROSTER_CONSENT.version && last.accepted;
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(null);

  async function change(checked) {
    setBusy(true);
    const rows = consentRows(user.id, ROSTER_CONSENT.form, { ...ROSTER_CONSENT, items: [item] }, { [item.key]: checked });
    const { error } = await supabase.from("consents").insert(rows);
    if (!error) await refresh();
    setMessage(error ? { tone: "error", text: error.message } : { tone: "success", text: "Alert preference saved." });
    setBusy(false);
  }

  return (
    <Panel title="Contact preferences">
      <fieldset disabled={busy}>
        <Switch checked={enabled} onChange={change}>{item.title}</Switch>
        <p className="mb-3 text-sm text-ink-600">{item.text}</p>
      </fieldset>
      {message && <Notice tone={message.tone}>{message.text}</Notice>}
    </Panel>
  );
}

/** Sign-in email, join date, and a way to change the password while signed in. */
function AccountCard({ email, memberSince }) {
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState({ tone: "success", text: "" });

  const sendReset = async () => {
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/user/reset-password`,
    });
    setBusy(false);
    setStatus(
      error
        ? { tone: "error", text: error.message }
        : { tone: "success", text: `We've sent a link to ${email}.` }
    );
  };

  return (
    <Panel title="Account">
      <dl className="space-y-3 text-sm">
        <div>
          <dt className="text-xs text-ink-500">Email</dt>
          <dd className="break-all text-ink-900">{email}</dd>
        </div>
        <div>
          <dt className="text-xs text-ink-500">Member since</dt>
          <dd className="text-ink-900">{formatDate(memberSince)}</dd>
        </div>
      </dl>
      <div className="mt-4 space-y-3">
        <Button variant="secondary" onClick={sendReset} loading={busy} className="w-full">
          Change password
        </Button>
        <Notice tone={status.tone}>{status.text}</Notice>
      </div>
    </Panel>
  );
}

export default function PortalProfile() {
  const { user, profile, consents, refresh, findProject } = useAuth();
  const [values, setValues] = useState(() => profileFormValues(profile));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaved(false);
    const problem = profileProblem(values);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");
    const { error: updateError } = await supabase
      .from("profiles")
      .update(profileUpdate(values))
      .eq("id", user.id);
    setBusy(false);
    if (updateError) setError(updateError.message);
    else {
      setSaved(true);
      refresh();
    }
  };

  const history = [...consents].reverse();

  const aside = (
    <>
      <AccountCard email={user.email} memberSince={profile.created_at} />
      <ProjectAlerts />
      <Panel title="Your data">
        <p className="text-sm text-ink-700 leading-relaxed">
          To get a copy of your data, correct it, or delete your account, email{" "}
          <a href={`mailto:${COMPANY.email}`} className="text-accent-700 hover:underline">{COMPANY.email}</a>.
        </p>
      </Panel>
    </>
  );

  return (
    <PortalLayout title="Profile" intro="Keep your contact details, languages and availability up to date so we can match you with projects." aside={aside}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <ProfileFields values={values} onChange={next => { setSaved(false); setValues(next); }} userId={user.id} cvPath={profile.cv_path} />
        <div className="space-y-3">
          <Notice tone="error">{error}</Notice>
          <Notice tone="success">{saved && "Your profile has been saved."}</Notice>
          <Button type="submit" loading={busy}>Save changes</Button>
        </div>
      </form>

      <Panel title="Your consent record">
        <p className="mb-4 text-sm text-ink-600 leading-relaxed">
          Everything you have agreed to, with the wording you saw at the time.
        </p>
        <details><summary className="cursor-pointer py-2 text-sm font-medium text-accent-700">View agreements ({history.length})</summary>
        <ul className="divide-y divide-ink-100">
          {history.map((row) => (
            <li key={row.id} className="py-3 first:pt-0 last:pb-0">
              <p className="text-xs text-ink-500">
                {formatDate(row.created_at)} ·{" "}
                {FORM_NAMES[row.form] || findProject(row.form)?.title || row.form} v{row.form_version} ·{" "}
                <span className={row.accepted ? "text-signal-success" : "text-ink-600"}>
                  {row.accepted ? "Agreed" : "Not agreed / withdrawn"}
                </span>
              </p>
              <p className="mt-1 text-sm text-ink-800">{row.wording}</p>
            </li>
          ))}
        </ul>
        </details>
      </Panel>
    </PortalLayout>
  );
}
