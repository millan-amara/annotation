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

/**
 * One project: what it is, where the contributor stands, and the one thing to
 * do next as the only button. Anything else is a quiet link.
 */
function ProjectCard({ project, application, consents, profile }) {
  const status = application?.status;
  const termsCurrent = hasConsented(consents, project.slug, project.consent);
  const brief = `/user/projects/${project.slug}`;
  const approved = status === "approved";
  const canApply = (!status || status === "withdrawn") && project.open;

  const primary = canApply
    ? { to: brief, label: status ? "Apply again" : "View and apply" }
    : approved && !termsCurrent
      ? { to: brief, label: "Review the new terms" }
      : approved
        ? { to: "/user/submissions", label: project.contributorLogging ? "Log work" : "Your work" }
        : null;

  const linkClass = "inline-flex h-11 items-center gap-1 text-[15px] font-medium text-accent-700 hover:underline";

  return (
    <Panel>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold leading-tight tracking-tight text-ink-950">{project.title}</h3>
          {(project.kind || project.location) && (
            <p className="mt-1 text-sm text-ink-500">{[project.kind, project.location].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        {status && <StatusPill status={status} />}
      </div>

      {status && status !== "withdrawn" ? (
        <p className="mt-3 text-[15px] leading-relaxed text-ink-800">
          {approved && !termsCurrent
            ? "The project terms have changed. Agree to them to keep logging work."
            : applicationMessage(application, profile)}
        </p>
      ) : (
        <p className="mt-3 text-[15px] leading-relaxed text-ink-700 line-clamp-2 whitespace-pre-line">{project.summary}</p>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1">
        {primary && <ButtonLink to={primary.to}>{primary.label}</ButtonLink>}
        {((status && status !== "withdrawn") || !primary) && (
          <Link to={brief} className={linkClass}>{primary ? "Brief" : "View project"}</Link>
        )}
        {approved && application.drive_folder_url && (
          <a href={application.drive_folder_url} target="_blank" rel="noreferrer" className={linkClass}>
            Work folder <ExternalLink size={14} aria-hidden="true" />
          </a>
        )}
      </div>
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
        <h2 className="font-display text-xl font-semibold tracking-tight text-ink-950">Projects</h2>
        {shown.length === 0 ? (
          <Panel>
            <p className="text-[15px] text-ink-700">
              No project is open right now. We'll contact you when one needs your
              languages and skills.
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
          <p className="text-[15px] text-ink-800 leading-relaxed">{totals.lastFeedback}</p>
        </Panel>
      )}
    </PortalLayout>
  );
}
