import { Check, ChevronDown } from "lucide-react";
import { Switch } from "./Controls";

/**
 * The onboarding version of a consent form: each required item as a
 * checkbox row with its short title above the exact wording, and each
 * optional item as a switch. None is pre-ticked. The notice itself sits
 * behind <ConsentNotice>, since the checkbox sentences carry what matters.
 *
 * Only `text` is the wording agreed to (consentRows stores it); `title` is a
 * heading for scanning.
 */
export default function ConsentChecklist({ definition, answers, onChange }) {
  const required = definition.items.filter((item) => item.required);
  const optional = definition.items.filter((item) => !item.required);

  return (
    <>
      {required.map((item) => {
        const on = Boolean(answers[item.key]);
        return (
          <label key={item.key} className="flex cursor-pointer items-start gap-3.5 border-b border-ink-100 py-4">
            <input
              type="checkbox"
              checked={on}
              onChange={(e) => onChange(item.key, e.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden="true"
              className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border-[1.5px] transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-accent-300 peer-focus-visible:ring-offset-2 ${
                on ? "border-accent-600 bg-accent-600" : "border-ink-400 bg-white"
              }`}
            >
              {on && <Check size={15} strokeWidth={3.5} className="text-white" />}
            </span>
            {item.title ? (
              <span>
                <span className="block text-[15px] font-semibold text-ink-950">{item.title}</span>
                <span className="mt-0.5 block text-sm leading-relaxed text-ink-600">{item.text}</span>
              </span>
            ) : (
              // Project terms have no short titles: the wording is the whole line.
              <span className="text-[15px] leading-relaxed text-ink-900">{item.text}</span>
            )}
          </label>
        );
      })}
      {optional.map((item) => (
        <div key={item.key} className="pt-3">
          <Switch checked={Boolean(answers[item.key])} onChange={(value) => onChange(item.key, value)}>
            {item.text} <span className="text-ink-500">· optional</span>
          </Switch>
        </div>
      ))}
    </>
  );
}

/** The full notice of one or more consent definitions, folded behind a link. */
export function ConsentNotice({ summary, definitions }) {
  return (
    <details className="group">
      <summary className="inline-flex h-11 cursor-pointer list-none items-center gap-1 text-[15px] font-medium text-accent-700 hover:underline [&::-webkit-details-marker]:hidden">
        {summary}
        <ChevronDown size={16} className="transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div className="mt-2 space-y-6 rounded-lg bg-ink-50 p-4 sm:p-5">
        {definitions.map((definition, i) => (
          <section key={definition.form || i} className="space-y-3">
            {definition.noticeTitle && (
              <h2 className="font-display text-base font-semibold text-ink-950">{definition.noticeTitle}</h2>
            )}
            {definition.notice.map((section) => (
              <div key={section.heading}>
                <h3 className="text-sm font-semibold text-ink-900">{section.heading}</h3>
                <p className="mt-1 text-sm leading-relaxed text-ink-700">{section.body}</p>
              </div>
            ))}
          </section>
        ))}
      </div>
    </details>
  );
}
