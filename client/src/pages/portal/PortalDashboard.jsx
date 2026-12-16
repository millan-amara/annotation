import { Link } from "react-router-dom";
import { ExternalLink } from "lucide-react";
import {
  useAuth,
  applicationFor,
  applicationMessage,
  hasConsented,
  formatAmounts,
} from "../../lib/portal";
import { useContributorData } from "../../lib/usePortalData";
import PortalLayout from "../../components/portal/PortalLayout";
import { GettingStarted, HelpCard } from "../../components/portal/DashboardAside";
import { NextPaymentStat } from "../../components/portal/Money";
import { Notice, Panel, Stat, StatusPill } from "../../components/portal/Controls";
import { ButtonLink } from "../../components/ui/Button";

function ProjectCard({ project, application, consents, profile }) {
  const status = application?.status;
  const termsCurrent = hasConsented(consents, project.slug, project.consent);
  const brief = `/user/projects/${project.slug}`;

  return (
    <Panel
      title={project.title}
      action={status ? <StatusPill status={status} /> : <span className="text-xs text-ink-500">Not applied</span>}
    >
      <p className="text-xs font-semibold uppercase tracking-[0.12em] text-accent-600">
        {[project.kind, project.location].filter(Boolean).join(" · ")}
      </p>
      <p className="mt-2 text-sm text-ink-700 leading-relaxed line-clamp-4 whitespace-pre-line">{project.summary}</p>
      {status && <p className="mt-3 text-sm text-ink-900">{applicationMessage(application, profile)}</p>}

      {status === "approved" && !termsCurrent && (
        <div className="mt-4">
          <Notice>The project terms have been updated. Please review and agree to them before logging more work.</Notice>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-3">
        {(!status || status === "withdrawn") && project.open && (
          <ButtonLink to={brief}>{status ? "Apply again" : "View and apply"}</ButtonLink>
        )}
        {status === "approved" && (
          <>
            {termsCurrent ? (
              <ButtonLink to="/user/submissions">{project.contributorLogging ? "Log work" : "Your work"}</ButtonLink>
            ) : (
              <ButtonLink to={brief}>Review the terms</ButtonLink>
            )}
            {application.drive_folder_url && (
              <ButtonLink href={application.drive_folder_url} target="_blank" rel="noreferrer" variant="secondary">
                Your work folder <ExternalLink size={14} aria-hidden="true" />
              </ButtonLink>
            )}
          </>
        )}
        {status && status !== "withdrawn" && (
          <ButtonLink to={brief} variant="secondary">Brief and specification</ButtonLink>
        )}
      </div>

      {status === "approved" && !application.drive_folder_url && (
        <p className="mt-4 text-sm text-ink-500">If the project uses a shared folder or platform link, it will appear here.</p>
      )}
    </Panel>
  );
}

export default function PortalDashboard() {
  const { profile, consents, payout, applications, projects } = useAuth();
  const { totals, error } = useContributorData(profile.id, payout);
  const firstName = profile.full_name.split(" ")[0];
  const approvedAny = applications.some((a) => a.status === "approved");
  const shown = projects.filter(
    (p) => p.open || (p.status !== "draft" && applicationFor(applications, p.slug))
  );
  const hasActivity = approvedAny || totals.logged > 0;
  const appliedAny = applications.some((a) => a.status !== "withdrawn");
  const firstOpen = projects.find((p) => p.open);

  const steps = [
    { label: "Create your account", done: true },
    {
      label: "Apply to a project",
      done: appliedAny,
      to: firstOpen ? `/user/projects/${firstOpen.slug}` : undefined,
      hint: firstOpen
        ? "Read the brief, answer a few questions and agree to the terms."
        : "None is open yet. We'll contact you when one matches your profile.",
    },
    {
      label: "Get accepted",
      done: approvedAny,
      hint: "We review applications and contact you by email or phone.",
    },
    {
      label: "Add your payment details",
      done: Boolean(payout),
      to: "/user/payments",
      hint: "Payoneer, PayPal, bank or M-Pesa, so we can pay you.",
    },
    {
      label: "Get your first work reviewed",
      done: totals.logged > 0,
      to: "/user/submissions",
      hint: "Reviews, feedback and earnings appear under Submissions.",
    },
  ];

  const aside = (
    <>
      <GettingStarted steps={steps} />
      <HelpCard />
    </>
  );

  return (
    <PortalLayout title={`Hello, ${firstName}`} aside={aside}>
      <Notice tone="error">{error}</Notice>

      {approvedAny && !payout && (
        <Notice>
          Add your payment details so we can pay you for accepted work.{" "}
          <Link to="/user/payments" className="font-medium text-accent-700 hover:underline">
            Add payment details
          </Link>
        </Notice>
      )}

      {hasActivity && (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Work logged" value={totals.logged} hint="entries" />
          <Stat label="Awaiting review" value={totals.pending} />
          <Stat label="Earned" value={formatAmounts(totals.earned)} hint="all time" />
          <NextPaymentStat totals={totals} />
        </div>
      )}

      <section className="space-y-4">
        <h2 className="font-display text-lg font-semibold text-ink-950">Projects</h2>
        {shown.length === 0 ? (
          <Panel>
            <p className="text-sm text-ink-700">
              No project is taking applications right now. Keep your profile up to
              date: when a project needs your languages and skills, we'll contact you.
            </p>
          </Panel>
        ) : (
          shown.map((project) => (
            <ProjectCard
              key={project.slug}
              project={project}
              application={applicationFor(applications, project.slug)}
              consents={consents}
              profile={profile}
            />
          ))
        )}
      </section>

      {totals.lastFeedback && (
        <Panel title="Latest feedback" action={<Link to="/user/submissions" className="text-sm text-accent-700 hover:underline">All submissions</Link>}>
          <p className="text-sm text-ink-700 leading-relaxed">{totals.lastFeedback}</p>
        </Panel>
      )}
    </PortalLayout>
  );
}
