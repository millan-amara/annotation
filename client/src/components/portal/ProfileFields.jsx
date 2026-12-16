import { useState } from "react";
import { ChevronDown, FileText, Plus, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { COUNTRIES } from "../../data/countries";
import { DIAL_CODES, PREFERRED } from "../../data/dialCodes";
import {
  AVAILABILITY, CV_MAX_BYTES, CV_TYPES, EQUIPMENT, LANGUAGES, LANGUAGE_REGIONS, LEVELS, SKILLS, levelLabel,
} from "../../data/contributor";
import { Chips, Field, Input, Panel, Segmented, Select, Switch, Textarea } from "./Controls";

/**
 * The contributor profile, in three sections: contact, languages, and the
 * work they can do. Onboarding shows one section per step; the Profile page
 * shows all three in panels (the default export), so both ask for the same
 * things.
 *
 * Hints are kept only where people would otherwise type the wrong thing.
 */

const EMPTY_LANGUAGE = { language: "", region: "", dialect: "", level: "native" };
const EMPTY_PAIR = { from: "", to: "" };

/** Shared suggestion lists, so free typing still works for anything missing. */
function Suggestions() {
  return (
    <>
      <datalist id="language-options">
        {LANGUAGES.map((l) => <option key={l} value={l} />)}
      </datalist>
      <datalist id="country-options">
        {COUNTRIES.map((c) => <option key={c} value={c} />)}
      </datalist>
    </>
  );
}

function RemoveButton({ onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md text-ink-500 hover:bg-ink-100 hover:text-ink-800"
    >
      <X size={18} aria-hidden="true" />
    </button>
  );
}

const DIAL_BY_ISO = Object.fromEntries(DIAL_CODES.map(([name, iso, dial]) => [iso, { name, iso, dial }]));
const DIAL_BY_NAME = Object.fromEntries(DIAL_CODES.map(([name, iso, dial]) => [name, { name, iso, dial }]));
// Longest codes first, so "+1684..." reads as American Samoa, not +1.
const DIALS_LONGEST_FIRST = [...new Set(DIAL_CODES.map(([, , dial]) => dial))].sort((a, b) => b.length - a.length);

/** The country a saved "+<code> <number>" belongs to, or null. */
function countryFromPhone(phone, hint) {
  const digits = (phone || "").replace(/[^\d+]/g, "");
  if (!digits.startsWith("+")) return null;
  const dial = DIALS_LONGEST_FIRST.find((d) => digits.startsWith(`+${d}`));
  if (!dial) return null;
  if (hint?.dial === dial) return hint;
  return DIAL_BY_ISO[PREFERRED[dial]] || DIAL_CODES.map(([name]) => DIAL_BY_NAME[name]).find((c) => c.dial === dial);
}

/** The browser's region, e.g. KE from "en-KE", if it is one of ours. */
function countryFromBrowser() {
  const region = (navigator.language || "").split("-")[1]?.toUpperCase();
  return DIAL_BY_ISO[region] || null;
}

/**
 * Phone number with a country-code picker. Stored as one string,
 * "+<code> <number>", as before. The code follows the saved number, else the
 * country chosen below it, else the browser's region; a pasted "+..." number
 * sets it too. A leading trunk 0 is dropped (0712... in Kenya is +254 712...),
 * except for Italy and the Vatican, where it is part of the number.
 */
function PhoneInput({ id, value, onChange, country }) {
  const [picked, setPicked] = useState(null);
  const parsed = countryFromPhone(value, DIAL_BY_NAME[country]);
  const current = picked || parsed || DIAL_BY_NAME[country] || countryFromBrowser();
  const prefix = current ? `+${current.dial}` : "";
  const local = parsed
    ? value.trim().replace(new RegExp(`^\\+\\s*${parsed.dial}`), "").trim()
    : value;

  // The trunk 0 is dropped only on leaving the field, so it doesn't vanish mid-typing.
  const compose = (number, target = current, tidy = false) => {
    const trimmed = number.trim();
    const cleaned = tidy && target?.dial !== "39" ? trimmed.replace(/^0+(?=\d)/, "") : trimmed;
    if (!cleaned) return "";
    return target ? `+${target.dial} ${cleaned}` : cleaned;
  };

  const handleNumber = (e) => {
    const typed = e.target.value;
    if (typed.trim().startsWith("+")) {
      // A full international number: let its code choose the country.
      setPicked(null);
      onChange(typed.trim());
    } else {
      onChange(compose(typed));
    }
  };

  const handleCountry = (e) => {
    const next = DIAL_BY_NAME[e.target.value];
    setPicked(next);
    onChange(compose(local, next));
  };

  // The number comes first in the markup, so the field's label focuses it;
  // `order-first` still draws the code on the left.
  return (
    <div className="flex gap-2">
      <Input
        id={id}
        required
        type="tel"
        inputMode="tel"
        value={local}
        onChange={handleNumber}
        onBlur={() => local && !local.startsWith("+") && onChange(compose(local, current, true))}
        autoComplete="tel-national"
        placeholder="Phone number"
      />
      <div className="relative order-first shrink-0 rounded-md focus-within:ring-2 focus-within:ring-accent-200">
        <span
          aria-hidden="true"
          className="flex h-full min-h-[46px] items-center gap-1.5 rounded-md border border-ink-300 bg-ink-50 px-3 text-base font-medium text-ink-900"
        >
          {prefix || "Code"}
          <ChevronDown size={14} className="text-ink-500" />
        </span>
        <select
          aria-label="Country code"
          value={current?.name || ""}
          onChange={handleCountry}
          className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
        >
          {!current && <option value="">Choose a country code</option>}
          {DIAL_CODES.map(([name, , dial]) => (
            <option key={name} value={name}>{name} +{dial}</option>
          ))}
        </select>
      </div>
    </div>
  );
}

export function ContactFields({ values, onChange }) {
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });
  return (
    <div className="space-y-5">
      <Field label="Full name" hint="As on your ID">
        <Input required value={values.full_name} onChange={set("full_name")} autoComplete="name" />
      </Field>
      <Field label="Phone or WhatsApp">
        <PhoneInput
          value={values.phone}
          onChange={(phone) => onChange({ ...values, phone })}
          country={values.country}
        />
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Country">
          <Select required value={values.country} onChange={set("country")} autoComplete="country-name">
            <option value="">Choose</option>
            {COUNTRIES.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </Select>
        </Field>
        <Field label="Town or city">
          <Input required value={values.city} onChange={set("city")} autoComplete="address-level2" />
        </Field>
      </div>
    </div>
  );
}

