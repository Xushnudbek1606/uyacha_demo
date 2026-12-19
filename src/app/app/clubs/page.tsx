import { Sparkles, Check, X, PlusCircle, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { formatSom } from "@/lib/format";
import {
  createClubAction,
  reviewClubEnrollmentAction,
} from "@/app/actions";

export default async function ClubsStaffPage() {
  const { user, allowed } = await requireStaffUser("clubs");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const clubs = await prisma.club.findMany({
    where: {
      organizationId: user.organizationId,
      ...(user.role === "CLUB_TEACHER" ? { teacherUserId: user.id } : {}),
    },
    include: {
      enrollments: {
        include: {
          child: { include: { group: true } },
        },
      },
    },
    orderBy: { name: "asc" },
  });

  const pendingRequests = clubs.flatMap((c) =>
    c.enrollments
      .filter((e) => e.status === "PENDING")
      .map((e) => ({ club: c, enrollment: e }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Qo&apos;shimcha to&apos;garaklar
        </h1>
        <p className="text-sm text-brand-text/70">
          Tasdiqlangan to&apos;garak to&apos;lovlari bolaning oylik hisob-kitobiga avtomatik qo&apos;shiladi. Chiqish so&apos;rovlari kelasi oydan kuchga kiradi.
        </p>
      </div>

      {/* Pending Parent Requests */}
      {pendingRequests.length > 0 && (
        <div className="bg-amber-50 rounded-3xl p-5 border border-amber-300 space-y-3">
          <div className="font-heading font-black text-amber-950">
            Ota-onalardan to&apos;garakka yozilish so&apos;rovlari ({pendingRequests.length})
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {pendingRequests.map(({ club, enrollment }) => (
              <div
                key={enrollment.id}
                className="bg-white rounded-2xl p-4 border border-amber-200 flex items-center justify-between gap-3"
              >
                <div className="text-xs">
                  <div className="font-bold text-sm text-brand-text">
                    {enrollment.child.fullName} ({enrollment.child.group.name})
                  </div>
                  <div className="text-brand-primary font-semibold">
                    {club.name} • {formatSom(club.monthlyPrice)}/oy
                  </div>
                </div>
                <div className="flex gap-1.5">
                  <form action={reviewClubEnrollmentAction}>
                    <input type="hidden" name="enrollmentId" value={enrollment.id} />
                    <input type="hidden" name="status" value="ACTIVE" />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" /> Qabul
                    </button>
                  </form>
                  <form action={reviewClubEnrollmentAction}>
                    <input type="hidden" name="enrollmentId" value={enrollment.id} />
                    <input type="hidden" name="status" value="REJECTED" />
                    <button
                      type="submit"
                      className="px-3 py-2 rounded-xl bg-red-50 text-red-700 text-xs font-bold flex items-center gap-1"
                    >
                      <X className="w-3.5 h-3.5" /> Rad
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clubs Cards */}
      <div className="grid lg:grid-cols-3 gap-5">
        {clubs.map((club) => {
          const activeMembers = club.enrollments.filter(
            (e) => e.status === "ACTIVE" || e.status === "LEAVE_NEXT_MONTH"
          );
          const freeSpots = Math.max(0, club.capacity - activeMembers.length);

          return (
            <div
              key={club.id}
              className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm flex flex-col justify-between space-y-4"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <h2 className="font-heading text-xl font-black text-brand-text">
                    {club.name}
                  </h2>
                  <span className="px-2.5 py-1 rounded-full bg-brand-yellow/60 text-brand-text text-xs font-extrabold whitespace-nowrap">
                    {formatSom(club.monthlyPrice)}
                  </span>
                </div>
                <p className="text-xs text-brand-text/70">{club.description}</p>
                <div className="text-xs font-semibold text-brand-primary">
                  Murabbiy: {club.teacherName} • Yosh: {club.ageRange}
                </div>
                <div className="text-xs text-brand-text/65">{club.schedule}</div>
              </div>

              <div className="pt-3 border-t border-brand-bg space-y-2">
                <div className="flex items-center justify-between text-xs font-bold">
                  <span className="flex items-center gap-1.5">
                    <Users className="w-3.5 h-3.5 text-brand-primary" />
                    A&apos;zolar: {activeMembers.length} / {club.capacity}
                  </span>
                  <span className="text-emerald-700">{freeSpots} bo&apos;sh joy</span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {activeMembers.map((m) => (
                    <span
                      key={m.id}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        m.status === "LEAVE_NEXT_MONTH"
                          ? "bg-amber-100 text-amber-900"
                          : "bg-brand-bg text-brand-text"
                      }`}
                    >
                      {m.child.fullName.split(" ")[0]}
                      {m.status === "LEAVE_NEXT_MONTH" && " (Chiqadi)"}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Create New Club (Director only) */}
      {user.role === "DIRECTOR" && (
        <form
          action={createClubAction}
          className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
        >
          <div className="font-heading text-lg font-black flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-brand-primary" />
            <span>Yangi to&apos;garak ochish</span>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 text-sm">
            <input
              name="name"
              required
              placeholder="To'garak nomi *"
              className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
            <input
              name="teacherName"
              placeholder="Murabbiy F.I.Sh"
              className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
            <input
              name="schedule"
              placeholder="Kunlar va vaqt (Du, Ch • 16:00)"
              className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
            <input
              type="number"
              name="monthlyPrice"
              required
              min={10000}
              step={10000}
              placeholder="Oylik narxi (so'm) *"
              className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            />
            <button
              type="submit"
              className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold transition flex items-center justify-center gap-1.5"
            >
              <Sparkles className="w-4 h-4 text-brand-yellow" />
              <span>Yaratish</span>
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
