import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../lib/supabase";
import {
  useAuth,
  useConsentAnswers,
  consentRows,
  hasConsented,
  profileFormValues,
  profileProblem,
  profileUpdate,
} from "../../lib/portal";
import { CONTRIBUTOR_AGREEMENT, ROSTER_CONSENT } from "../../data/portal";
import PortalLayout from "../../components/portal/PortalLayout";
import ProfileFields from "../../components/portal/ProfileFields";
import ConsentForm from "../../components/portal/ConsentForm";
import { Notice, Panel } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

/**
 * One pass to become a contributor: the profile we match on, the contributor
 * agreement, and consent to hold the profile. Existing contributors land here
 * too when their profile is missing something or a form has a new version;
 * their saved details are filled in, and forms already agreed are skipped.
 */
export default function PortalOnboarding() {
  const { user, profile, consents, refresh } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => profileFormValues(profile));
  const agreement = useConsentAnswers(CONTRIBUTOR_AGREEMENT);
  const roster = useConsentAnswers(ROSTER_CONSENT);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const needsAgreement = !hasConsented(consents, CONTRIBUTOR_AGREEMENT.form, CONTRIBUTOR_AGREEMENT);
  const needsRoster = !hasConsented(consents, ROSTER_CONSENT.form, ROSTER_CONSENT);
  const returning = Boolean(profile.full_name);
  const canSubmit =
    (!needsAgreement || agreement.canSubmit) && (!needsRoster || roster.canSubmit);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const problem = profileProblem(values);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError("");

    const rows = [
      ...(needsAgreement ? consentRows(user.id, CONTRIBUTOR_AGREEMENT.form, CONTRIBUTOR_AGREEMENT, agreement.answers) : []),
      ...(needsRoster ? consentRows(user.id, ROSTER_CONSENT.form, ROSTER_CONSENT, roster.answers) : []),
    ];
    const saved = await supabase.from("profiles").update(profileUpdate(values)).eq("id", user.id);
    const recorded =
      saved.error || rows.length === 0 ? saved : await supabase.from("consents").insert(rows);

    if (recorded.error) {
      setError(recorded.error.message);
      setBusy(false);
      return;
    }
    await refresh();
    navigate("/user/dashboard", { replace: true });
  };

  return (
    <PortalLayout title={returning ? "Update your contributor profile" : "Create your contributor profile"}>
      <form onSubmit={handleSubmit} className="space-y-6">
        <p className="text-sm text-ink-700 leading-relaxed">
          {returning
            ? "We've added questions about languages and skills, so we can match you to projects in any country. Your saved details are filled in below."
            : "This takes about five minutes. We use it to match you to projects that need your languages and skills, and contact you when one does."}
        </p>

        <ProfileFields values={values} onChange={setValues} userId={user.id} cvPath={profile.cv_path} />

        {needsAgreement && (
          <Panel title="Contributor agreement">
            <ConsentForm
              definition={CONTRIBUTOR_AGREEMENT}
              answers={agreement.answers}
              onChange={agreement.set}
            />
          </Panel>
        )}

        {needsRoster && (
          <Panel title="Privacy">
            <ConsentForm
              definition={ROSTER_CONSENT}
              answers={roster.answers}
              onChange={roster.set}
              collapsible
            />
          </Panel>
        )}

        <Notice tone="error">{error}</Notice>

        <Button type="submit" size="lg" loading={busy} disabled={!canSubmit} className="w-full sm:w-auto">
          Save and continue
        </Button>
      </form>
    </PortalLayout>
  );
}
