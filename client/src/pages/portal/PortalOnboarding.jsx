import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  useAuth,
  useConsentAnswers,
  consentRows,
  hasConsented,
  profileFormValues,
  profileUpdate,
} from "../../lib/portal";
import { CONTRIBUTOR_AGREEMENT, ROSTER_CONSENT } from "../../data/portal";
import { OnboardingShell } from "../../components/portal/PortalLayout";
import { ContactFields, LanguageFields, WorkFields } from "../../components/portal/ProfileFields";
import ConsentChecklist, { ConsentNotice } from "../../components/portal/ConsentChecklist";
import { Notice } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

const FORM_ID = "onboarding-step";

/** What stops a step from moving on, or "". Contact fields use the browser's own required checks. */
function stepProblem(step, values) {
  if (step === "languages" && !values.languages.some((l) => l.language.trim())) {
    return "Add at least one language you speak.";
  }
  if (step === "work") {
    if (!values.skills.length) return "Choose at least one kind of work.";
    if (!values.availability) return "Choose how many hours a week you could work.";
  }
  return "";
}

/**
 * Becoming a contributor, one short step at a time: about you, languages,
 * work, and the agreement. Nothing is saved until the last step, which saves
 * the profile and records consent together. Existing contributors land here
 * too when their profile is missing something or a form has a new version;
 * their saved details are filled in, and the agreement step is skipped when
 * everything in it is already agreed.
 */
export default function PortalOnboarding() {
  const { user, profile, consents, refresh, signOut } = useAuth();
  const navigate = useNavigate();
  const [values, setValues] = useState(() => profileFormValues(profile));
  const agreement = useConsentAnswers(CONTRIBUTOR_AGREEMENT);
  const roster = useConsentAnswers(ROSTER_CONSENT);
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const needsAgreement = !hasConsented(consents, CONTRIBUTOR_AGREEMENT.form, CONTRIBUTOR_AGREEMENT);
  const needsRoster = !hasConsented(consents, ROSTER_CONSENT.form, ROSTER_CONSENT);
  const returning = Boolean(profile.full_name);

  const steps = [
    {
      id: "about",
      title: "About you",
      intro: returning
        ? "We've added a few questions so we can match you to projects in any country. Your saved details are filled in."
        : "So we can reach you when a project fits.",
    },
    {
      id: "languages",
      title: "Your languages",
      intro: "Projects usually want one regional variety, like Spanish from Spain.",
    },
    { id: "work", title: "What you can do", intro: "Tap all that apply. Many projects train you." },
    (needsAgreement || needsRoster) && {
      id: "agreement",
      title: "The agreement",
      intro: "Tick each point to confirm.",
    },
  ].filter(Boolean);

  const step = steps[index];
  const last = index === steps.length - 1;
  const consentReady =
    (!needsAgreement || agreement.canSubmit) && (!needsRoster || roster.canSubmit);
  const remaining = [
    ...(needsAgreement ? CONTRIBUTOR_AGREEMENT.items : []).filter((i) => i.required && !agreement.answers[i.key]),
    ...(needsRoster ? ROSTER_CONSENT.items : []).filter((i) => i.required && !roster.answers[i.key]),
  ].length;

  const go = (to) => {
    setError("");
    setIndex(to);
    window.scrollTo(0, 0);
  };

  const save = async () => {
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

  const handleSubmit = (e) => {
    e.preventDefault();
    const problem = stepProblem(step.id, values);
    if (problem) {
      setError(problem);
      return;
    }
    if (last) save();
    else go(index + 1);
  };

  const handleSignOut = async () => {
    await signOut();
    navigate("/user/login", { replace: true });
  };

  const submitLabel = !last ? "Continue" : step.id === "agreement" ? "Agree and finish" : "Save and finish";

  const footer = (
    <div className="space-y-3">
      <Notice tone="error">{error}</Notice>
      <div className="flex gap-2.5">
        {index > 0 && (
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Back"
            className="flex h-[52px] w-[52px] shrink-0 items-center justify-center rounded-md border border-ink-200 text-ink-900 hover:bg-ink-50"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
        )}
        <Button
          type="submit"
          form={FORM_ID}
          size="lg"
          variant="ink"
          loading={busy}
          disabled={step.id === "agreement" && !consentReady}
          className="h-[52px] flex-1"
        >
          {submitLabel}
        </Button>
      </div>
      {step.id === "agreement" && remaining > 0 && (
        <p className="text-center text-sm text-ink-600">{remaining} left to confirm</p>
      )}
    </div>
  );

  return (
    <OnboardingShell
      step={index + 1}
      total={steps.length}
      title={step.title}
      intro={step.intro}
      footer={footer}
      onSignOut={handleSignOut}
    >
      <form id={FORM_ID} onSubmit={handleSubmit} noValidate={step.id !== "about"}>
        {step.id === "about" && <ContactFields values={values} onChange={setValues} />}
        {step.id === "languages" && <LanguageFields values={values} onChange={setValues} />}
        {step.id === "work" && (
          <WorkFields values={values} onChange={setValues} userId={user.id} cvPath={profile.cv_path} />
        )}
        {step.id === "agreement" && (
          <>
            <ConsentNotice
              summary={needsAgreement ? "Read the full agreement" : "How we use your information"}
              definitions={[needsAgreement && CONTRIBUTOR_AGREEMENT, needsRoster && ROSTER_CONSENT].filter(Boolean)}
            />
            <div className="mt-2">
              {needsAgreement && (
                <ConsentChecklist definition={CONTRIBUTOR_AGREEMENT} answers={agreement.answers} onChange={agreement.set} />
              )}
              {needsRoster && (
                <ConsentChecklist definition={ROSTER_CONSENT} answers={roster.answers} onChange={roster.set} />
              )}
            </div>
          </>
        )}
      </form>
    </OnboardingShell>
  );
}
