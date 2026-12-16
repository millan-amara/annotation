import { useState } from "react";
import { useAuth, formatDate, formatMoney, periodLabel } from "../../lib/portal";
import { useContributorData } from "../../lib/usePortalData";
import { PAYMENT_TERMS } from "../../data/portal";
import PortalLayout from "../../components/portal/PortalLayout";
import PayoutForm from "../../components/portal/PayoutForm";
import { Balance, PayoutDestination, Statement } from "../../components/portal/Money";
import { Notice, Panel, Spinner } from "../../components/portal/Controls";
import { Button } from "../../components/ui/Button";

/** 1st, 2nd, 3rd, 15th... */
function ordinal(n) {
  const teen = n % 100 >= 11 && n % 100 <= 13;
  const suffix = teen ? "th" : { 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th";
  return `${n}${suffix}`;
}

function PayoutPanel() {
  const { user, profile, payout, refresh } = useAuth();
  const [saved, setSaved] = useState(false);
  const [editing, setEditing] = useState(false);

  if (!payout || editing) {
    return (
      <Panel title="Payment details">
        {!payout && (
          <p className="mb-5 text-[15px] text-ink-600">
            Where should we send your earnings? You can change this any time.
          </p>
        )}
        <PayoutForm
          userId={user.id}
          phone={profile.phone}
          country={profile.country}
          fullName={profile.full_name}
          payout={payout}
          onSaved={async () => {
            await refresh();
            setEditing(false);
            setSaved(true);
          }}
          onCancel={payout ? () => setEditing(false) : undefined}
        />
      </Panel>
    );
  }

  return (
    <Panel
      title="Payment details"
      action={<Button variant="secondary" onClick={() => { setSaved(false); setEditing(true); }}>Change</Button>}
    >
      <Notice tone="success">{saved && "Payment details saved."}</Notice>
      <p className="text-[15px] text-ink-900"><PayoutDestination payout={payout} /></p>
      {payout.updated_at && <p className="mt-1.5 text-[13px] text-ink-500">Updated {formatDate(payout.updated_at)}</p>}
    </Panel>
  );
}

export default function PortalPayments() {
  const { profile, payout } = useAuth();
  const { payments, totals, loaded, error } = useContributorData(profile.id, payout);

  const aside = (
    <>
      <Panel title="How you're paid">
        <dl className="space-y-2.5 text-[15px]">
          <div>
            <dt className="text-[13px] text-ink-500">When</dt>
            <dd className="text-ink-900">Monthly, by the {ordinal(PAYMENT_TERMS.payDay)}, for work accepted the month before</dd>
          </div>
          <div>
            <dt className="text-[13px] text-ink-500">How</dt>
            <dd className="text-ink-900">{PAYMENT_TERMS.methods}</dd>
          </div>
          <div>
            <dt className="text-[13px] text-ink-500">Fees</dt>
            <dd className="text-ink-900">We pay the cost of sending</dd>
          </div>
        </dl>
        <details className="group mt-3">
          <summary className="inline-flex h-11 cursor-pointer list-none items-center text-[15px] font-medium text-accent-700 hover:underline [&::-webkit-details-marker]:hidden">
            Currency, rates and minimums
          </summary>
          <p className="mt-1 text-sm leading-relaxed text-ink-700">{PAYMENT_TERMS.conversion}</p>
        </details>
      </Panel>
    </>
  );

  return (
    <PortalLayout title="Payments" aside={aside}
      summary={error ? <Notice tone="error">{error}</Notice> : !loaded ? <Spinner /> : <Balance totals={totals} payout={payout} />}
    >
      <PayoutPanel />

      {loaded && !error && <>
      <Panel title="Monthly statement">
        <Statement lines={totals.statement} />
      </Panel>

      <Panel title="Payment history">
        {payments.length === 0 ? (
          <p className="text-sm text-ink-500">Completed transfers will appear here with their date, method and reference.</p>
        ) : (
          <ul className="divide-y divide-ink-100">
            {payments.map((p) => (
              <li key={p.id} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                <div>
                  <p className="text-sm font-medium text-ink-900">
                    {formatDate(p.paid_on)}
                    {p.period && <span className="font-normal text-ink-500"> · for {periodLabel(p.period)}</span>}
                  </p>
                  <p className="text-xs text-ink-500">
                    {p.method}
                    {p.reference && ` · ${p.reference}`}
                  </p>
                  {p.local_amount && (
                    <p className="mt-0.5 text-xs text-ink-500">
                      Sent as {formatMoney(p.local_amount, p.local_currency)}
                      {p.exchange_rate && ` at ${Number(p.exchange_rate)}`}
                      {p.rate_source && ` (${p.rate_source})`}
                    </p>
                  )}
                  {p.note && <p className="mt-1 text-sm text-ink-700">{p.note}</p>}
                </div>
                <p className="font-display text-base font-semibold text-ink-950 tabular-nums">
                  {formatMoney(p.amount, p.currency)}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
      </>}
    </PortalLayout>
  );
}
