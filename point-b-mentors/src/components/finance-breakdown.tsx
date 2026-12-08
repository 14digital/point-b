"use client";

import { useState } from "react";
import { Panel } from "@/components/dashboard";
import { Empty, FinanceModal, SectionTitle, Sum, plural } from "@/components/finance-modal";
import { MentorPayoutsModal, type MentorDue } from "@/components/mentor-payouts";
import { LEVEL_LABEL } from "@/lib/constants";
import { formatMoney, currencyLabel } from "@/lib/format";
import type { Currency, Level } from "@/lib/types";

interface Tally { sessions: number; grossMinor: number; feeMinor: number | null; payoutMinor: number | null }
export interface CourseRevenueRow {
  id: string; title: string; mentorId: string; mentorName: string;
  enrolments: number; grossMinor: number; mentorFeeMinor: number; companyMinor: number; feePaid: boolean; feePaidAt: string | null;
  /** The fee as agreed, when that was in USD or GBP (mentorFeeMinor is then the PKR equivalent at today's rate). */
  agreedFeeMinor?: number; agreedFeeCurrency?: Currency;
}
export interface FinanceSummary {
  currency: Currency; grossMinor: number; sessions: number;
  refundedMinor: number; refundedCount: number; unpaidCancelledMinor: number; unpaidCancelledCount: number;
  platformRevenueMinor: number | null; mentorPayoutsMinor: number | null; payoutsPaidMinor: number | null; payoutsDueMinor: number | null; listValueMinor: number; discountsMinor: number; repeatSessions: number;
  sessionCount?: number; courseEnrolmentCount?: number; courseGrossMinor?: number; courseMentorFeesMinor?: number; courseCompanyMinor?: number;
  courses?: CourseRevenueRow[];
  tiers: (Tally & { level: Level; currentPercent: number | null; rates: (Tally & { returning: boolean; percent: number | null })[] })[];
  kinds: (Tally & { kind: "ONE_TO_ONE" | "GROUP" })[];
  methods: (Tally & { method: string })[];
  mentors: MentorDue[];
  trend: { unit: "day" | "week" | "month"; points: { period: string; grossMinor: number; sessions: number }[] };
}

type Section = "gross" | "revenue" | "payouts";

const METHOD_LABEL: Record<string, string> = { stripe: "Card", bank: "Bank app / QR", mock: "Demo checkout", wallet: "POINT B balance", unknown: "Not recorded" };
const NOT_SET = "Not configured";
const percentOf = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);
const shortPercent = (n: number) => `${n.toFixed(1).replace(/\.0$/, "")}%`;