/** One saved language, shown as a single line. */
function LanguageSummary({ row, onEdit, onRemove }) {
  const detail = [row.region, row.dialect, levelLabel(row.level)].filter(Boolean).join(" · ");
  return (
    <li className="flex items-center gap-3 border-b border-ink-100 py-3">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent-50 text-sm font-semibold uppercase text-accent-700"
      >
        {row.language.trim().slice(0, 2)}
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-ink-950">{row.language}</p>
        <p className="truncate text-sm text-ink-600">{detail}</p>
      </div>
      <button type="button" onClick={onEdit} className="h-11 px-2 text-[15px] font-medium text-accent-700 hover:underline">
        Edit
      </button>
      <RemoveButton label={`Remove ${row.language}`} onClick={onRemove} />
    </li>
  );
}

function LanguageEditor({ row, index, onChange, onDone, onRemove }) {
  const set = (key) => (e) => onChange({ ...row, [key]: e.target.value });
  const regions = LANGUAGE_REGIONS[row.language.trim()];
  return (
    <div className="space-y-4 rounded-lg bg-ink-50 p-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Language">
          <Input list="language-options" value={row.language} onChange={set("language")} placeholder="e.g. Spanish" />
        </Field>
        <Field label="Where from" optional>
          <Input
            list={regions ? `region-options-${index}` : "country-options"}
            value={row.region}
            onChange={set("region")}
            placeholder={regions ? `e.g. ${regions[0]}` : ""}
          />
          {regions && (
            <datalist id={`region-options-${index}`}>
              {regions.map((r) => <option key={r} value={r} />)}
            </datalist>
          )}
        </Field>
      </div>
      <Field label="Dialect or accent" optional>
        <Input value={row.dialect} onChange={set("dialect")} placeholder="e.g. Andalusian, Lahori" />
      </Field>
      <Segmented
        label="Level"
        options={LEVELS}
        value={row.level}
        onChange={(level) => onChange({ ...row, level })}
      />
      <div className="flex items-center justify-between">
        {onRemove ? (
          <button type="button" onClick={onRemove} className="h-11 text-sm text-ink-500 hover:text-signal-error">
            Remove
          </button>
        ) : <span />}
        {row.language.trim() && (
          <button type="button" onClick={onDone} className="h-11 px-2 text-[15px] font-medium text-accent-700 hover:underline">
            Done
          </button>
        )}
      </div>
    </div>
  );
}

