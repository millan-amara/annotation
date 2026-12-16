import { useState } from "react";
import { Smartphone, Landmark, Wallet, Mail } from "lucide-react";
import { supabase } from "../../lib/supabase";
import { COUNTRIES } from "../../data/countries";
import { PAYMENT_TERMS } from "../../data/portal";
import { BANK_FIELDS, bankProblem } from "../../lib/bankTransfer";
import { Checkbox, Field, Input, Notice, Select, Textarea } from "./Controls";
import { Button } from "../ui/Button";

const METHODS = [
  { id: "payoneer", label: "Payoneer", icon: Wallet, hint: "Account email" },
  { id: "bank", label: "Bank transfer", icon: Landmark, hint: "Direct to your account" },
  { id: "paypal", label: "PayPal", icon: Mail, hint: "Account email" },
  { id: "mpesa", label: "M-Pesa", icon: Smartphone, hint: "Mobile money", kenyaOnly: true },
];

const FIELDS = ["mpesa_number", "mpesa_name", "account_email", ...BANK_FIELDS];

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
    v.account_name ||= payout?.method === "mpesa" ? "" : fullName || "";
    return v;
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (key) => (e) => setValues({ ...values, [key]: e.target.value });
  const domestic = values.bank_country === "Kenya";
  const changeBankCountry = e => {
    const next = e.target.value;
    // Invalidate destination-specific fields when switching banking routes.
    setValues(prev => ({
      ...prev, bank_country: next, iban: "", account_number: "", swift_code: "",
      bank_name: "", bank_address: "", bank_branch: "", routing_code: "", intermediary_details: "",
    }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const keep = {
      mpesa: ["mpesa_number", "mpesa_name"],
      payoneer: ["account_email", "account_name"],
      paypal: ["account_email", "account_name"],
      bank: BANK_FIELDS,
    }[method];
    const row = { user_id: userId, method };
    for (const f of FIELDS) row[f] = keep.includes(f) ? clean(values[f]) : null;
    if (method === "mpesa" && sameAsPhone) row.mpesa_number = phone;
    if (row.account_email) row.account_email = row.account_email.toLowerCase();
    if (domestic) row.iban = null;
    if (row.iban) row.iban = row.iban.replace(/\s+/g, "").toUpperCase();
    if (row.swift_code) row.swift_code = row.swift_code.replace(/\s/g, "").toUpperCase();
    if (method === "bank") {
      const problem = bankProblem(row);
      if (problem) return setError(problem);
    }
    // Do not require migration 008 for other methods or existing basic details.
    for (const key of ["beneficiary_address", "bank_address", "routing_code", "intermediary_details"]) {
      if (!payout?.[key] && !row[key]) delete row[key];
    }
    setError("");
    setBusy(true);

    const { error: saveError } = await supabase.from("payout_details").upsert(row);
    setBusy(false);
    if (saveError) setError(saveError.code === "PGRST204"
      ? "We could not save the transfer details. Please contact support."
      : saveError.message);
    else onSaved();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <fieldset>
        <legend className="mb-2.5 text-[15px] font-medium text-ink-900">How should we pay you?</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          {methods.map((m) => (
            <label
              key={m.id}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3.5 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent-300 ${
                method === m.id ? "border-accent-600 bg-accent-50 ring-1 ring-accent-600" : "border-ink-200 bg-white hover:border-ink-400"
              }`}
            >
              <input
                type="radio"
                name="method"
                value={m.id}
                checked={method === m.id}
                onChange={() => { setError(""); setMethod(m.id); }}
                className="sr-only"
              />
              <m.icon size={20} className={method === m.id ? "text-accent-700" : "text-ink-500"} aria-hidden="true" />
              <span>
                <span className="block text-[15px] font-medium text-ink-900">{m.label}</span>
                <span className="block text-[13px] text-ink-500">{m.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      {method === "mpesa" && (
        <div className="space-y-4">
          <Checkbox checked={sameAsPhone} onChange={setSameAsPhone} plain>
            My M-Pesa number is my phone number, {phone}
          </Checkbox>
          {!sameAsPhone && (
            <Field label="M-Pesa number">
              <Input required type="tel" value={values.mpesa_number} onChange={set("mpesa_number")} placeholder="+254 712 345 678" />
            </Field>
          )}
          <Field label="Name registered on M-Pesa" hint="Exactly as M-Pesa shows it">
            <Input required value={values.mpesa_name} onChange={set("mpesa_name")} />
          </Field>
        </div>
      )}

      {(method === "payoneer" || method === "paypal") && (
        <div className="space-y-4">
          <Field label={`${method === "payoneer" ? "Payoneer" : "PayPal"} sign-in email`}>
            <Input required type="email" value={values.account_email} onChange={set("account_email")} />
          </Field>
          <Field label="Name on the account" hint="Must be your own account">
            <Input required value={values.account_name} onChange={set("account_name")} />
          </Field>
          {method === "payoneer" && (
            <p className="text-[13px] text-ink-500">
              No account yet? Opening one at payoneer.com is free.
            </p>
          )}
        </div>
      )}

      {method === "bank" && (
        <div className="space-y-4">
          <Field label="Bank country">
            <Select required value={values.bank_country} onChange={changeBankCountry} autoComplete="off">
              <option value="">Choose the country of your bank</option>
              {values.bank_country && !COUNTRIES.includes(values.bank_country) && (
                <option value={values.bank_country}>{values.bank_country}</option>
              )}
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </Field>
          {values.bank_country && <>
            <p className="rounded-lg bg-ink-50 p-3 text-sm text-ink-700">
              {domestic ? "Transfer currency: KES" :
                `Transfer currency: USD. Balances below US$${PAYMENT_TERMS.bankTransferMinimum} carry over to the next month.`}
            </p>
            <Field label="Account holder’s full name" hint="Use your name exactly as it appears on your bank account.">
              <Input required value={values.account_name} onChange={set("account_name")} />
            </Field>
            <Field label="Bank name">
              <Input required value={values.bank_name} onChange={set("bank_name")} />
            </Field>
            {!domestic && (
              <Field label="IBAN" optional hint="Use the IBAN if your bank provides one. Otherwise enter your account number below.">
                <Input value={values.iban} onChange={set("iban")} autoCapitalize="characters" spellCheck={false} />
              </Field>
            )}
            <Field label="Account number" optional={!domestic && !!clean(values.iban)}>
              <Input required={domestic || !clean(values.iban)} value={values.account_number} onChange={set("account_number")} autoComplete="off" />
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="SWIFT / BIC" optional={domestic} hint="8 or 11 characters">
                <Input required={!domestic} value={values.swift_code} onChange={set("swift_code")} autoCapitalize="characters" spellCheck={false} />
              </Field>
              <Field label="Branch" optional>
                <Input value={values.bank_branch} onChange={set("bank_branch")} />
              </Field>
            </div>
            <Field label="Routing or clearing code" optional hint="Enter the code type and number shown in your bank’s transfer instructions, such as ABA, IFSC or sort code.">
              <Input value={values.routing_code} onChange={set("routing_code")} maxLength={100} />
            </Field>
            <details className="portal-disclosure rounded-lg border border-ink-200 px-4"
              open={Boolean(payout?.bank_address || payout?.beneficiary_address || payout?.intermediary_details) || undefined}>
              <summary>Addresses and intermediary bank details</summary>
              <div className="space-y-4 pb-4">
                <p className="text-sm text-ink-600">Complete these fields when your bank’s incoming transfer instructions call for them.</p>
                <Field label="Account holder’s address" optional hint="Use the full address on your bank records, including country and postal code.">
                  <Textarea rows={2} value={values.beneficiary_address} onChange={set("beneficiary_address")} maxLength={300} />
                </Field>
                <Field label="Bank address" optional>
                  <Textarea rows={2} value={values.bank_address} onChange={set("bank_address")} maxLength={300} />
                </Field>
                <Field label="Intermediary bank" optional hint="Include the bank name, SWIFT / BIC and any routing reference supplied by your bank.">
                  <Textarea rows={3} value={values.intermediary_details} onChange={set("intermediary_details")} maxLength={500} />
                </Field>
              </div>
            </details>
            <p className="text-sm text-ink-600">Never enter a PIN, password or card security code.</p>
          </>}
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
