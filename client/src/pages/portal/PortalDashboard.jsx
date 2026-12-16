import { Link } from "react-router-dom";
import { recruiting, deadlineLabel } from "../../lib/projects";
import { ExternalLink } from "lucide-react";
import {
  useAuth,
  applicationFor,
  applicationMessage,
  hasConsented,
  formatDate,
  formatMoney,
} from "../../lib/portal";
import { useContributorData } from "../../lib/usePortalData";
import PortalLayout from "../../components/portal/PortalLayout";
import { GettingStarted, HelpCard } from "../../components/portal/DashboardAside";
import { Balance } from "../../components/portal/Money";
import { Notice, Panel, Spinner, StatusPill } from "../../components/portal/Controls";
import { ButtonLink } from "../../components/ui/Button";

/**
 * One project: what it is, where the contributor stands, and the one thing to
 * do next as the only button. Anything else is a quiet link.
 */
function ProjectCard({ project, application, consents, profile }) {
  const status = application?.status;
  const termsCurrent = hasConsented(consents, project.slug, project.consent);
  const brief = `/user/projects/${project.slug}`;
  const approved = status === "approved" && project.open;
  const canApply = (!status || status === "withdrawn") && recruiting(project);

  const primary = canApply
    ? { to: brief, label: status ? "Apply again" : "View and apply" }
    : approved && !termsCurrent
      ? { to: brief, label: "Review the new terms" }
      : approved
        ? { to: "/user/submissions?project=" + encodeURIComponent(project.slug), label: project.contributorLogging ? "Log work" : "Your work" }
        : null;

  const linkClass = "inline-flex h-11 items-center gap-1 text-[15px] font-medium text-accent-700 hover:underline";

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-display text-xl font-semibold leading-tight tracking-tight text-ink-950">{project.title}</h3>
          {(project.kind || project.location) && (
            <p className="mt-1 text-sm text-ink-500">{[project.kind, project.location].filter(Boolean).join(" · ")}</p>
          )}
        </div>
        <StatusPill status={project.open ? status || "open" : "closed"} />
      </div>

      {canApply && (project.workload || project.deadline) && (
        <p className="mt-2 text-sm text-ink-600">
          {[project.workload, project.deadline && "Apply by " + deadlineLabel(project.deadline)].filter(Boolean).join(" / ")}
        </p>
      )}
      {status && status !== "withdrawn" ? (
        <p className="mt-3 text-[15px] leading-relaxed text-ink-800">
          {!project.open ? "This project is closed. Your work history is available under Submissions." : approved && !termsCurrent
            ? "The project terms have changed. Agree to them to keep logging work."
            : approved && project.contributorLogging
              ? "Log each batch when you finish. You can track the review under Submissions."
              : approved ? "We record your work from the project platform. Check Submissions for feedback."
              : applicationMessage(application, profile)}
          {status === "applied" && application.created_at && <span className="mt-1 block text-sm text-ink-500">Applied {formatDate(application.created_at)}</span>}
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

export default function PortalDashboard({ directory = false }) {
  const { profile, consents, payout, applications, projects } = useAuth();
  const { totals, error, loaded, submissions, payments } = useContributorData(profile.id, payout);
  const firstName = profile.full_name.split(" ")[0];
  const approvedAny = applications.some((a) => a.status === "approved");
  const shown = projects.filter(
    (p) => recruiting(p) || (p.status !== "draft" && applicationFor(applications, p.slug))
  );
  const hasActivity = approvedAny || totals.logged > 0;
  const appliedAny = applications.some((a) => a.status !== "withdrawn");
  const available = shown.filter(p => recruiting(p) && [undefined, "withdrawn"].includes(applicationFor(applications, p.slug)?.status));
  const firstOpen = available[0];

  const steps = [
    { label: "Create your account", done: true },
    {
      label: "Apply to a project",
      done: appliedAny,
      to: firstOpen ? `/user/projects/${firstOpen.slug}` : undefined,
      hint: firstOpen
        ? "Read the brief, answer a few questions and agree to the terms."
        : "Check Projects for openings or enable project alerts in your profile.",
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
      done: totals.logged > totals.pending,
      to: "/user/submissions",
      hint: "Reviews, feedback and earnings appear under Submissions.",
    },
  ];

  const active = shown.filter(project => project.open && applicationFor(applications, project.slug)?.status === "approved");
  const waiting = shown.filter(project => project.open && applicationFor(applications, project.slug)?.status === "applied");
  const priority = active.length ? active : waiting;
  const visible = directory ? shown : priority.length ? priority : available.slice(0, 3);
  const activity = [
    ...submissions.map(entry => ({
      key: "work-" + entry.id,
      date: entry.reviewed_at || entry.created_at,
      title: projects.find(project => project.slug === entry.project)?.title || entry.project,
      status: entry.status,
      to: "/user/submissions",
    })),
    ...payments.map(payment => ({
      key: "payment-" + payment.id,
      date: payment.paid_on,
      title: "Payment sent",
      amount: formatMoney(payment.amount, payment.currency),
      to: "/user/payments",
    })),
  ].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 4);

  const intro = directory ? "Browse opportunities and track your applications."
    : active.length ? "Pick up where you left off or check your latest reviews."
    : waiting.length ? "Your application is in review. We'll contact you by email or phone."
    : firstOpen ? "Choose a project to review the requirements and pay."
    : "You can update your skills and availability in your profile.";

  return (
    <PortalLayout
      title={directory ? "Projects" : hasActivity || appliedAny ? `Welcome back, ${firstName}` : `Welcome, ${firstName}`}
      intro={intro}
      aside={<>
        {!directory && loaded && !error && <GettingStarted steps={steps} />}
        <HelpCard />
      </>}
      summary={!directory && (error ? <Notice tone="error">{error}</Notice>
        : !loaded ? <Spinner /> : hasActivity && <Balance totals={totals} payout={payout} overview />)}
    >
      {!directory && approvedAny && !payout && (
        <Notice>
          Where should we send your earnings?{" "}
          <Link to="/user/payments" className="font-medium text-accent-700 underline">Add payment details</Link>
        </Notice>
      )}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-semibold">
            {directory ? "All projects" : active.length ? "Active projects" : waiting.length ? "Applications" : "Available projects"}
          </h2>
          {!directory && <Link className="text-sm font-medium text-accent-700 hover:underline" to="/user/projects">View all projects &rarr;</Link>}
        </div>
        {!visible.length && <Panel>
          <p className="font-medium">No new projects available right now</p>
          <p className="mt-2 text-sm text-ink-600">Check back here or turn on project alerts in your profile.</p>
          <Link className="mt-4 inline-block text-sm font-medium text-accent-700" to="/user/profile">Review your profile &rarr;</Link>
        </Panel>}
        {visible.map(project => <ProjectCard key={project.slug} project={project}
          application={applicationFor(applications, project.slug)} consents={consents} profile={profile} />)}
      </section>
      {!directory && !error && totals.lastFeedback && (
        <Panel title="Latest feedback" action={<Link to="/user/submissions" className="text-sm text-accent-700">All submissions</Link>}>
          <p className="text-[15px] leading-relaxed">{totals.lastFeedback}</p>
        </Panel>
      )}
      {!directory && !error && activity.length > 0 && <Panel title="Recent activity">
        <ul className="divide-y divide-ink-100">
          {activity.map(item => <li key={item.key}>
            <Link to={item.to} className="flex items-center justify-between gap-3 py-3 text-sm hover:text-accent-700">
              <span>{item.title}<span className="block text-xs text-ink-500">{formatDate(item.date)}</span></span>
              {item.status ? <StatusPill status={item.status} /> : <strong>{item.amount}</strong>}
            </Link>
          </li>)}
        </ul>
      </Panel>}
    </PortalLayout>
  );
}
