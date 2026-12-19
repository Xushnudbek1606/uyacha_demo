import { CalendarDays, Send, FileCheck2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import {
  formatSom,
  formatDateUz,
  REASON_LABELS,
} from "@/lib/format";
import { submitParentAbsenceNoticeAction } from "@/app/actions";

export default async function ParentAttendancePage() {
  const { selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const month = "2026-12";

  const [attendances, charge, notices] = await Promise.all([
    prisma.childAttendance.findMany({
      where: {
        childId: selectedChild.id,
        date: { startsWith: month },
      },
      orderBy: { date: "asc" },
    }),
    prisma.monthlyCharge.findUnique({
      where: { childId_month: { childId: selectedChild.id, month } },
    }),
    prisma.absenceNotice.findMany({
      where: { childId: selectedChild.id },
      orderBy: { createdAt: "desc" },
    }),
  ]);

  const attMap = new Map(attendances.map((a) => [a.date, a]));

  const presentCount = attendances.filter((a) => a.status === "PRESENT").length;
  const lateCount = attendances.filter((a) => a.status === "LATE").length;
  const excusedCount = attendances.filter((a) => a.status === "EXCUSED").length;
  const unexcusedCount = attendances.filter((a) => a.status === "UNEXCUSED").length;

  // Build December 2026 calendar days (1..31; Dec 1, 2026 is Tuesday -> offset 1 from Monday)
  const daysInDec = Array.from({ length: 31 }, (_, i) => i + 1);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-xl font-black">
          Davomat kalendari (Dekabr 2026)
        </h1>
        <p className="text-xs text-brand-text/65">{selectedChild.fullName}</p>
      </div>

      {/* Monthly Totals + Excused Savings */}
      <div className="grid grid-cols-4 gap-2 text-center text-xs">
        <div className="p-2.5 rounded-2xl bg-emerald-50 border border-emerald-200">
          <div className="font-heading text-lg font-black text-emerald-800">
            {presentCount}
          </div>
          <div className="text-[11px] text-emerald-900 font-semibold">Keldi</div>
        </div>
        <div className="p-2.5 rounded-2xl bg-amber-50 border border-amber-200">
          <div className="font-heading text-lg font-black text-amber-800">
            {lateCount}
          </div>
          <div className="text-[11px] text-amber-900 font-semibold">Kechikdi</div>
        </div>
        <div className="p-2.5 rounded-2xl bg-teal-50 border border-brand-primary/25">
          <div className="font-heading text-lg font-black text-brand-primary">
            {excusedCount}
          </div>
          <div className="text-[11px] text-brand-primary font-semibold">Sababli</div>
        </div>
        <div className="p-2.5 rounded-2xl bg-red-50 border border-red-200">
          <div className="font-heading text-lg font-black text-red-700">
            {unexcusedCount}
          </div>
          <div className="text-[11px] text-red-800 font-semibold">Sababsiz</div>
        </div>
      </div>

      {charge && charge.excusedReduction > 0 && (
        <div className="p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 font-semibold">
          ✓ Tasdiqlangan {charge.excusedDaysCount} sababli kun hisobiga oylik to&apos;lovdan{" "}
          <strong>−{formatSom(charge.excusedReduction)}</strong> chegirma qilindi.
        </div>
      )}

      {/* Calendar Grid */}
      <div className="bg-white rounded-3xl p-4 border border-brand-primary/15 shadow-sm">
        <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-bold text-brand-text/55 mb-2">
          <span>Du</span>
          <span>Se</span>
          <span>Ch</span>
          <span>Pa</span>
          <span>Ju</span>
          <span>Sh</span>
          <span>Ya</span>
        </div>

        <div className="grid grid-cols-7 gap-1.5">
          {/* Offset for Dec 1, 2026 (Tuesday) */}
          <div />
          {daysInDec.map((day) => {
            const iso = `2026-12-${String(day).padStart(2, "0")}`;
            const rec = attMap.get(iso);
            let cls = "bg-brand-bg/50 text-brand-text/50";
            let sub = "";
            if (rec?.status === "PRESENT") {
              cls = "bg-emerald-100 text-emerald-900 font-bold";
              sub = "✓";
            } else if (rec?.status === "LATE") {
              cls = "bg-amber-200 text-amber-950 font-bold";
              sub = rec.arrivalTime || "Kech";
            } else if (rec?.status === "EXCUSED") {
              cls = "bg-brand-primary text-white font-bold";
              sub = "Sabab";
            } else if (rec?.status === "UNEXCUSED") {
              cls = "bg-red-100 text-red-800 font-bold";
              sub = "Yo'q";
            }

            return (
              <div
                key={day}
                className={`p-1.5 rounded-xl text-center min-h-[46px] flex flex-col items-center justify-center ${cls}`}
              >
                <span className="text-xs">{day}</span>
                {sub && <span className="text-[9px] leading-none mt-0.5">{sub}</span>}
              </div>
            );
          })}
        </div>
      </div>

      {/* Absence Pre-Notice Form */}
      <form
        id="xabar"
        action={submitParentAbsenceNoticeAction}
        className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3"
      >
        <h2 className="font-heading font-black text-base flex items-center gap-2">
          <CalendarDays className="w-5 h-5 text-brand-orange" />
          <span>&laquo;Bolam bugun/ertaga kelmaydi&raquo; xabarnomasi</span>
        </h2>
        <p className="text-xs text-brand-text/65">
          Tarbiyachi yoki direktor tasdiqlagach, ushbu kunlar «Sababli» deb belgilanadi va to&apos;lovdan qayta hisoblanadi.
        </p>

        <input type="hidden" name="childId" value={selectedChild.id} />

        <div className="grid grid-cols-2 gap-2.5 text-xs">
          <div>
            <label className="block font-bold mb-1">Boshlanish sanasi</label>
            <input
              type="date"
              name="startDate"
              defaultValue="2026-12-21"
              required
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Tugash sanasi</label>
            <input
              type="date"
              name="endDate"
              defaultValue="2026-12-21"
              required
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
          </div>
        </div>

        <select
          name="reason"
          className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg text-xs font-bold"
        >
          {Object.entries(REASON_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>

        <input
          name="comment"
          placeholder="Qo'shimcha izoh (masalan: shifokor ko'rigi)"
          className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg text-xs"
        />

        <label className="flex items-center gap-2 text-xs text-brand-text/80 bg-brand-bg p-2.5 rounded-xl">
          <input type="checkbox" name="hasPhoto" />
          <FileCheck2 className="w-4 h-4 text-brand-primary" />
          <span>Tibbiy ma&apos;lumotnoma rasmini biriktirish (demo)</span>
        </label>

        <button
          type="submit"
          className="w-full py-3 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-xs sm:text-sm flex items-center justify-center gap-2 transition"
        >
          <Send className="w-4 h-4 text-brand-yellow" />
          <span>Tarbiyachiga yuborish</span>
        </button>
      </form>

      {/* Submitted Notices Status */}
      {notices.length > 0 && (
        <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-2.5">
          <h3 className="font-heading font-black text-sm">
            Yuborilgan xabarnomalar holati
          </h3>
          {notices.map((n) => (
            <div
              key={n.id}
              className="p-3 rounded-2xl bg-brand-bg flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-bold">
                  {formatDateUz(n.startDate)} – {formatDateUz(n.endDate)}
                </div>
                <div className="text-brand-text/65">
                  {REASON_LABELS[n.reason] || n.reason}
                </div>
              </div>
              <span
                className={`px-2.5 py-1 rounded-full font-extrabold text-[11px] ${
                  n.status === "CONFIRMED"
                    ? "bg-emerald-100 text-emerald-800"
                    : n.status === "REJECTED"
                    ? "bg-red-100 text-red-700"
                    : "bg-amber-100 text-amber-900"
                }`}
              >
                {n.status === "CONFIRMED"
                  ? "Tasdiqlandi ✓"
                  : n.status === "REJECTED"
                  ? "Rad etildi"
                  : "Kutilmoqda..."}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
