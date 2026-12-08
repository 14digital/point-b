"use client";

import { useState } from "react";
import Link from "next/link";
import { Container, EmptyState, Mark, MentorPhoto, Skeleton, pastelFor } from "@/components/ui";
import { Reveal } from "@/components/motion";
import { ComingSoon, classesLabel, courseTone } from "@/components/course-card";
import { Flag } from "@/components/flag";
import { useApi } from "@/lib/use-api";
import { fmtDate, formatMoney } from "@/lib/format";
import type { FacultyMember } from "@/lib/types";

const FILTERS = [["all", "Everyone"], ["teaching", "Teaching now"], ["soon", "Coming soon"]] as const;
type Filter = (typeof FILTERS)[number][0];

/**
 * The faculty, laid out like a printed prospectus: a portrait hero, the people teaching this season as feature
 * spreads, then the whole faculty as an index. On desktop, hovering a name in the index floats their portrait.
 */
export function FacultyPage() {
  const { data, loading, error } = useApi<FacultyMember[]>("/courses/faculty");
  const list = data ?? [];
  const teaching = list.filter((m) => m.courses.length > 0);

  return (
    <div className="relative overflow-x-clip pb-28">
      <div aria-hidden className="pointer-events-none absolute -right-48 -top-48 h-[520px] w-[520px] rounded-full bg-mint/50 blur-[130px]" />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-[420px] h-[380px] w-[380px] rounded-full bg-sky/50 blur-[120px]" />

      {loading ? (
        <Container className="space-y-6 pt-20"><Skeleton className="h-64 rounded-[2rem]" /><Skeleton className="h-96 rounded-[2rem]" /></Container>
      ) : error ? (
        <Container className="pt-20"><EmptyState title="The faculty couldn’t load" description={error} /></Container>
      ) : list.length === 0 ? (
        <Container className="pt-20"><ComingSoon title="Our faculty is being announced" body="A small group of senior leaders is coming to Pakistan to teach. Each one appears here with their story and their courses as soon as dates are confirmed." /></Container>
      ) : (
        <>
          <Hero list={list} teaching={teaching.length} />
          {teaching.length > 0 && <Teaching list={teaching} />}
          <Index list={list} />
        </>
      )}
    </div>
  );
}

