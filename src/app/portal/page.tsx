import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  AlertTriangle,
  Wallet,
  Utensils,
  MessageCircle,
  Video,
  BellPlus,
  ChevronRight,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import {
  formatSom,
  ATTENDANCE_LABELS,
  ALLERGEN_LABELS,
} from "@/lib/format";

export default async function ParentHomeDashboard() {
  const { user, selectedChild } = await requireParentUser();

  if (!selectedChild) {
    return (
      <div className="bg-white rounded-3xl p-8 text-center text-sm text-brand-text/70">
        Hisobingizga biriktirilgan tarbiyalanuvchi topilmadi.
      </div>
    );
  }

  const today = "2026-12-19";
  const month = "2026-12";
  const childAllergies: string[] = JSON.parse(selectedChild.allergiesJson || "[]");

  const [todayAtt, charge, payments, publishedMenu, dishes, unreadCount, announcements, videos] =
    await Promise.all([
      prisma.childAttendance.findUnique({
        where: { childId_date: { childId: selectedChild.id, date: today } },
      }),
      prisma.monthlyCharge.findUnique({
        where: { childId_month: { childId: selectedChild.id, month } },
      }),
      prisma.payment.findMany({
        where: { childId: selectedChild.id, month },
      }),
      prisma.weeklyMenu.findFirst({
        where: { organizationId: user.organizationId, isPublished: true },
        orderBy: { weekStart: "asc" },
      }),
      prisma.dish.findMany({
        where: { organizationId: user.organizationId },
      }),
      prisma.chatMessage.count({
        where: { childId: selectedChild.id, isReadByParent: false },
      }),
      prisma.announcement.findMany({
        where: {
          organizationId: user.organizationId,
          OR: [{ groupId: null }, { groupId: selectedChild.groupId }],
        },
        orderBy: { createdAt: "desc" },
        take: 2,
      }),
      prisma.videoClip.findMany({
        where: {
          organizationId: user.organizationId,
          OR: [{ groupId: null }, { groupId: selectedChild.groupId }],
        },
        orderBy: { createdAt: "desc" },
        take: 2,
      }),
    ]);

  const totalCharged = charge?.totalAmount || 0;
  const totalPaid = payments.reduce((s, p) => s + p.amount, 0);
  const debt = Math.max(0, totalCharged - totalPaid);

  const dishMap = new Map(dishes.map((d) => [d.id, d]));
  const menuCells = publishedMenu ? JSON.parse(publishedMenu.cellsJson || "{}") : {};
  const todayMenuObj = menuCells["Shanba"] || menuCells["Juma"] || {};

  return (
    <div className="space-y-4">
      {/* 1. TODAY STATUS CARD */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <span className="text-[11px] font-bold uppercase text-brand-text/55">
              Bugun • 19.12.2026
            </span>
            <h1 className="font-heading text-xl font-black text-brand-text">
              {selectedChild.fullName}
            </h1>
          </div>

          <span
            className={`px-3 py-1.5 rounded-2xl text-xs font-extrabold inline-flex items-center gap-1.5 ${
              todayAtt?.status === "LATE"
                ? "bg-amber-100 text-amber-950"
                : todayAtt?.status === "EXCUSED" || todayAtt?.status === "UNEXCUSED"
                ? "bg-red-100 text-red-800"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {todayAtt?.status === "LATE" ? (
              <>
                <Clock className="w-4 h-4" />
                Kechikdi ({todayAtt.arrivalTime})
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                {ATTENDANCE_LABELS[todayAtt?.status || "PRESENT"]}
              </>
            )}
          </span>
        </div>

        <Link
          href="/portal/attendance#xabar"
          className="w-full py-3 px-4 rounded-2xl bg-brand-bg hover:bg-brand-yellow/35 text-brand-primary font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 border border-brand-primary/15 transition"
        >
          <BellPlus className="w-4 h-4 text-brand-orange" />
          <span>Kelmaydi deb oldindan xabar berish</span>
        </Link>
      </div>

      {/* 2. BALANCE CARD */}
      <div
        className={`rounded-3xl p-5 shadow-sm border space-y-3 ${
          debt > 0
            ? "bg-red-50/90 border-red-300"
            : "bg-white border-brand-primary/15"
        }`}
      >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wallet className={`w-5 h-5 ${debt > 0 ? "text-red-600" : "text-brand-primary"}`} />
            <span className="font-heading font-black text-base">
              Dekabr oyi balansi
            </span>
          </div>
          <Link
            href="/portal/payments"
            className="text-xs font-bold text-brand-primary inline-flex items-center"
          >
            Tafsilotlar <ChevronRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-3 gap-2 text-xs">
          <div className="p-2.5 rounded-2xl bg-white/90">
            <div className="text-brand-text/60">Hisoblandi</div>
            <div className="font-bold text-brand-text mt-0.5">
              {formatSom(totalCharged)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white/90">
            <div className="text-brand-text/60">To&apos;landi</div>
            <div className="font-bold text-emerald-700 mt-0.5">
              {formatSom(totalPaid)}
            </div>
          </div>
          <div className="p-2.5 rounded-2xl bg-white/90">
            <div className="text-brand-text/60">Qarzdorlik</div>
            <div
              className={`font-extrabold mt-0.5 ${
                debt > 0 ? "text-red-600" : "text-emerald-700"
              }`}
            >
              {debt > 0 ? formatSom(debt) : "0 so'm ✓"}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            disabled
            className="flex-1 py-2.5 px-4 rounded-2xl bg-brand-primary/90 text-white font-bold text-xs flex items-center justify-center gap-2 opacity-90 cursor-not-allowed"
          >
            <span>Click / Payme orqali to&apos;lash</span>
            <span className="px-2 py-0.5 rounded-full bg-brand-yellow text-[#17302D] text-[10px] font-black">
              Tez orada
            </span>
          </button>
        </div>
      </div>

      {/* 3. TODAY'S MENU CARD WITH ALLERGEN CHECK */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-black text-base flex items-center gap-2">
            <Utensils className="w-4 h-4 text-brand-orange" />
            <span>Bugungi taomnoma</span>
          </h2>
          <Link href="/portal/menu" className="text-xs font-bold text-brand-primary">
            Haftalik →
          </Link>
        </div>

        <div className="space-y-2 text-xs">
          {Object.entries(todayMenuObj).map(([mealType, ids]) => {
            const dishId = Array.isArray(ids) ? ids[0] : null;
            const dish = dishId ? dishMap.get(dishId) : null;
            if (!dish) return null;
            const dishAllergens: string[] = JSON.parse(dish.allergensJson || "[]");
            const conflict = dishAllergens.filter((a) =>
              childAllergies.includes(a)
            );

            return (
              <div
                key={mealType}
                className={`p-3 rounded-2xl border ${
                  conflict.length > 0
                    ? "bg-red-50 border-red-300"
                    : "bg-brand-bg/70 border-brand-primary/10"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-brand-primary">{mealType}</span>
                  {conflict.length > 0 && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-extrabold">
                      <AlertTriangle className="w-3 h-3" />
                      Allergiya: {conflict.map((c) => ALLERGEN_LABELS[c]?.split(" ")[0]).join(", ")}
                    </span>
                  )}
                </div>
                <div className="font-semibold text-brand-text mt-0.5">
                  {dish.name}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* 4. MESSAGES & ANNOUNCEMENTS */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-black text-base flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-brand-primary" />
            <span>Xabarlar va E&apos;lonlar</span>
            {unreadCount > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-brand-orange text-white text-[11px] font-black">
                {unreadCount} yangi
              </span>
            )}
          </h2>
          <Link href="/portal/chat" className="text-xs font-bold text-brand-primary">
            Chatni ochish →
          </Link>
        </div>

        {announcements.map((a) => (
          <div key={a.id} className="p-3.5 rounded-2xl bg-brand-bg text-xs space-y-1">
            <div className="font-bold text-brand-text">{a.title}</div>
            <p className="text-brand-text/75 line-clamp-2">{a.body}</p>
          </div>
        ))}
      </div>

      {/* 5. NEWEST VIDEOS */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-heading font-black text-base flex items-center gap-2">
            <Video className="w-4 h-4 text-brand-primary" />
            <span>So&apos;nggi video lavhalar</span>
          </h2>
          <Link href="/portal/videos" className="text-xs font-bold text-brand-primary">
            Ko&apos;rish →
          </Link>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          {videos.map((v) => (
            <Link
              key={v.id}
              href="/portal/videos"
              className="p-3.5 rounded-2xl bg-brand-primary text-white space-y-1 hover:bg-brand-primaryDark transition"
            >
              <div className="text-[10px] font-bold text-brand-yellow">
                {v.groupName} • 00:{v.durationSec}
              </div>
              <div className="font-bold text-xs line-clamp-2">{v.title}</div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