/** One currency's money for the period. Each main figure opens its own breakdown. */
export function FinanceBreakdown({ f, period, query, repeatPercent, onChanged, heldMinor }: { f: FinanceSummary; period: string; query: string; repeatPercent: number; onChanged: () => void; heldMinor: number }) {
  const [open, setOpen] = useState<Section | null>(null);
  const money = (v: number | null) => (v == null ? NOT_SET : formatMoney(v, f.currency));
  const share = f.platformRevenueMinor == null ? 0 : percentOf(f.platformRevenueMinor, f.grossMinor);
  const courseCount = f.courses?.length ?? 0;
  const sessionCount = f.sessionCount ?? 0;
  const courseLed = courseCount > 0 && sessionCount === 0;
  const revenueNote = f.platformRevenueMinor == null || f.grossMinor <= 0
    ? undefined
    : courseLed
      ? "Gross − mentor course fees"
      : courseCount > 0
        ? "After mentor payouts"
        : `${shortPercent(share)} of gross`;
  const revenueTotalNote = f.grossMinor > 0 && f.platformRevenueMinor != null
    ? (courseLed
      ? `${money(f.grossMinor)} gross − ${money(f.courseMentorFeesMinor ?? 0)} mentor fees`
      : courseCount > 0
        ? `After mentor payouts · ${money(f.grossMinor)} gross`
        : `${shortPercent(share)} of ${money(f.grossMinor)} gross`)
    : undefined;

  const extras = [
    { label: "Promo discounts", value: money(f.discountsMinor), show: f.discountsMinor > 0 },
    { label: "Returning-student sessions", value: String(f.repeatSessions), show: f.repeatSessions > 0 },
    { label: "Credited to mentee balances", value: money(f.refundedMinor), note: plural(f.refundedCount, "cancelled booking"), show: f.refundedCount > 0 },
    { label: "Balances held, all mentees", value: money(heldMinor), note: "Owed as future sessions", show: heldMinor > 0 },
    { label: "Cancelled before payment", value: money(f.unpaidCancelledMinor), note: `${plural(f.unpaidCancelledCount, "booking")}, nothing received`, show: f.unpaidCancelledCount > 0 },
  ].filter((x) => x.show);
  const converted = (f.courses ?? []).filter((c) => c.agreedFeeCurrency && c.agreedFeeCurrency !== f.currency).length;

  return (
    <Panel className="flex flex-col">
      <span className={`self-start rounded-full px-3 py-1.5 text-xs font-medium text-ink ${f.currency === "PKR" ? "bg-mint" : f.currency === "GBP" ? "bg-sky" : "bg-lilac"}`}>{currencyLabel(f.currency)}</span>

      <button type="button" onClick={() => setOpen("gross")} className="group mt-6 flex items-end justify-between gap-4 rounded-2xl text-left">
        <span className="min-w-0">
          <span className="block text-sm text-ink-soft">Learner sales</span>
          <span className="block font-display text-5xl leading-tight text-ink tabular-nums">{money(f.grossMinor)}</span>
          <span className="block text-xs text-ink-soft">{plural(f.sessions, "paid enrolment")}</span>
        </span>
        <span className="mb-1 inline-flex shrink-0 items-center gap-1 text-xs font-medium text-ink-soft transition-colors group-hover:text-ink">View<Chevron /></span>
      </button>

      {f.trend.points.length > 1 && <Trend f={f} />}

      {f.platformRevenueMinor != null && f.grossMinor > 0 && (
        <div className="mt-5 flex h-2 gap-0.5 overflow-hidden rounded-full" aria-hidden>
          <span className="h-full rounded-l-full bg-brass" style={{ width: `${Math.max(0, Math.min(100, share))}%` }} />
          <span className="h-full flex-1 rounded-r-full bg-ink/15" />
        </div>
      )}

      <div className="mt-4 divide-y divide-line">
        <OpenRow label="Company profit" dot="bg-brass" note={revenueNote} value={money(f.platformRevenueMinor)} onClick={() => setOpen("revenue")} />
        <OpenRow label="Mentor fees due" dot="bg-ink/25" note={f.payoutsPaidMinor ? `${money(f.payoutsPaidMinor)} already paid` : f.mentors.length ? plural(f.mentors.length, "mentor") : undefined} value={money(f.payoutsDueMinor)} onClick={() => setOpen("payouts")} />
      </div>

      {/* Leftovers from 1:1 sessions only show when there is something to report. */}
      {extras.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4 border-t border-line pt-5 text-sm">
          {extras.map((x) => <Stat key={x.label} label={x.label} value={x.value} note={x.note} />)}
        </dl>
      )}
      {converted > 0 && <p className="mt-auto pt-5 text-xs text-ink-soft">{plural(converted, "mentor fee")} agreed in USD or GBP {converted === 1 ? "is" : "are"} counted in rupees at today&rsquo;s exchange rate.</p>}

      {open === "gross" && <FinanceModal label="Learner sales" eyebrow={`${currencyLabel(f.currency)} · ${period}`} title="Learner sales" total={money(f.grossMinor)} totalNote={plural(f.sessions, "paid enrolment")} onClose={() => setOpen(null)}><GrossDetail f={f} /></FinanceModal>}
      {open === "revenue" && <FinanceModal label="Company profit" eyebrow={`${currencyLabel(f.currency)} · ${period}`} title="Company profit" total={money(f.platformRevenueMinor)} totalNote={revenueTotalNote} onClose={() => setOpen(null)}><RevenueDetail f={f} repeatPercent={repeatPercent} /></FinanceModal>}
      {open === "payouts" && <MentorPayoutsModal currency={f.currency} period={period} query={query} mentors={f.mentors} grossMinor={f.grossMinor} revenueMinor={f.platformRevenueMinor} payoutMinor={f.mentorPayoutsMinor} paidMinor={f.payoutsPaidMinor} dueMinor={f.payoutsDueMinor} onChanged={onChanged} onClose={() => setOpen(null)} />}
    </Panel>
  );
}

const Chevron = () => <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden><path d="M7.5 4.5 13 10l-5.5 5.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

