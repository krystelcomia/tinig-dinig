import { Suspense } from "react";
import Link from "next/link";
import Image from "next/image";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Headphones,
  Play,
  Sparkles,
  TrendingUp,
  ArrowRight,
} from "lucide-react";
import { requireStudent } from "@/lib/dal";
import {
  getNotificationsForUser,
  getStudentDashboardData,
} from "@/lib/queries/student";
import { formatDuration, formatListeningTimeLabel } from "@/lib/constants";
import { StudentShell } from "@/components/student-shell";
import { PieceCard } from "@/components/piece-card";

const MOTIVATIONAL_QUOTES = [
  "Ang bawat tinig na pinapakinggan nang may pag-unawa ay tulay tungo sa mas malalim na karunungan.",
  "Sa pakikinig at sabayang pagbasa, nabubuhay ang diwa ng ating panitikang Pilipino.",
  "Ang disiplinadong pakikinig ngayon ang humuhubog sa matalas na isipan bukas.",
];

async function StudentDashboardContent() {
  const user = await requireStudent();
  const [dashboard, notifData] = await Promise.all([
    getStudentDashboardData(user.id),
    getNotificationsForUser(user.id),
  ]);

  const todayFormatted = new Date().toLocaleDateString("fil-PH", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
  const quote = MOTIVATIONAL_QUOTES[new Date().getDate() % MOTIVATIONAL_QUOTES.length];

  const statCards = [
    {
      label: "Mga Piyesang Nasuri",
      value: dashboard.stats.totalPiecesExplored,
      icon: BookOpen,
      sub: "Natuklasang akda",
    },
    {
      label: "Gawaing Pakikinig",
      value: dashboard.stats.totalListeningActivities,
      icon: Headphones,
      sub: "Naitalang sesyon",
    },
    {
      label: "Kabuuang Oras ng Pakikinig",
      value: formatListeningTimeLabel(dashboard.stats.totalListeningSeconds),
      icon: Clock,
      sub: "Aktwal na haba ng pakikinig",
    },
    {
      label: "Mga Natapos na Piyesa",
      value: dashboard.stats.totalCompletedPieces,
      icon: CheckCircle2,
      sub: "Umabot sa ≥90% ng akda",
    },
    {
      label: "Paboritong Genre",
      value: dashboard.stats.favoriteGenre ?? "Wala pa",
      icon: TrendingUp,
      sub: "Batay sa iyong aktibidad",
    },
  ];

  return (
    <StudentShell user={user} unreadNotifications={notifData.unreadCount}>
      <div className="space-y-8">
        {/* Welcome Banner */}
        <section className="overflow-hidden rounded-3xl bg-gradient-to-r from-[#0b1f3a] via-[#173566] to-[#1d4ed8] p-6 text-white shadow-lg sm:p-8">
          <div className="grid gap-6 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-7">
              <p className="text-xs font-bold uppercase tracking-wider text-sky-300">
                {todayFormatted}
              </p>
              <h1 className="mt-2 font-serif text-3xl font-extrabold sm:text-4xl">
                Maligayang pagbabalik, {user.name.split(" ")[0]}!
              </h1>
              <p className="mt-3 max-w-xl text-sm leading-relaxed text-blue-100">
                &ldquo;{quote}&rdquo;
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Link
                  href="/explore"
                  className="inline-flex items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-[#0b1f3a] transition hover:bg-blue-50"
                >
                  <Compass className="h-4 w-4 text-[#1d4ed8]" />
                  <span>Tuklasin ang mga Piyesa</span>
                </Link>
                <Link
                  href="/history"
                  className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:bg-white/20"
                >
                  <span>Kasaysayan ng Pakikinig</span>
                </Link>
              </div>
            </div>

            {dashboard.featuredActivity && (
              <div className="lg:col-span-5">
                <div className="rounded-2xl border border-white/15 bg-white/10 p-5 backdrop-blur-sm">
                  <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-sky-200">
                    <Sparkles className="h-3.5 w-3.5" />
                    Itinatampok na Gawain
                  </span>
                  <h2 className="mt-2 font-serif text-xl font-bold text-white line-clamp-1">
                    {dashboard.featuredActivity.title}
                  </h2>
                  <p className="mt-0.5 text-xs text-blue-200">
                    {dashboard.featuredActivity.genreName}
                  </p>
                  {dashboard.featuredActivity.progressPercent > 0 && (
                    <div className="mt-3">
                      <div className="flex justify-between text-[11px] text-blue-100">
                        <span>Progreso</span>
                        <span>{dashboard.featuredActivity.progressPercent}%</span>
                      </div>
                      <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/20">
                        <div
                          className="h-full rounded-full bg-sky-300"
                          style={{ width: `${dashboard.featuredActivity.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                  <Link
                    href={`/pieces/${dashboard.featuredActivity.slug}${
                      dashboard.featuredActivity.lastPositionSeconds > 0
                        ? `?t=${Math.floor(dashboard.featuredActivity.lastPositionSeconds)}`
                        : ""
                    }`}
                    className="mt-4 inline-flex items-center gap-2 rounded-xl bg-sky-400 px-4 py-2 text-xs font-extrabold text-[#0b1f3a] transition hover:bg-sky-300"
                  >
                    <Play className="h-3.5 w-3.5 fill-current" />
                    <span>
                      {dashboard.featuredActivity.lastPositionSeconds > 3 &&
                      !dashboard.featuredActivity.completed
                        ? "Ipagpatuloy"
                        : "Pakinggan Ngayon"}
                    </span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Student Stats Cards */}
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {statCards.map((c) => {
            const Icon = c.icon;
            return (
              <div
                key={c.label}
                className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-slate-500">{c.label}</span>
                  <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-blue-50 text-[#1d4ed8]">
                    <Icon className="h-4 w-4" />
                  </span>
                </div>
                <p className="mt-3 text-2xl font-extrabold text-[#0b1f3a] line-clamp-1">
                  {c.value}
                </p>
                <p className="mt-1 text-[11px] text-slate-500">{c.sub}</p>
              </div>
            );
          })}
        </section>

        {/* Continue Listening */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#0b1f3a]">
                Ipagpatuloy ang Pakikinig
              </h2>
              <p className="text-sm text-slate-600">
                Mga piyesang kamakailan mong pinakinggan o binasa.
              </p>
            </div>
            <Link
              href="/history"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#1d4ed8] hover:underline"
            >
              Buong Kasaysayan <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {dashboard.continueListening.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-blue-200 bg-white p-8 text-center">
              <Headphones className="mx-auto h-9 w-9 text-blue-300" />
              <p className="mt-3 font-semibold text-sm text-[#0b1f3a]">
                Wala ka pang nasisimulang piyesa.
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Pumunta sa Mga Piyesa upang makinig at magbasa ng iyong unang akdang Pilipino.
              </p>
              <Link
                href="/explore"
                className="mt-4 inline-flex rounded-xl bg-[#1d4ed8] px-4 py-2 text-xs font-bold text-white"
              >
                Tuklasin ang Mga Piyesa
              </Link>
            </div>
          ) : (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
              {dashboard.continueListening.map((item) => (
                <div
                  key={item.historyId}
                  className="flex flex-col justify-between rounded-2xl border border-blue-100 bg-white p-4 shadow-xs"
                >
                  <div className="flex gap-3.5">
                    <div className="relative h-20 w-24 shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-[#0b1f3a] to-[#1d4ed8]">
                      {item.coverImageUrl ? (
                        <Image
                          src={item.coverImageUrl}
                          alt={item.title}
                          fill
                          sizes="96px"
                          className="object-cover"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-white">
                          <Headphones className="h-6 w-6 text-sky-200" />
                        </div>
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[#1d4ed8]">
                        {item.genreName}
                      </span>
                      <h3 className="mt-1 font-serif text-sm font-bold text-[#0b1f3a] line-clamp-2">
                        {item.title}
                      </h3>
                      {item.contentType !== "text" && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          Huling posisyon: {formatDuration(item.lastPositionSeconds)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600">
                      <span>{item.completed ? "Tapos na" : "Progreso"}</span>
                      <span>{item.progressPercent}%</span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-blue-50">
                      <div
                        className={`h-full rounded-full ${
                          item.completed ? "bg-emerald-500" : "bg-[#1d4ed8]"
                        }`}
                        style={{ width: `${item.progressPercent}%` }}
                      />
                    </div>
                    <Link
                      href={`/pieces/${item.slug}${
                        item.lastPositionSeconds > 0
                          ? `?t=${Math.floor(item.lastPositionSeconds)}`
                          : ""
                      }`}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#eff6ff] py-2 text-xs font-bold text-[#1d4ed8] transition hover:bg-[#1d4ed8] hover:text-white"
                    >
                      <Play className="h-3.5 w-3.5 fill-current" />
                      <span>
                        {item.completed ? "Pakinggan Muli" : "Ipagpatuloy ang Pakikinig"}
                      </span>
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Recommended Pieces */}
        {dashboard.recommendedPieces.length > 0 && (
          <section className="space-y-4">
            <div>
              <h2 className="font-serif text-2xl font-bold text-[#0b1f3a]">
                Inirerekomendang Piyesa Para sa Iyo
              </h2>
              <p className="text-sm text-slate-600">
                Pinili batay sa iyong mga paboritong genre at aktibidad sa pakikinig.
              </p>
            </div>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {dashboard.recommendedPieces.map((p) => (
                <PieceCard key={p.id} piece={p} />
              ))}
            </div>
          </section>
        )}

        {/* Recently Added & Popular */}
        <div className="grid gap-8 lg:grid-cols-2">
          <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
            <h3 className="font-serif text-xl font-bold text-[#0b1f3a]">
              Mga Bagong Piyesa
            </h3>
            <ul className="mt-4 divide-y divide-blue-50">
              {dashboard.recentlyAdded.map((p) => (
                <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <Link
                    href={`/pieces/${p.slug}`}
                    className="flex items-center justify-between gap-3 hover:text-[#1d4ed8]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0b1f3a]">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.genreName} · {p.authorOrSource}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          <section className="rounded-3xl border border-blue-100 bg-white p-6 shadow-xs">
            <h3 className="font-serif text-xl font-bold text-[#0b1f3a]">
              Pinakapinapakinggan ng mga Mag-aaral
            </h3>
            <ul className="mt-4 divide-y divide-blue-50">
              {dashboard.popularPieces.map((p) => (
                <li key={p.id} className="py-3 first:pt-0 last:pb-0">
                  <Link
                    href={`/pieces/${p.slug}`}
                    className="flex items-center justify-between gap-3 hover:text-[#1d4ed8]"
                  >
                    <div>
                      <p className="text-sm font-bold text-[#0b1f3a]">{p.title}</p>
                      <p className="text-xs text-slate-500">
                        {p.listenCount} pakikinig · {p.genreName}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 text-slate-400" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </StudentShell>
  );
}

export default function StudentDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-[#f8fbff] p-6">
          <div className="w-full space-y-6">
            <div className="h-48 animate-pulse rounded-3xl bg-white" />
            <div className="grid gap-4 sm:grid-cols-5">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
              ))}
            </div>
          </div>
        </div>
      }
    >
      <StudentDashboardContent />
    </Suspense>
  );
}
