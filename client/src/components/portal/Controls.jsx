import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

/**
 * Form and display primitives for the contributor portal. Built for phones
 * first: most contributors will sign up, log submissions and check payments
 * from a phone, so inputs are full-width with 16px text (which also stops iOS
 * zooming on focus).
 */

const inputClass =
  "w-full min-h-12 rounded-lg border border-ink-300 bg-white px-3.5 py-3 text-base text-ink-900 placeholder:text-ink-400 focus:border-accent-600 focus:outline-none focus:ring-3 focus:ring-accent-100 disabled:bg-ink-50";

/**
 * Fields are required unless marked optional, so only the exceptions carry
 * a mark. A hint goes under a field only where people would otherwise type
 * the wrong thing; keep it to a few words.
 */
export function Field({ label, hint, optional = false, children }) {
  return (
    <label className="block space-y-2">
      <span className="block text-[15px] font-medium text-ink-900">
        {label}
        {optional && <span className="font-normal text-ink-500"> · optional</span>}
      </span>
      {children}
      {hint && <span className="block text-[13px] text-ink-500">{hint}</span>}
    </label>
  );
}

export function Input(props) {
  return <input className={inputClass} {...props} />;
}

/** Password input with a show/hide toggle, for typing on a phone keyboard. */
export function PasswordInput(props) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <input
        type={visible ? "text" : "password"}
        className={`${inputClass} pr-11`}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute inset-y-0 right-0 flex w-11 items-center justify-center text-ink-500 hover:text-ink-800"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </div>
  );
}

export function Select({ children, ...props }) {
  return (
    <select className={inputClass} {...props}>
      {children}
    </select>
  );
}

export function Textarea(props) {
  return <textarea rows={3} className={inputClass} {...props} />;
}

/**
 * A plain checkbox row for ordinary form choices. Consent uses
 * ConsentChecklist instead.
 */
export function Checkbox({ checked, onChange, children }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        className="mt-0.5 h-5 w-5 shrink-0 accent-accent-600"
      />
      <span className="text-[15px] leading-snug text-ink-800">{children}</span>
    </label>
  );
}

/**
 * Multi-select as tappable chips, over a list of { id, label, short? },
 * stored as an array of ids. Lighter than a grid of checkbox cards.
 */
export function Chips({ legend, options, selected, onChange }) {
  const toggle = (id) =>
    onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  return (
    <fieldset>
      <legend className="mb-2.5 text-[15px] font-semibold text-ink-900">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => {
          const on = selected.includes(o.id);
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={on}
              title={o.short ? o.label : undefined}
              onClick={() => toggle(o.id)}
              className={`h-11 rounded-full border px-4 text-[15px] font-medium transition-colors ${
                on
                  ? "border-ink-900 bg-ink-900 text-white"
                  : "border-ink-300 bg-white text-ink-800 hover:border-ink-500"
              }`}
            >
              {o.short || o.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

/** Single choice as a segmented control, over a list of { id, label, short? }. */
export function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex gap-1 rounded-lg bg-ink-100 p-1">
      {options.map((o) => {
        const on = value === o.id;
        return (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={on}
            title={o.short ? o.label : undefined}
            onClick={() => onChange(o.id)}
            className={`h-11 min-w-0 flex-1 rounded-md px-2 text-[15px] font-medium transition-colors ${
              on ? "bg-white text-ink-950 shadow-sm" : "text-ink-600 hover:text-ink-900"
            }`}
          >
            {o.short || o.label}
          </button>
        );
      })}
    </div>
  );
}

/** On/off switch with its label on the left. */
export function Switch({ checked, onChange, children }) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-2">
      <span className="text-[15px] leading-snug text-ink-900">{children}</span>
      <span className="relative inline-flex shrink-0">
        <input
          type="checkbox"
          role="switch"
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="peer sr-only"
        />
        <span className="h-7 w-12 rounded-full bg-ink-300 transition-colors peer-checked:bg-accent-600 peer-focus-visible:ring-2 peer-focus-visible:ring-accent-300 peer-focus-visible:ring-offset-2" />
        <span className="absolute left-[3px] top-[3px] h-[22px] w-[22px] rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
      </span>
    </label>
  );
}

const noticeTones = {
  error: "bg-signal-error-soft text-signal-error border-signal-error/20",
  success: "bg-signal-success-soft text-signal-success border-signal-success/20",
  info: "bg-ink-50 text-ink-700 border-ink-200",
};

export function Notice({ tone = "info", children }) {
  if (!children) return null;
  return (
    <div className={`rounded-lg border px-4 py-3 text-[15px] leading-snug ${noticeTones[tone]}`}>
      {children}
    </div>
  );
}

/**
 * A white card on the warm page ground: no outline or header rule, so a
 * page reads as a few calm blocks rather than boxes inside boxes.
 */
export function Panel({ title, action, children, className = "" }) {
  return (
    <section className={`rounded-xl bg-white p-5 shadow-[0_1px_2px_rgba(16,14,13,0.06)] ring-1 ring-ink-950/5 sm:p-6 ${className}`}>
      {(title || action) && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-semibold tracking-tight text-ink-950">{title}</h2>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function Stat({ label, value, hint }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-[0_1px_2px_rgba(16,14,13,0.06)] ring-1 ring-ink-950/5 sm:p-5">
      <p className="text-[13px] font-medium text-ink-500">{label}</p>
      <p className="mt-1.5 font-display text-[28px] font-semibold leading-none tracking-tight text-ink-950 tabular-nums">
        {value}
      </p>
      {hint && <p className="mt-1.5 text-[13px] text-ink-500">{hint}</p>}
    </div>
  );
}

const pillTones = {
  applied: "bg-ink-100 text-ink-700",
  pending: "bg-ink-100 text-ink-700",
  approved: "bg-signal-success-soft text-signal-success",
  accepted: "bg-signal-success-soft text-signal-success",
  partial: "bg-accent-50 text-accent-700",
  paused: "bg-ink-100 text-ink-600",
  rejected: "bg-signal-error-soft text-signal-error",
  withdrawn: "bg-ink-100 text-ink-500",
  draft: "bg-ink-100 text-ink-600",
  open: "bg-signal-success-soft text-signal-success",
  closed: "bg-ink-100 text-ink-500",
};

export function StatusPill({ status }) {
  return (
    <span
      className={`inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 text-[13px] font-medium capitalize ${
        pillTones[status] || pillTones.pending
      }`}
    >
      {status}
    </span>
  );
}

export function Spinner() {
  return (
    <div className="flex justify-center py-16" role="status" aria-label="Loading">
      <span className="h-6 w-6 rounded-full border-2 border-ink-300 border-t-transparent animate-spin" />
    </div>
  );
}
