import { deadlineLabel } from "../../lib/projects";
import ConsentChecklist, { ConsentNotice } from "./ConsentChecklist";
import { Panel } from "./Controls";

export function Brief({ project }) {
  return (
    <>
      <Panel title="The brief">
        <p className="mt-2 text-[15px] leading-relaxed text-ink-800 whitespace-pre-line">{project.summary}</p>
        <dl className="mt-5 divide-y divide-ink-100 border-t border-ink-100">
          {[
            project.workload && ["Workload", project.workload],
            project.deadline && ["Apply by", deadlineLabel(project.deadline)],
            project.categories.length > 0 && [project.categoriesLabel || "Categories", project.categories.join(", ")],
            project.needs.length > 0 && ["You need", project.needs.join("; ")],
            ["Pay", project.payment],
            [
              "Tracking",
              project.contributorLogging
                ? "You log work under Submissions; we review each entry."
                : "We record your work from the project platform.",
            ],
          ]
            .filter(Boolean)
            .map(([term, detail]) => (
              <div key={term} className="py-3 sm:grid sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-4">
                <dt className="text-sm font-medium text-ink-500">{term}</dt>
                <dd className="mt-0.5 text-[15px] text-ink-900 sm:mt-0">{detail}</dd>
              </div>
            ))}
        </dl>
      </Panel>

      {project.instructions && <Panel title="Instructions">
        <p className="whitespace-pre-line text-[15px] leading-relaxed">{project.instructions}</p>
      </Panel>}
      {project.spec.length > 0 && (
      <Panel title="Specification">
        <p className="-mt-2 mb-3 text-sm text-ink-500">All work is checked against this.</p>
        <dl className="divide-y divide-ink-100">
          {project.spec.map(([term, detail]) => (
            <div key={term} className="py-2.5 sm:grid sm:grid-cols-3 sm:gap-4">
              <dt className="text-sm font-medium text-ink-900">{term}</dt>
              <dd className="mt-0.5 text-sm text-ink-700 sm:col-span-2 sm:mt-0">{detail}</dd>
            </div>
          ))}
        </dl>
      </Panel>
      )}
    </>
  );
}

/** The project's terms: the notice folded away, then one checkbox per item. */
export function Terms({ project, consent }) {
  return (
    <>
      {project.consent.notice.length > 0 && (
        <ConsentNotice summary="Read the project terms" definitions={[project.consent]} />
      )}
      <div className="mt-1">
        <ConsentChecklist definition={project.consent} answers={consent.answers} onChange={consent.set} />
      </div>
    </>
  );
}
