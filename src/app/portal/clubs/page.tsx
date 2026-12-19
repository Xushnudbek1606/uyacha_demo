import { Sparkles, Users } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import { formatSom } from "@/lib/format";
import { parentClubRequestAction } from "@/app/actions";

export default async function ParentClubsPage() {
  const { user, selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const clubs = await prisma.club.findMany({
    where: { organizationId: user.organizationId, isActive: true },
    include: {
      enrollments: true,
    },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-xl font-black">
          To&apos;garaklar katalogi
        </h1>
        <p className="text-xs text-brand-text/65">
          {selectedChild.fullName} uchun qo&apos;shimcha rivojlantiruvchi mashg&apos;ulotlar
        </p>
      </div>

      <div className="space-y-3">
        {clubs.map((club) => {
          const myEnrollment = club.enrollments.find(
            (e) => e.childId === selectedChild.id
          );
          const activeCount = club.enrollments.filter(
            (e) => e.status === "ACTIVE" || e.status === "LEAVE_NEXT_MONTH"
          ).length;
          const freePlaces = Math.max(0, club.capacity - activeCount);

          return (
            <div
              key={club.id}
              className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h2 className="font-heading font-black text-base text-brand-text flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-brand-orange shrink-0" />
                    <span>{club.name}</span>
                  </h2>
                  <div className="text-xs font-semibold text-brand-primary mt-0.5">
                    Murabbiy: {club.teacherName} • {club.ageRange}
                  </div>
                </div>
                <span className="px-3 py-1 rounded-full bg-brand-yellow/60 text-brand-text text-xs font-black whitespace-nowrap">
                  {formatSom(club.monthlyPrice)}/oy
                </span>
              </div>

              <p className="text-xs text-brand-text/75 leading-relaxed">
                {club.description}
              </p>

              <div className="flex items-center justify-between text-xs text-brand-text/70 bg-brand-bg px-3 py-2 rounded-xl">
                <span>{club.schedule}</span>
                <span className="font-bold text-emerald-700 inline-flex items-center gap-1">
                  <Users className="w-3.5 h-3.5" /> {freePlaces} joy bor
                </span>
              </div>

              {/* Action Button based on Enrollment Status */}
              {myEnrollment?.status === "ACTIVE" ? (
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-xs font-extrabold text-emerald-700">
                    ✓ Farzandingiz qatnashmoqda
                  </span>
                  <form action={parentClubRequestAction}>
                    <input type="hidden" name="clubId" value={club.id} />
                    <input type="hidden" name="childId" value={selectedChild.id} />
                    <input type="hidden" name="actionType" value="LEAVE" />
                    <button
                      type="submit"
                      className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold transition"
                    >
                      Chiqish (kelasi oydan)
                    </button>
                  </form>
                </div>
              ) : myEnrollment?.status === "PENDING" ? (
                <div className="py-2 px-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-bold text-center">
                  So&apos;rov yuborilgan — ma&apos;muriyat tasdig&apos;i kutilmoqda...
                </div>
              ) : myEnrollment?.status === "LEAVE_NEXT_MONTH" ? (
                <div className="py-2 px-3 rounded-xl bg-amber-50 text-amber-900 text-xs font-bold text-center">
                  Kelasi oydan to&apos;garakdan chiqish belgilangan
                </div>
              ) : (
                <form action={parentClubRequestAction}>
                  <input type="hidden" name="clubId" value={club.id} />
                  <input type="hidden" name="childId" value={selectedChild.id} />
                  <input type="hidden" name="actionType" value="ENROLL" />
                  <button
                    type="submit"
                    className="w-full py-2.5 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-xs transition"
                  >
                    Yozilishga so&apos;rov yuborish
                  </button>
                </form>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