function OpenRow({ label, note, value, dot, onClick }: { label: string; note?: string; value: string; dot: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="group -mx-3 flex w-[calc(100%+1.5rem)] items-center gap-3 rounded-xl px-3 py-3 text-left transition-colors hover:bg-paper">
      <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${dot}`} aria-hidden />
      <span className="min-w-0 flex-1 text-sm text-ink">{label}{note && <span className="block text-xs text-ink-soft">{note}</span>}</span>
      <span className="whitespace-nowrap text-right font-medium text-ink tabular-nums">{value}</span>
      <span className="text-ink-soft transition-transform group-hover:translate-x-0.5"><Chevron /></span>
    </button>
  );
}

const Stat = ({ label, value, note }: { label: string; value: string; note?: string }) => (
  <div className="min-w-0">
    <dt className="text-xs text-ink-soft">{label}</dt>
    <dd className="mt-0.5 text-ink tabular-nums">{value}</dd>
    {note && <dd className="text-xs text-ink-soft">{note}</dd>}
  </div>
);

function ShareList({ rows, total, currency }: { rows: { key: string; label: string; t: Tally }[]; total: number; currency: Currency }) {
  return (
    <ul className="space-y-4">
      {rows.map(({ key, label, t }) => (
        <li key={key} className={t.sessions ? "" : "text-ink-soft"}>
          <div className="flex items-baseline justify-between gap-4 text-sm">
            <span className={t.sessions ? "text-ink" : ""}>{label}<span className="ml-2 text-xs text-ink-soft">{plural(t.sessions, "booking")}</span></span>
            <span className="whitespace-nowrap tabular-nums">{formatMoney(t.grossMinor, currency)}</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-paper-dim" aria-hidden><span className="block h-full rounded-full bg-ink/70" style={{ width: `${percentOf(t.grossMinor, total)}%` }} /></div>
        </li>
      ))}
    </ul>
  );
}

function GrossDetail({ f }: { f: FinanceSummary }) {
  const money = (v: number) => formatMoney(v, f.currency);
  if (!f.sessions) return <Empty>No paid bookings in this period.</Empty>;
  return (
    <>
      <section>
        <SectionTitle>How it adds up</SectionTitle>
        <Sum lines={[["Value before promo codes", money(f.listValueMinor)], ["Promo discounts", `− ${money(f.discountsMinor)}`], ["Gross booking value", money(f.grossMinor), true]]} />
      </section>
      <section>
        <SectionTitle>By session type</SectionTitle>
        <ShareList currency={f.currency} total={f.grossMinor} rows={f.kinds.map((k) => ({ key: k.kind, label: k.kind === "GROUP" ? "Courses / group" : "1:1 sessions", t: k }))} />
      </section>
      <section>
        <SectionTitle>By payment method</SectionTitle>
        <ShareList currency={f.currency} total={f.grossMinor} rows={f.methods.map((m) => ({ key: m.method, label: METHOD_LABEL[m.method] ?? m.method, t: m }))} />
      </section>
    </>
  );
}

function RevenueDetail({ f, repeatPercent }: { f: FinanceSummary; repeatPercent: number }) {
  const money = (v: number | null) => (v == null ? NOT_SET : formatMoney(v, f.currency));
  const courses = f.courses ?? [];
  const sessionTiers = f.tiers.filter((t) => t.sessions > 0);
  const showTiers = (f.sessionCount ?? 0) > 0;
  return (
    <>
      <section>
        <SectionTitle>How it adds up</SectionTitle>
        <Sum lines={[
          ["Gross booking value", money(f.grossMinor)],
          ["Mentor payouts (fixed course fees + 1:1 share)", f.mentorPayoutsMinor == null ? NOT_SET : `− ${money(f.mentorPayoutsMinor)}`],
          ["Company revenue", money(f.platformRevenueMinor), true],
        ]} />
        <p className="mt-3 text-xs leading-relaxed text-ink-soft">For courses, company revenue is learner payments minus the mentor&apos;s fixed course fee — not a Professional / Senior Specialist / Executive commission percentage.</p>
      </section>

      <section>
        <SectionTitle>By course</SectionTitle>
        {!courses.length ? <Empty>No published courses in this period.</Empty> : (
          <ul className="space-y-3">
            {courses.map((c) => (
              <li key={c.id} className="rounded-2xl border border-line p-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-ink">{c.title}</p>
                    <p className="mt-0.5 text-xs text-ink-soft">{c.mentorName} · {plural(c.enrolments, "enrolment")} · {money(c.grossMinor)} gross · fee {money(c.mentorFeeMinor)}{c.feePaid ? " · paid" : " · unpaid"}</p>
                  </div>
                  <p className={`whitespace-nowrap font-display text-2xl leading-none tabular-nums ${c.enrolments || c.mentorFeeMinor ? "text-ink" : "text-ink-soft"}`}>{money(c.companyMinor)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {showTiers && (
        <section>
          <SectionTitle>1:1 by tier</SectionTitle>
          {!sessionTiers.length ? <Empty>No paid 1:1 sessions in this period.</Empty> : (
            <ul className="space-y-3">
              {f.tiers.map((t) => (
                <li key={t.level} className="rounded-2xl border border-line p-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-ink">{LEVEL_LABEL[t.level]}</p>
                      <p className="mt-0.5 text-xs text-ink-soft">{t.currentPercent == null ? "No commission set" : `${t.currentPercent}% commission`}{t.sessions ? ` · ${plural(t.sessions, "session")} · ${money(t.grossMinor)} gross` : " · No sessions"}</p>
                    </div>
                    <p className={`whitespace-nowrap font-display text-2xl leading-none tabular-nums ${t.sessions ? "text-ink" : "text-ink-soft"}`}>{money(t.feeMinor)}</p>
                  </div>
                  {t.rates.length > 0 && (
                    <ul className="mt-3 space-y-1.5 border-t border-line pt-3 text-xs text-ink-soft">
                      {t.rates.map((r) => (
                        <li key={`${r.returning}-${r.percent}`} className="flex justify-between gap-4">
                          <span>{r.returning ? "Returning mentees" : "Standard rate"} at {r.percent == null ? "no set rate" : `${r.percent}%`}, on {money(r.grossMinor)}</span>
                          <span className="whitespace-nowrap text-ink tabular-nums">{money(r.feeMinor)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-xs leading-relaxed text-ink-soft">Tier commissions apply only to 1:1 sessions. Returning mentees are charged {repeatPercent}% on 1:1, unless their mentor&apos;s tier is already lower.</p>
        </section>
      )}
    </>
  );
}

/** Gross booked per day, week or month across the chosen dates. Hover or focus a bar for its figures. */
function Trend({ f }: { f: FinanceSummary }) {
  const [active, setActive] = useState<number | null>(null);
  const pts = f.trend.points;
  const max = Math.max(1, ...pts.map((p) => p.grossMinor));
  const label = (iso: string) => {
    const d = new Date(iso + "T12:00:00Z");
    return f.trend.unit === "month" ? d.toLocaleDateString("en-GB", { month: "short", year: "numeric" }) : f.trend.unit === "week" ? `Week of ${d.toLocaleDateString("en-GB", { day: "numeric", month: "short" })}` : d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
  };
  const shown = active != null ? pts[active] : null;
  const best = pts.reduce((b, p) => (p.grossMinor > b.grossMinor ? p : b), pts[0]);
  return (
    <div className="mt-5">
      <div className="flex items-baseline justify-between gap-3 text-xs">
        <span className="text-ink-soft">Gross by {f.trend.unit}</span>
        <span className="tabular-nums text-ink">{shown ? <>{label(shown.period)} · <span className="font-medium">{formatMoney(shown.grossMinor, f.currency)}</span> · {plural(shown.sessions, "booking")}</> : best.grossMinor ? <span className="text-ink-soft">Best: {label(best.period)}, {formatMoney(best.grossMinor, f.currency)}</span> : <span className="text-ink-soft">No paid bookings yet</span>}</span>
      </div>
      <div className="mt-2 flex h-20 items-end gap-[2px] border-b border-line" role="img" aria-label={`Gross booking value by ${f.trend.unit}, highest ${formatMoney(best.grossMinor, f.currency)}`} onMouseLeave={() => setActive(null)}>
        {pts.map((p, i) => (
          <button key={p.period} type="button" tabIndex={-1} onMouseEnter={() => setActive(i)} onFocus={() => setActive(i)} aria-label={`${label(p.period)}: ${formatMoney(p.grossMinor, f.currency)}`}
            className="group flex h-full min-w-0 flex-1 items-end">
            <span className={`block w-full rounded-t-[3px] transition-colors ${p.grossMinor ? (active === i ? "bg-ink" : "bg-ink/35 group-hover:bg-ink") : "bg-line"}`} style={{ height: p.grossMinor ? `${Math.max(6, (p.grossMinor / max) * 100)}%` : "2px" }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[10px] text-ink-soft"><span>{label(pts[0].period).replace(/^Week of /, "")}</span><span>{label(pts[pts.length - 1].period).replace(/^Week of /, "")}</span></div>
    </div>
  );
}
