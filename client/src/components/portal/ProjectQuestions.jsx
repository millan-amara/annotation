import { Field, Input, Textarea } from "./Controls";

/**
 * Renders a project's `questions` (set in Admin -> Projects). Supported types:
 * "multi" (choose any of `options`), "number" and "text".
 */
export default function ProjectQuestions({ questions, answers, onChange }) {
  const set = (key, value) => onChange({ ...answers, [key]: value });

  return (
    <div className="space-y-5">
      {questions.map((q) =>
        q.type === "multi" ? (
          <fieldset key={q.key} className="space-y-2">
            <legend className="text-[15px] font-medium text-ink-900">
              {q.label}
              {q.optional && <span className="font-normal text-ink-500"> · optional</span>}
            </legend>
            {q.hint && <p className="text-[13px] text-ink-500">{q.hint}</p>}
            <div className="flex flex-wrap gap-2 pt-1">
              {q.options.map((option) => {
                const chosen = answers[q.key] || [];
                const on = chosen.includes(option);
                return (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      set(q.key, on ? chosen.filter((c) => c !== option) : [...chosen, option])
                    }
                    className={`h-11 rounded-full border px-4 text-[15px] font-medium transition-colors ${
                      on
                        ? "border-ink-900 bg-ink-900 text-white"
                        : "border-ink-300 bg-white text-ink-800 hover:border-ink-500"
                    }`}
                  >
                    {option}
                  </button>
                );
              })}
            </div>
          </fieldset>
        ) : q.type === "text" ? (
          <Field key={q.key} label={q.label} hint={q.hint} optional={q.optional}>
            <Textarea
              rows={3}
              required={!q.optional}
              value={answers[q.key] ?? ""}
              onChange={(e) => set(q.key, e.target.value)}
            />
          </Field>
        ) : (
          <Field key={q.key} label={q.label} hint={q.hint} optional={q.optional}>
            <Input
              type="number"
              min="0"
              step="0.5"
              inputMode="decimal"
              required={!q.optional}
              value={answers[q.key] ?? ""}
              onChange={(e) => set(q.key, e.target.value)}
            />
          </Field>
        )
      )}
    </div>
  );
}
