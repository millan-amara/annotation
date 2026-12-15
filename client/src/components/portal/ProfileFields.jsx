import { useState } from "react";
import { FileText, Plus, X } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { COUNTRIES } from "../../data/countries";
import {
  AVAILABILITY, CV_MAX_BYTES, CV_TYPES, EQUIPMENT, LANGUAGES, LANGUAGE_REGIONS, LEVELS, SKILLS,
} from "../../data/contributor";
import { Checkbox, Field, Input, Panel, RequiredNote, Select, Textarea } from "./Controls";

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
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-md border border-ink-200 text-ink-500 hover:border-ink-300 hover:text-ink-800"
    >
      <X size={16} aria-hidden="true" />
    </button>
  );
}

function AddButton({ onClick, children }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-700 hover:underline"
    >
      <Plus size={15} aria-hidden="true" /> {children}
    </button>
  );
}

/** A group of checkboxes over a list of { id, label }, stored as an array of ids. */
function CheckboxGroup({ legend, hint, options, selected, onChange }) {
  const toggle = (id) => (checked) =>
    onChange(checked ? [...selected, id] : selected.filter((x) => x !== id));
  return (
    <fieldset>
      <legend className="text-sm font-medium text-ink-800">{legend}</legend>
      {hint && <p className="mt-0.5 text-xs text-ink-500">{hint}</p>}
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        {options.map((o) => (
          <Checkbox key={o.id} checked={selected.includes(o.id)} onChange={toggle(o.id)} plain>
            {o.label}
          </Checkbox>
        ))}
      </div>
    </fieldset>
  );
}

function LanguageRows({ rows, onChange }) {
  const list = rows.length ? rows : [EMPTY_LANGUAGE];
  const update = (i, key) => (e) =>
    onChange(list.map((row, j) => (j === i ? { ...row, [key]: e.target.value } : row)));

  return (
    <div className="space-y-4">
      {list.map((row, i) => (
        <div key={i} className="rounded-md border border-ink-200 p-3 sm:p-4">
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Language">
              <Input
                required={i === 0}
                list="language-options"
                value={row.language}
                onChange={update(i, "language")}
                placeholder="e.g. Spanish"
              />
            </Field>
            <Field label="Variety: country or region" hint="e.g. Spain or Mexico for Spanish." optional>
              <Input
                list={LANGUAGE_REGIONS[row.language.trim()] ? `region-options-${i}` : "country-options"}
                value={row.region}
                onChange={update(i, "region")}
              />
              {LANGUAGE_REGIONS[row.language.trim()] && (
                <datalist id={`region-options-${i}`}>
                  {LANGUAGE_REGIONS[row.language.trim()].map((r) => <option key={r} value={r} />)}
                </datalist>
              )}
            </Field>
            <Field label="Dialect or accent" optional>
              <Input value={row.dialect} onChange={update(i, "dialect")} placeholder="e.g. Andalusian, Lahori" />
            </Field>
            <div className="flex items-end gap-2">
              <div className="flex-1">
                <Field label="Level">
                  <Select value={row.level} onChange={update(i, "level")}>
                    {LEVELS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
                  </Select>
                </Field>
              </div>
              {list.length > 1 && (
                <RemoveButton label={`Remove ${row.language || "language"}`} onClick={() => onChange(list.filter((_, j) => j !== i))} />
              )}
            </div>
          </div>
        </div>
      ))}
      <AddButton onClick={() => onChange([...list, { ...EMPTY_LANGUAGE }])}>Add another language</AddButton>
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
      <AddButton onClick={() => onChange([...rows, { ...EMPTY_PAIR }])}>
        {rows.length ? "Add another pair" : "Add a translation pair"}
      </AddButton>
    </div>
  );
}

/**
 * The contributor profile, in three panels: contact, languages, and the work
 * they can do. Used at onboarding and on the Profile page, so both always
 * ask for the same things.
 */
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
        <label className="cursor-pointer rounded-md border border-ink-300 bg-white px-3 py-2 text-sm font-medium text-ink-800 hover:border-ink-400">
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
      <span className="block text-xs text-ink-500">PDF or Word, up to 5 MB. Only Peskaya staff can see it.</span>
      {error && <span className="block text-xs text-signal-error">{error}</span>}
    </div>
  );
}

export default function ProfileFields({ values, onChange, userId, cvPath }) {
  const set = (key) => (e) => onChange({ ...values, [key]: e.target.value });
  const setValue = (key) => (value) => onChange({ ...values, [key]: value });

  return (
    <>
      <Suggestions />

      <Panel title="Contact details">
        <div className="space-y-4">
          <RequiredNote />
          <Field label="Full name" hint="As it appears on your ID and payment account.">
            <Input required value={values.full_name} onChange={set("full_name")} autoComplete="name" />
          </Field>

          <Field label="Phone number" hint="With your country code, e.g. +34 or +92. Use your WhatsApp number if you have one.">
            <Input required type="tel" value={values.phone} onChange={set("phone")} autoComplete="tel" />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Country you live in" hint="Where you are physically based. Many projects depend on it.">
              <Select required value={values.country} onChange={set("country")} autoComplete="country-name">
                <option value="">Choose your country</option>
                {COUNTRIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
            </Field>
            <Field label="Town or city">
              <Input required value={values.city} onChange={set("city")} />
            </Field>
          </div>
        </div>
      </Panel>

      <Panel title="Languages">
        <div className="space-y-6">
          <p className="text-sm text-ink-600 leading-relaxed">
            Most projects recruit native speakers of one regional variety, such as
            Spanish from Spain or French from France. Add each language you speak,
            and where your variety is from.
          </p>
          <LanguageRows rows={values.languages} onChange={setValue("languages")} />

          <div className="border-t border-ink-100 pt-5">
            <p className="text-sm font-medium text-ink-800">
              Translation <span className="font-normal text-ink-500">(optional)</span>
            </p>
            <p className="mb-3 mt-0.5 text-xs text-ink-500">
              Only the directions you can translate to a professional standard.
            </p>
            <PairRows rows={values.translation_pairs} onChange={setValue("translation_pairs")} />
          </div>
        </div>
      </Panel>

      <Panel title="Work and equipment">
        <div className="space-y-6">
          <CheckboxGroup
            legend="Work you can do"
            hint="Choose at least one. No experience is needed for many projects; training is given."
            options={SKILLS}
            selected={values.skills}
            onChange={setValue("skills")}
          />
          <CheckboxGroup
            legend="What you have"
            hint="Recording and collection projects often require specific equipment."
            options={EQUIPMENT}
            selected={values.equipment}
            onChange={setValue("equipment")}
          />
          <Field label="Time you could give">
            <Select required value={values.availability} onChange={set("availability")}>
              <option value="">Choose</option>
              {AVAILABILITY.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </Select>
          </Field>
          <Field
            label="Relevant experience"
            hint="e.g. transcription or translation work, platforms you have worked on, qualifications."
            optional
          >
            <Textarea value={values.experience} onChange={set("experience")} />
          </Field>
          <Field label="LinkedIn or portfolio link" optional>
            <Input type="url" value={values.portfolio_url} onChange={set("portfolio_url")} placeholder="https://" />
          </Field>
          {userId && <CvUpload userId={userId} initialPath={cvPath} />}
          <Field label="How did you hear about us?" optional>
            <Input value={values.heard_from} onChange={set("heard_from")} placeholder="e.g. a Facebook group, a friend" />
          </Field>
        </div>
      </Panel>
    </>
  );
}
