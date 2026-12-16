import { Link } from "react-router-dom";
import { ArrowUpRight, Wallet } from "lucide-react";
import { formatAmounts, formatDate, formatMoney, periodLabel, PAYOUT_METHOD_LABELS } from "../../lib/portal";
import { PAYMENT_TERMS } from "../../data/portal";

export function PayoutDestination({ payout }) {
  const email = payout.account_email || "";
  const number = payout.method === "mpesa" ? payout.mpesa_number : payout.iban || payout.account_number;
  const masked = ["paypal", "payoneer"].includes(payout.method)
    ? email.slice(0, 1) + "****@" + email.split("@").pop()
    : "**** " + String(number || "").replace(/\s/g, "").slice(-4);
  return <>{PAYOUT_METHOD_LABELS[payout.method]} {masked}</>;
}

export function Balance({ totals, payout, overview = false }) {
  const due = Object.keys(totals.due).length > 0;
  const carried = Object.keys(totals.carried).length > 0;
  const date = totals.nextPayDate;
  const stats = overview
    ? [["Work logged", totals.logged], ["In review", totals.pending]]
    : [["Total earned", formatAmounts(totals.earned)], ["Total paid", formatAmounts(totals.paid)]];
  return (
    <section className="grid gap-4 lg:grid-cols-2" aria-label="Account summary">
      <div className="portal-balance flex flex-col justify-center gap-2 p-5 sm:p-6">
        <div className="flex items-center gap-2 text-sm font-medium">
          <Wallet size={18} />{due ? "Payment due" : "Earnings this month"}
          {overview && <Link to="/user/payments" className="ml-auto flex items-center gap-1 text-xs hover:underline">Payments <ArrowUpRight size={15}/></Link>}
        </div>
        <p className="text-3xl font-semibold tracking-tight">{formatAmounts(due ? totals.due : totals.accruing)}</p>
        <p className="text-sm text-violet-100">
          {!payout ? "Add payment details to receive earnings" : <PayoutDestination payout={payout} />}
          {payout && date && (due || !carried) && (
            <span className="block">{due ? "Due by" : "Estimated payment by"} {formatDate(date)}</span>
          )}
        </p>
        {carried && <p className="text-sm">Carried over separately: {formatAmounts(totals.carried)}. Bank transfers require US${PAYMENT_TERMS.bankTransferMinimum}.</p>}
      </div>
      <div className="portal-panel flex flex-col justify-center gap-5 p-5 sm:p-6">
        <div className="flex items-center justify-between text-sm font-medium">
          {overview ? "Work overview" : "All-time totals"}
          {overview && <Link to="/user/submissions" className="flex items-center gap-1 text-xs text-accent-700 hover:underline">Submissions <ArrowUpRight size={15}/></Link>}
        </div>
        <dl className="grid grid-cols-2 divide-x divide-ink-200">
          {stats.map(([label, value]) => <div key={label} className="first:pr-3 last:pl-5">
            <dt className="text-sm text-ink-500">{label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{value}</dd>
          </div>)}
        </dl>
      </div>
    </section>
  );
}

const STATUS = {
  accruing: { label: "In progress", className: "text-ink-600" },
  due: { label: "Due", className: "text-accent-700" },
  paid: { label: "Paid", className: "text-signal-success" },
  carried: { label: "Carried over", className: "text-ink-600" },
};

/** One line per month: earned, paid, and whether it's open, due or settled. */
export function Statement({ lines }) {
  if (lines.length === 0) {
    return <p className="text-sm text-ink-500">Nothing yet. Accepted work will appear here by month.</p>;
  }
  return (
    <ul className="divide-y divide-ink-100">
      {lines.map((l) => {
        const status = STATUS[l.status];
        return (
          <li key={`${l.period}-${l.currency}`} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
            <div>
              <p className="text-sm font-medium text-ink-900">{periodLabel(l.period)}</p>
              <p className="text-xs text-ink-500">
                Earned {formatMoney(l.earned, l.currency)}
                {l.paid > 0 && ` · paid ${formatMoney(l.paid, l.currency)}`}
              </p>
            </div>
            <div className="max-w-[50%] text-right">
              <p className="font-display text-base font-semibold text-ink-950 tabular-nums">
                {formatMoney(l.status === "paid" ? l.paid : l.outstanding, l.currency)}
              </p>
              <p className={`text-xs font-medium ${status.className}`}>
                {l.status === "paid"
                  ? status.label
                  : l.status === "carried"
                    ? `${status.label}: under the US$${PAYMENT_TERMS.bankTransferMinimum} bank-transfer minimum`
                    : l.status === "due" && l.payDate < new Date()
                    ? "Due now"
                    : `${status.label}: ${l.status === "due" ? "due" : "estimated"} by ${formatDate(l.payDate)}`}
              </p>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