function Hero({ list, teaching }: { list: FacultyMember[]; teaching: number }) {
  const countries = new Set(list.map((m) => m.country).filter(Boolean)).size;
  const faces = list.filter((m) => m.photoUrl).concat(list.filter((m) => !m.photoUrl)).slice(0, 7);
  return (
    <Container className="relative pb-16 pt-14 sm:pt-20">
      <div className="grid grid-cols-1 items-end gap-12 lg:grid-cols-[1.5fr_1fr]">
        <div>
          <p className="animate-rise flex items-center gap-3 text-sm font-medium text-brass-dark"><span className="h-px w-8 bg-brass-dark/50" />The faculty · 2026 season</p>
          <h1 className="animate-rise mt-6 font-display text-[2.5rem] leading-[1.02] tracking-[-0.02em] text-ink sm:text-6xl xl:text-[4.6rem]" style={{ ["--rise-delay" as string]: "60ms" }}>
            {numberWord(list.length)} leaders,<br /><Mark color="mint">coming to Pakistan</Mark>.
          </h1>
          <p className="animate-rise mt-7 max-w-xl text-lg leading-relaxed text-ink-soft" style={{ ["--rise-delay" as string]: "120ms" }}>
            A small, permanent faculty. Each has run teams, companies or institutions, and teaches what they know over a few weeks of live classes.
          </p>
        </div>

        <div className="animate-rise min-w-0 lg:pb-3" style={{ ["--rise-delay" as string]: "180ms" }}>
          <div className="flex -space-x-4">
            {faces.map((m, i) => (
              <Link key={m.id} href={`/mentors/${m.slug}`} title={m.name} className="relative h-14 w-14 overflow-hidden rounded-full ring-4 ring-paper transition-transform hover:z-10 hover:-translate-y-1 sm:h-[4.5rem] sm:w-[4.5rem]" style={{ zIndex: faces.length - i }}>
                <MentorPhoto name={m.name} photoUrl={m.photoUrl} initialsClass="text-lg" className="h-full w-full" />
              </Link>
            ))}
            {list.length > faces.length && <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-ink text-sm font-medium text-white ring-4 ring-paper sm:h-[4.5rem] sm:w-[4.5rem]">+{list.length - faces.length}</span>}
          </div>
          <dl className="mt-8 grid grid-cols-3 divide-x divide-line border-y border-line">
            {[[String(list.length), "faculty"], [String(countries), countries === 1 ? "country" : "countries"], [String(teaching), "teaching now"]].map(([v, l]) => (
              <div key={l} className="py-4 pl-4 first:pl-0">
                <dt className="sr-only">{l}</dt>
                <dd className="font-display text-4xl leading-none text-ink tabular-nums">{v}</dd>
                <dd className="mt-2 text-xs uppercase tracking-[0.12em] text-ink-soft">{l}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </Container>
  );
}

/** Feature spreads for the people with a course open now. */
function Teaching({ list }: { list: FacultyMember[] }) {
  return (
    <Container className="relative pb-20">
      <SectionHead eyebrow="This season" title="Teaching now" note="Enrolment is open. Join right up to the final class." />
      <div className="space-y-5">
        {list.map((m) => (
          <Reveal key={m.id}>
            <article className="grid overflow-hidden rounded-[2rem] bg-ink text-white lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
              <Link href={`/mentors/${m.slug}`} className="group relative block min-h-[320px] overflow-hidden" style={{ backgroundColor: pastelFor(m.name) }}>
                <MentorPhoto name={m.name} photoUrl={m.photoUrl} className="absolute inset-0 h-full w-full transition-transform duration-700 group-hover:scale-[1.03]" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/10 to-transparent lg:bg-gradient-to-r lg:from-transparent lg:via-transparent lg:to-ink/60" />
                <span className="absolute left-5 top-5 inline-flex items-center gap-1.5 rounded-full bg-mint px-3 py-1 text-xs font-medium text-ink"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-forest" />Enrolling now</span>
              </Link>
              <div className="flex flex-col p-7 sm:p-10">
                <p className="flex items-center gap-2 text-sm text-white/60">{m.country && <Flag country={m.country} className="h-3 w-[18px]" />}{m.country}{m.languages.length ? ` · teaches in ${m.languages.join(", ")}` : ""}</p>
                <Link href={`/mentors/${m.slug}`}><h3 className="mt-3 font-display text-4xl leading-[1.05] hover:underline sm:text-5xl">{m.name}</h3></Link>
                <p className="mt-3 text-white/80">{m.title}{m.organization ? <span className="text-white/50"> · {m.organization}</span> : null}</p>
                {m.introduction && <p className="mt-5 line-clamp-3 max-w-2xl text-[0.95rem] leading-relaxed text-white/60">{m.introduction}</p>}
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  {m.courses.slice(0, 2).map((c) => (
                    <Link key={c.id} href={`/courses/${c.slug}`} className={`${courseTone(c.slug)} group/c flex flex-col rounded-2xl p-5 text-ink transition-transform hover:-translate-y-0.5`}>
                      <span className="text-xs font-medium text-ink/60">{classesLabel(c)}</span>
                      <span className="mt-2 line-clamp-2 font-display text-xl leading-tight">{c.title}</span>
                      <span className="mt-2 text-sm text-ink/65">{c.firstClassAt ? `From ${fmtDate(c.firstClassAt)}` : c.schedule}</span>
                      <span className="mt-auto flex items-center justify-between pt-4 text-sm font-medium"><span className="tabular-nums">{c.priceMinor != null ? formatMoney(c.priceMinor, "PKR") : ""}</span><span>View <span aria-hidden className="inline-block transition-transform group-hover/c:translate-x-0.5">→</span></span></span>
                    </Link>
                  ))}
                </div>
                {m.courses.length > 2 && <Link href={`/mentors/${m.slug}`} className="mt-4 text-sm font-medium text-white/70 hover:text-white">+{m.courses.length - 2} more course{m.courses.length === 3 ? "" : "s"} on {m.name.split(" ")[0]}&rsquo;s profile →</Link>}
              </div>
            </article>
          </Reveal>
        ))}
      </div>
    </Container>
  );
}

/** Everyone, as a prospectus index. Rows are compact, so the whole faculty reads at a glance. */
function Index({ list }: { list: FacultyMember[] }) {
  const [filter, setFilter] = useState<Filter>("all");
  const [q, setQ] = useState("");
  const [hover, setHover] = useState<{ m: FacultyMember; x: number; y: number } | null>(null);
  const term = q.trim().toLowerCase();
  const rows = list.filter((m) => {
    if (filter === "teaching" && !m.courses.length) return false;
    if (filter === "soon" && m.courses.length) return false;
    return !term || [m.name, m.title, m.organization, m.country, ...m.expertise, ...m.industries].join(" ").toLowerCase().includes(term);
  });
  const count = (f: Filter) => f === "all" ? list.length : list.filter((m) => (f === "teaching") === m.courses.length > 0).length;

  return (
    <Container className="relative">
      <SectionHead eyebrow="The full faculty" title="Everyone teaching with POINT B" note="Course dates are added as each faculty member confirms their visit." />

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter faculty" className="inline-flex rounded-full bg-white p-1 ring-1 ring-line">
          {FILTERS.map(([k, label]) => (
            <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}
              className={`rounded-full px-4 py-1.5 text-sm transition-colors ${filter === k ? "bg-ink text-white" : "text-ink-soft hover:text-ink"}`}>
              {label} <span className={`ml-0.5 tabular-nums ${filter === k ? "text-white/60" : "text-ink-soft/70"}`}>{count(k)}</span>
            </button>
          ))}
        </div>
        <label className="relative w-full sm:w-72">
          <svg width="16" height="16" viewBox="0 0 20 20" fill="none" aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-ink-soft"><circle cx="9" cy="9" r="5.5" stroke="currentColor" strokeWidth="1.6" /><path d="M13.5 13.5 17 17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          <input className="input bg-white pl-10" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name or expertise" aria-label="Search faculty" />
        </label>
      </div>

      {!rows.length ? <EmptyState title="No one matches" description="Try another search or filter." /> : (
        <ol className="overflow-hidden rounded-[2rem] bg-white ring-1 ring-line" onMouseLeave={() => setHover(null)}>
          {rows.map((m, i) => {
            const live = m.courses.length > 0;
            return (
              <li key={m.id} className="border-t border-line first:border-t-0">
                <Link href={`/mentors/${m.slug}`}
                  onMouseMove={(e) => setHover({ m, x: e.clientX, y: e.clientY })}
                  className="group relative grid grid-cols-[auto_1fr_auto] items-center gap-4 px-5 py-4 transition-colors hover:bg-paper/70 sm:gap-6 sm:px-8 lg:grid-cols-[2.5rem_minmax(0,1.3fr)_minmax(0,1fr)_10rem_auto]">
                  <span className="hidden font-display text-lg text-ink/30 tabular-nums lg:block">{String(i + 1).padStart(2, "0")}</span>
                  <span className="flex min-w-0 items-center gap-4">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-full ring-1 ring-line lg:hidden"><MentorPhoto name={m.name} photoUrl={m.photoUrl} initialsClass="text-base" className="h-full w-full" /></span>
                    <span className="min-w-0">
                      <span className="block truncate font-display text-[1.45rem] leading-tight text-ink sm:text-[1.7rem]">{m.name}</span>
                      <span className="block truncate text-sm text-ink-soft lg:hidden">{m.title}{m.organization ? ` · ${m.organization}` : ""}</span>
                    </span>
                  </span>
                  <span className="hidden min-w-0 lg:block">
                    <span className="block truncate text-sm text-ink">{m.title}</span>
                    <span className="block truncate text-sm text-ink-soft">{m.organization}</span>
                  </span>
                  <span className="hidden items-center gap-2 text-sm text-ink-soft lg:flex">{m.country && <Flag country={m.country} className="h-3 w-[18px]" />}<span className="truncate">{m.country}</span></span>
                  <span className="flex items-center gap-3">
                    <span className={`hidden items-center gap-1.5 whitespace-nowrap rounded-full px-3 py-1 text-xs font-medium sm:inline-flex ${live ? "bg-mint text-ink" : "bg-paper text-ink-soft"}`}>
                      <span className={`h-1.5 w-1.5 rounded-full ${live ? "bg-forest" : "bg-ink/25"}`} />{live ? `${m.courses.length} course${m.courses.length === 1 ? "" : "s"} open` : "Dates soon"}
                    </span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full ring-1 ring-line transition-all group-hover:bg-ink group-hover:text-white group-hover:ring-ink">
                      <svg width="14" height="14" viewBox="0 0 20 20" fill="none" aria-hidden className="transition-transform group-hover:-rotate-45"><path d="M4 10h12M11 5l5 5-5 5" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      )}

      {/* Desktop only: the hovered person's portrait follows the cursor. */}
      {hover && (
        <div aria-hidden className="pointer-events-none fixed z-40 hidden lg:block" style={{ left: hover.x + 28, top: hover.y - 150 }}>
          <div className="w-[210px] -rotate-2 overflow-hidden rounded-[1.5rem] bg-white p-2 shadow-[0_30px_70px_-25px_rgba(17,17,17,0.5)] ring-1 ring-ink/5" style={{ animation: "pop 160ms ease-out" }}>
            <MentorPhoto name={hover.m.name} photoUrl={hover.m.photoUrl} initialsClass="text-5xl" className="aspect-[4/5] w-full rounded-[1.1rem]" />
            <p className="truncate px-2 pb-1 pt-2.5 text-xs text-ink-soft">{hover.m.expertise.slice(0, 2).join(" · ") || hover.m.title}</p>
          </div>
        </div>
      )}
    </Container>
  );
}

function SectionHead({ eyebrow, title, note }: { eyebrow: string; title: string; note: string }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-line pb-6">
      <div>
        <p className="text-xs font-medium uppercase tracking-[0.16em] text-brass-dark">{eyebrow}</p>
        <h2 className="mt-3 font-display text-4xl leading-tight text-ink sm:text-5xl">{title}</h2>
      </div>
      <p className="max-w-sm text-sm leading-relaxed text-ink-soft">{note}</p>
    </div>
  );
}

const WORDS = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen", "Twenty"];
const numberWord = (n: number) => WORDS[n] ?? String(n);
