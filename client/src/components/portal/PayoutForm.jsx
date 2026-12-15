import { useState } from "react";
import { Smartphone, Landmark, Wallet, Mail } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { COUNTRIES } from "../../data/countries";
import { PAYMENT_TERMS } from "../../data/portal";
import { Checkbox, Field, Input, Notice, RequiredNote } from "./Controls";
import { Button } from "../ui/Button";

/**
 * Methods offered, in the order shown: the international ones first, since
 * most contributors are outside Kenya. M-Pesa is offered only to people in
 * Kenya, where we send it from. PayPal cannot pay out in some countries
 * (Pakistan among them), so it is offered with that caveat rather than
 * hidden: availability changes and the contributor knows their own account.
 */
const METHODS = [
  { id: "payoneer", label: "Payoneer", icon: Wallet, hint: "Works in most countries. Withdraw to your local bank." },
  { id: "bank", label: "Bank transfer", icon: Landmark, hint: `To a bank account in your name, in any country. Outside Kenya, sent once your balance reaches US$${PAYMENT_TERMS.bankTransferMinimum}.` },
  { id: "paypal", label: "PayPal", icon: Mail, hint: "Where PayPal can receive payments. Not available in some countries, including Pakistan." },
  { id: "mpesa", label: "M-Pesa", icon: Smartphone, hint: "Paid straight to your phone, in KES.", kenyaOnly: true },
];

const FIELDS = [
  "mpesa_number", "mpesa_name", "account_email", "bank_name", "bank_branch",
  "bank_country", "account_name", "account_number", "iban", "swift_code",
];

const clean = (value) => (value || "").trim() || null;

/**
 * Choose a payout method and enter the details for it. Saving replaces the
 * contributor's single payout_details row and clears the fields of the
 * methods they didn't choose, so stale details are never paid to.
 */
export default function PayoutForm({ userId, phone, country, fullName, payout, onSaved, onCancel }) {
  const inKenya = country === "Kenya";
  const methods = METHODS.filter((m) => !m.kenyaOnly || inKenya || payout?.method === m.id);
  const [method, setMethod] = useState(payout?.method || "payoneer");
  const [sameAsPhone, setSameAsPhone] = useState(!payout?.mpesa_number || payout.mpesa_number === phone);
  const [values, setValues] = useState(() => {
    const v = Object.fromEntries(FIELDS.map((f) => [f, payout?.[f] || ""]));
    v.bank_country ||= country || "";
    v.account_name ||= payout?.method === "mpesa" ? "" : fullName || "";
    return v;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
  const kenyanBank = values.bank_country === "Kenya";

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (method === "bank" && !clean(values.iban) && !clean(values.account_number)) {
      setError("Enter your IBAN or your account number.");
      return;
    }
    setBusy(true);
    setError("");

    const keep = {
      mpesa: ["mpesa_number", "mpesa_name"],
      payoneer: ["account_email", "account_name"],
      paypal: ["account_email", "account_name"],
      bank: ["bank_name", "bank_branch", "bank_country", "account_name", "account_number", "iban", "swift_code"],
    }[method];
    const row = { user_id: userId, method };
    for (const f of FIELDS) row[f] = keep.includes(f) ? clean(values[f]) : null;
    if (method === "mpesa" && sameAsPhone) row.mpesa_number = phone;
    if (row.account_email) row.account_email = row.account_email.toLowerCase();
    if (row.iban) row.iban = row.iban.replace(/\s+/g, "").toUpperCase();
    if (row.swift_code) row.swift_code = row.swift_code.toUpperCase();

    const { error: saveError } = await supabase.from("payout_details").upsert(row);
    setBusy(false);
    if (saveError) setError(saveError.message);
    else onSaved();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-800">How would you like to be paid?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {methods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer gap-3 rounded-md border p-3 ${
                method === m.id ? "border-accent-600 bg-accent-50" : "border-ink-200 bg-white hover:border-ink-300"
              }`}
            >
              <input
                type="radio"
                name="method"
                value={m.id}
                checked={method === m.id}
                onChange={() => setMethod(m.id)}
                className="sr-only"
              />
              <m.icon size={20} className={method === m.id ? "text-accent-700" : "text-ink-500"} aria-hidden="true" />
              <span>
                <span className="block text-sm font-medium text-ink-900">{m.label}</span>
                <span className="block text-xs text-ink-500">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <RequiredNote />

      {method === "mpesa" && (
        <div className="space-y-4">
          <Checkbox checked={sameAsPhone} onChange={setSameAsPhone} plain>
            My M-Pesa number is my phone number, {phone}
          </Checkbox>
          {!sameAsPhone && (
            <Field label="M-Pesa number" hint="Include your country code.">
              <Input required type="tel" value={values.mpesa_number} onChange={set("mpesa_number")} />
            </Field>
          )}
          <Field
            label="Name registered on M-Pesa"
            hint="Exactly as M-Pesa shows it. We check it before sending, so money never goes to the wrong person."
          >
            <Input required value={values.mpesa_name} onChange={set("mpesa_name")} />
          </Field>
        </div>
      )}

      {(method === "payoneer" || method === "paypal") && (
        <div className="space-y-4">
          <Field
            label={`${method === "payoneer" ? "Payoneer" : "PayPal"} account email`}
            hint="The email address you sign in to the account with."
          >
            <Input required type="email" value={values.account_email} onChange={set("account_email")} />
          </Field>
          <Field label="Name on the account" hint="It must be yours. We check it before sending.">
            <Input required value={values.account_name} onChange={set("account_name")} />
          </Field>
          {method === "payoneer" && (
            <p className="text-xs text-ink-500 leading-relaxed">
              No Payoneer account yet? Opening one is free at payoneer.com. Use the same
              name as on this profile.
            </p>
          )}
        </div>
      )}

      {method === "bank" && (
        <div className="space-y-4">
          <datalist id="bank-country-options">
            {COUNTRIES.map((c) => <option key={c} value={c} />)}
          </datalist>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Country of the bank">
              <Input required list="bank-country-options" value={values.bank_country} onChange={set("bank_country")} />
            </Field>
            <Field label="Bank name">
              <Input required value={values.bank_name} onChange={set("bank_name")} />
            </Field>
          </div>
          <Field label="Account name" hint="The name the account is held in. It must be yours.">
            <Input required value={values.account_name} onChange={set("account_name")} />
          </Field>
          {!kenyanBank && (
            <Field label="IBAN" hint="Banks in Europe, the UK, Pakistan and many other countries use one. Leave blank if yours doesn't." optional>
              <Input value={values.iban} onChange={set("iban")} autoCapitalize="characters" />
            </Field>
          )}
          <Field
            label="Account number"
            hint={kenyanBank ? undefined : "Needed if you have no IBAN."}
            optional={!kenyanBank}
          >
            <Input required={kenyanBank} value={values.account_number} onChange={set("account_number")} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="SWIFT / BIC code" hint={kenyanBank ? undefined : "Needed for international transfers."} optional={kenyanBank}>
              <Input required={!kenyanBank} value={values.swift_code} onChange={set("swift_code")} autoCapitalize="characters" />
            </Field>
            <Field label="Branch" optional>
              <Input value={values.bank_branch} onChange={set("bank_branch")} />
            </Field>
          </div>
        </div>
      )}

      <Notice tone="error">{error}</Notice>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" loading={busy}>Save payment details</Button>
        {onCancel && (
          <Button variant="secondary" onClick={onCancel}>Cancel</Button>
        )}
      </div>
    </form>
  );
}
