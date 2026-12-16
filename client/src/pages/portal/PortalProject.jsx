import { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import { supabase } from "../../lib/supabase";
import {
  useAuth,
  useConsentAnswers,
  applicationFor,
  applicationMessage,
  cleanAnswers,
  consentRows,
  hasConsented,
  initialAnswers,
  isActiveApplication,
  missingAnswer,
  formatDate,
} from "../../lib/portal";
import PortalLayout from "../../components/portal/PortalLayout";
import { Brief, Terms } from "../../components/portal/ProjectBrief";
import { recruiting } from "../../lib/projects";
import ProjectQuestions from "../../components/portal/ProjectQuestions";
import { Notice, Panel, StatusPill } from "../../components/portal/Controls";
import { Button, ButtonLink } from "../../components/ui/Button";

export default function PortalProject() {
  const { slug } = useParams();
  const { findProject } = useAuth();
  const project = findProject(slug);
  if (!project) return <Navigate to="/user/dashboard" replace />;
  return <ProjectPage project={project} />;
}

/** Questions and terms in one form; applying records both. */
function ApplyForm({ project, previous, onApplied }) {
  const { user } = useAuth();
  const [answers, setAnswers] = useState(() => initialAnswers(project, previous?.answers));
  const consent = useConsentAnswers(project.consent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!recruiting(project)) {
      setError("Applications have now closed.");
      return;
    }
    const missing = missingAnswer(project, answers);
    if (missing) {
      setError(missing);
      return;
    }
    setBusy(true);
    setError("");
    const stored = cleanAnswers(project, answers);
    const applied = previous
      ? await supabase
          .from("applications")
          .update({ status: "applied", answers: stored })
          .eq("id", previous.id)
      : await supabase.from("applications").insert({ project: project.slug, answers: stored });
    const recorded = applied.error
      ? applied
      : await supabase
          .from("consents")
          .insert(consentRows(user.id, project.slug, project.consent, consent.answers));
    setBusy(false);
    if (recorded.error) setError(recorded.error.message);
    else onApplied();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {project.questions.length > 0 && (
        <Panel title="A few questions">
          <ProjectQuestions questions={project.questions} answers={answers} onChange={setAnswers} />
        </Panel>
      )}
      <Panel title="Project terms">
        <Terms project={project} consent={consent} />
      </Panel>
      <Notice tone="error">{error}</Notice>
      <Button type="submit" size="lg" loading={busy} disabled={!consent.canSubmit} className="w-full sm:w-auto">
        Apply to this project
      </Button>
    </form>
  );
}

/** Shown to an approved contributor when the project terms have a new version. */
function UpdatedTerms({ project, onAgreed }) {
  const { user } = useAuth();
  const consent = useConsentAnswers(project.consent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const { error: insertError } = await supabase
      .from("consents")
      .insert(consentRows(user.id, project.slug, project.consent, consent.answers));
    setBusy(false);
    if (insertError) setError(insertError.message);
    else onAgreed();
  };

  return (
    <form onSubmit={handleSubmit}>
      <Panel title="The project terms have changed">
        <p className="mb-2 text-[15px] text-ink-700">Agree to the new terms to keep logging work.</p>
        <Terms project={project} consent={consent} />
        <div className="mt-5 space-y-4">
          <Notice tone="error">{error}</Notice>
          <Button type="submit" loading={busy} disabled={!consent.canSubmit}>Agree to the updated terms</Button>
        </div>
      </Panel>
    </form>
  );
}

function ApplicationPanel({ project, application, onChanged }) {
  const { user, profile } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const withdrawable = ["applied", "approved", "paused"].includes(application.status);

  const handleWithdraw = async () => {
    if (!window.confirm("Withdraw from this project? Work not yet delivered will be left out of what we send.")) return;
    setBusy(true);
    const withdrawn = await supabase
      .from("applications")
      .update({ status: "withdrawn" })
      .eq("id", application.id);
    // Record the withdrawal against every consent item as well.
    const recorded = withdrawn.error
      ? withdrawn
      : await supabase.from("consents").insert(consentRows(user.id, project.slug, project.consent, {}));
    setBusy(false);
    if (recorded.error) setError(recorded.error.message);
    else onChanged();
  };

  return (
    <Panel title="Your application" action={<StatusPill status={application.status} />}>
      <p className="text-sm text-ink-800 leading-relaxed">{applicationMessage(application, profile)}</p>
      <p className="mt-2 text-xs text-ink-500">Applied {formatDate(application.created_at)}</p>

      <dl className="mt-4 space-y-2 text-sm">
        {project.questions.map((q) => {
          const value = application.answers?.[q.key];
          const shown = Array.isArray(value) ? value.join(", ") : value;
          return (
            <div key={q.key}>
              <dt className="text-ink-500">{q.label}</dt>
              <dd className="text-ink-900">{shown || shown === 0 ? shown : "Not answered"}</dd>
            </div>
          );
        })}
      </dl>

      {application.status === "approved" && application.drive_folder_url && (
        <div className="mt-5">
          <ButtonLink href={application.drive_folder_url} target="_blank" rel="noreferrer" variant="secondary">
            Your work folder <ExternalLink size={14} aria-hidden="true" />
          </ButtonLink>
        </div>
      )}

      <div className="mt-4"><Notice tone="error">{error}</Notice></div>
      {withdrawable && (
        <Button variant="secondary" onClick={handleWithdraw} loading={busy} className="mt-4">
          Withdraw from project
        </Button>
      )}
    </Panel>
  );
}

function ProjectPage({ project }) {
  const { applications, consents, refresh } = useAuth();
  const application = applicationFor(applications, project.slug);
  const termsCurrent = hasConsented(consents, project.slug, project.consent);
  const canApply = recruiting(project) && (!application || application.status === "withdrawn");

  return (
    <PortalLayout title={project.title} intro={[project.kind, project.location].filter(Boolean).join(" / ")}>
      <Link className="inline-block text-sm font-medium text-accent-700 hover:underline" to="/user/projects">&larr; All projects</Link>
      {project.status === "draft" && (
        <Notice>Draft: only admins can see this project. Open it from Admin, Projects.</Notice>
      )}
      <Brief project={project} />

      {application && application.status !== "withdrawn" && (
        <ApplicationPanel project={project} application={application} onChanged={refresh} />
      )}

      {isActiveApplication(application) && application.status === "approved" && !termsCurrent && (
        <UpdatedTerms project={project} onAgreed={refresh} />
      )}

      {canApply && <ApplyForm project={project} previous={application} onApplied={refresh} />}

      {!recruiting(project) && (!application || application.status === "withdrawn") && (
        <Notice>This project isn't taking applications at the moment.</Notice>
      )}
    </PortalLayout>
  );
}