function PairRows({ rows, onChange }) {
  const update = (i, key) => (e) =>
    onChange(rows.map((row, j) => (j === i ? { ...row, [key]: e.target.value } : row)));

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="flex items-end gap-2">
          <div className="grid flex-1 grid-cols-2 gap-2">
            <Field label="From">
              <Input list="language-options" value={row.from} onChange={update(i, "from")} placeholder="e.g. Polish" />
            </Field>
            <Field label="Into">
              <Input list="language-options" value={row.to} onChange={update(i, "to")} placeholder="e.g. English" />
            </Field>
          </div>
          <RemoveButton label="Remove this pair" onClick={() => onChange(rows.filter((_, j) => j !== i))} />
        </div>
      ))}
      <button
        type="button"
        onClick={() => onChange([...rows, { ...EMPTY_PAIR }])}
        className="inline-flex h-11 items-center gap-1.5 text-[15px] font-medium text-accent-700 hover:underline"
      >
        <Plus size={16} aria-hidden="true" /> {rows.length ? "Add another pair" : "Add a pair"}
      </button>
    </div>
  );
}

/**
 * Saved languages as one line each; one language at a time opens for
 * editing. Blank rows are dropped when the editor closes (profileUpdate
 * drops any left at save, too).
 */
export function LanguageFields({ values, onChange }) {
  const saved = values.languages;
  const [editing, setEditing] = useState(saved.length ? null : 0);
  const [translates, setTranslates] = useState(values.translation_pairs.length > 0);
  const list = saved.length ? saved : [EMPTY_LANGUAGE];

  const setList = (languages) => onChange({ ...values, languages });
  const close = (rows = list) => {
    setList(rows.filter((r) => r.language.trim()));
    setEditing(null);
  };
  const add = () => {
    // A blank language is already open: nothing to add yet.
    if (editing !== null && !list[editing]?.language.trim()) return;
    const rows = [...list.filter((r) => r.language.trim()), { ...EMPTY_LANGUAGE }];
    setList(rows);
    setEditing(rows.length - 1);
  };
  const remove = (i) => {
    const rows = list.filter((r, j) => j !== i && r.language.trim());
    setList(rows);
    setEditing(rows.length ? null : 0);
  };
  // Turning translation off only ever drops empty rows: once a pair is
  // filled in, the switch gives way to a heading, and pairs are removed one
  // at a time, so nothing saved is lost to a stray tap.
  const pairs = values.translation_pairs;
  const hasPairs = pairs.some((p) => p.from.trim() || p.to.trim());
  const showPairs = translates || hasPairs;
  const toggleTranslation = (on) => {
    setTranslates(on);
    if (on && !pairs.length) onChange({ ...values, translation_pairs: [{ ...EMPTY_PAIR }] });
    if (!on) onChange({ ...values, translation_pairs: [] });
  };

  return (
    <div className="space-y-5">
      <Suggestions />
      <ul>
        {list.map((row, i) =>
          i === editing ? (
            <li key={i} className="py-3">
              <LanguageEditor
                row={row}
                index={i}
                onChange={(next) => setList(list.map((r, j) => (j === i ? next : r)))}
                onDone={() => close()}
                onRemove={list.length > 1 ? () => remove(i) : null}
              />
            </li>
          ) : (
            <LanguageSummary key={i} row={row} onEdit={() => { close(); setEditing(i); }} onRemove={() => remove(i)} />
          )
        )}
      </ul>
      <button
        type="button"
        onClick={add}
        className="flex h-12 w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-ink-300 text-[15px] font-medium text-ink-700 hover:border-ink-500 hover:text-ink-900"
      >
        <Plus size={16} aria-hidden="true" /> Add a language
      </button>

      <div className="border-t border-ink-100 pt-3">
        {hasPairs ? (
          <p className="py-2 text-[15px] font-semibold text-ink-900">I also translate professionally</p>
        ) : (
          <Switch checked={showPairs} onChange={toggleTranslation}>
            I also translate professionally
          </Switch>
        )}
        {showPairs && (
          <div className="mt-3">
            <PairRows
              rows={pairs}
              onChange={(translation_pairs) => onChange({ ...values, translation_pairs })}
            />
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Optional CV. Uploading or removing it saves straight away (it lives in
 * storage, not in the form), to a single private file per contributor that a
 * new upload replaces.
 */
function CvUpload({ userId, initialPath }) {
  const [path, setPath] = useState(initialPath || null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const setProfilePath = (value) =>
    supabase.from("profiles").update({ cv_path: value }).eq("id", userId);

  const upload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!CV_TYPES[file.type]) return setError("Please upload a PDF or Word document.");
    if (file.size > CV_MAX_BYTES) return setError("That file is over 5 MB. Please upload a smaller one.");
    setBusy(true);
    setError("");
    const target = `${userId}/cv`;
    const stored = await supabase.storage.from("cvs").upload(target, file, {
      upsert: true,
      contentType: file.type,
    });
    const saved = stored.error ? stored : await setProfilePath(target);
    setBusy(false);
    if (saved.error) setError(saved.error.message);
    else setPath(target);
  };

  const remove = async () => {
    setBusy(true);
    setError("");
    const removed = await supabase.storage.from("cvs").remove([path]);
    const saved = removed.error ? removed : await setProfilePath(null);
    setBusy(false);
    if (saved.error) setError(saved.error.message);
    else setPath(null);
  };

  return (
    <div className="space-y-1.5">
      <span className="text-sm font-medium text-ink-800">
        CV <span className="font-normal text-ink-500">(optional)</span>
      </span>
      <div className="flex flex-wrap items-center gap-3">
        {path && (
          <span className="inline-flex items-center gap-1.5 text-sm text-ink-800">
            <FileText size={16} className="text-accent-600" aria-hidden="true" /> CV uploaded
          </span>
        )}
        <label className="cursor-pointer rounded-md border border-ink-300 bg-white px-3 py-2.5 text-sm font-medium text-ink-800 hover:border-ink-400">
          {busy ? "Saving..." : path ? "Replace" : "Upload a CV"}
          <input
            type="file"
            accept={Object.keys(CV_TYPES).join(",")}
            onChange={upload}
            disabled={busy}
            className="sr-only"
          />
        </label>
        {path && !busy && (
          <button type="button" onClick={remove} className="text-sm text-ink-500 hover:text-ink-800 hover:underline">
            Remove
          </button>
        )}
      </div>
      <span className="block text-xs text-ink-500">PDF or Word, up to 5 MB</span>
      {error && <span className="block text-xs text-signal-error">{error}</span>}
    </div>
  );
}

/** Skills, equipment and hours; the optional extras fold away unless `extrasOpen`. */
export function WorkFields({ values, onChange, userId, cvPath, extrasOpen = false }) {
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });
  const setValue = (key) => (value) => onChange({ ...values, [key]: value });

  return (
    <div className="space-y-7">
      <Chips legend="Work" options={SKILLS} selected={values.skills} onChange={setValue("skills")} />
      <Chips legend="You have" options={EQUIPMENT} selected={values.equipment} onChange={setValue("equipment")} />
      <div>
        <p className="mb-2.5 text-[15px] font-semibold text-ink-900">Hours a week</p>
        <Segmented
          label="Hours a week"
          options={AVAILABILITY}
          value={values.availability}
          onChange={setValue("availability")}
        />
      </div>

      <details open={extrasOpen} className="group border-t border-ink-100">
        <summary className="flex h-13 cursor-pointer list-none items-center justify-between py-3 text-[15px] font-medium text-ink-900 [&::-webkit-details-marker]:hidden">
          <span>
            Experience, CV, links <span className="font-normal text-ink-500">· optional</span>
          </span>
          <ChevronDown size={18} className="text-ink-500 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="space-y-5 pt-2">
          <Field label="Relevant experience" hint="Past transcription, translation or data work; platforms; qualifications">
            <Textarea value={values.experience} onChange={set("experience")} />
          </Field>
          <Field label="LinkedIn or portfolio link">
            <Input type="url" value={values.portfolio_url} onChange={set("portfolio_url")} placeholder="https://" />
          </Field>
          {userId && <CvUpload userId={userId} initialPath={cvPath} />}
          <Field label="How did you hear about us?">
            <Input value={values.heard_from} onChange={set("heard_from")} placeholder="e.g. a Facebook group, a friend" />
          </Field>
        </div>
      </details>
    </div>
  );
}

/** The whole profile in panels, for the Profile page. */
export default function ProfileFields({ values, onChange, userId, cvPath }) {
  return (
    <>
      <Panel title="Contact details">
        <ContactFields values={values} onChange={onChange} />
      </Panel>
      <Panel title="Languages">
        <LanguageFields values={values} onChange={onChange} />
      </Panel>
      <Panel title="Work and equipment">
        <WorkFields values={values} onChange={onChange} userId={userId} cvPath={cvPath} extrasOpen />
      </Panel>
    </>
  );
}
