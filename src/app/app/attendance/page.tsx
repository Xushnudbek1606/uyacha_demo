import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileHeart,
  XCircle,
  BellRing,
  Check,
  X,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import {
  formatDateUz,
  REASON_LABELS,
} from "@/lib/format";
import {
  markChildAttendanceAction,
  markStaffAttendanceAction,
  reviewAbsenceNoticeAction,
} from "@/app/actions";

export default async function AttendancePage({
  searchParams,
}: {
  searchParams: Promise<{ groupId?: string; date?: string; view?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("attendance");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;
  const selectedDate = sp.date || "2026-12-19";
  const view = sp.view || "children";

  // Teacher only sees their own group(s)!
  const groups = await prisma.group.findMany({
    where: {
      organizationId: user.organizationId,
      ...(user.role === "TEACHER" ? { teacherUserId: user.id } : {}),
    },
    orderBy: { name: "asc" },
  });

  const activeGroup =
    groups.find((g) => g.id === sp.groupId) || groups[0] || null;

  const children = activeGroup
    ? await prisma.child.findMany({
        where: {
          organizationId: user.organizationId,
          groupId: activeGroup.id,
          status: "ACTIVE",
        },
        include: {
          attendances: {
            where: { date: { startsWith: selectedDate.slice(0, 7) } },
          },
        },
        orderBy: { fullName: "asc" },
      })
    : [];

  const pendingNotices = await prisma.absenceNotice.findMany({
    where: {
      organizationId: user.organizationId,
      status: "PENDING",
      ...(user.role === "TEACHER" && activeGroup
        ? { child: { groupId: activeGroup.id } }
        : {}),
    },
    include: { child: { include: { group: true } } },
    orderBy: { createdAt: "desc" },
  });

  const employees =
    user.role === "DIRECTOR" && view === "staff"
      ? await prisma.employee.findMany({
          where: { organizationId: user.organizationId, isActive: true },
          include: {
            attendances: { where: { date: selectedDate } },
          },
          orderBy: { fullName: "asc" },
        })
      : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Bir bosishda kunlik davomat
          </h1>
          <p className="text-sm text-brand-text/70">
            Sana: <strong>{formatDateUz(selectedDate)}</strong> • Mobil ekranda tezkor belgilash uchun moslashtirilgan
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["2026-12-18", "2026-12-19"].map((d) => (
            <Link
              key={d}
              href={`/app/attendance?date=${d}&view=${view}&groupId=${activeGroup?.id || ""}`}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition ${
                selectedDate === d
                  ? "bg-brand-primary text-white border-brand-primary"
                  : "bg-white text-brand-text border-brand-primary/15"
              }`}
            >
              {d === "2026-12-19" ? "Bugun (19.12)" : "Kecha (18.12)"}
            </Link>
          ))}

          {user.role === "DIRECTOR" && (
            <div className="flex rounded-xl overflow-hidden border border-brand-primary/20 bg-white">
              <Link
                href={`/app/attendance?view=children&date=${selectedDate}`}
                className={`px-3.5 py-2 text-xs font-bold ${
                  view === "children" ? "bg-brand-orange text-white" : "text-brand-text/75"
                }`}
              >
                Bolalar
              </Link>
              <Link
                href={`/app/attendance?view=staff&date=${selectedDate}`}
                className={`px-3.5 py-2 text-xs font-bold ${
                  view === "staff" ? "bg-brand-orange text-white" : "text-brand-text/75"
                }`}
              >
                Xodimlar
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Pending Absence Pre-Notices from Parent Portal */}
      {pendingNotices.length > 0 && (
        <div className="bg-amber-50 rounded-3xl p-5 border border-amber-300 space-y-3">
          <div className="flex items-center gap-2 font-heading font-black text-amber-950">
            <BellRing className="w-5 h-5 text-brand-orange" />
            <span>
              Ota-onalar portalidan kelgan kelmaslik xabarnomalari ({pendingNotices.length})
            </span>
          </div>
          <div className="grid md:grid-cols-2 gap-3">
            {pendingNotices.map((notice) => (
              <div
                key={notice.id}
                className="bg-white rounded-2xl p-4 border border-amber-200 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-heading font-extrabold text-sm text-brand-text">
                      {notice.child.fullName}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-brand-primary/10 text-brand-primary font-bold">
                      {notice.child.group.name}
                    </span>
                  </div>
                  <div className="font-semibold text-brand-orange">
                    {formatDateUz(notice.startDate)} – {formatDateUz(notice.endDate)} •{" "}
                    {REASON_LABELS[notice.reason] || notice.reason}
                  </div>
                  {notice.comment && (
                    <p className="text-brand-text/75 italic">&ldquo;{notice.comment}&rdquo;</p>
                  )}
                  <div className="text-[11px] text-brand-text/60">
                    Yubordi: {notice.parentName}{" "}
                    {notice.hasPhoto && "• 📎 Shifokor ma'lumotnomasi ilova qilingan"}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <form action={reviewAbsenceNoticeAction} className="flex-1">
                    <input type="hidden" name="noticeId" value={notice.id} />
                    <input type="hidden" name="decision" value="CONFIRMED" />
                    <button
                      type="submit"
                      className="w-full py-2 px-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center justify-center gap-1 transition"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>Tasdiqlash (Sababli)</span>
                    </button>
                  </form>
                  <form action={reviewAbsenceNoticeAction}>
                    <input type="hidden" name="noticeId" value={notice.id} />
                    <input type="hidden" name="decision" value="REJECTED" />
                    <button
                      type="submit"
                      className="py-2 px-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-700 text-xs font-bold flex items-center gap-1 transition"
                    >
                      <X className="w-3.5 h-3.5" />
                      <span>Rad etish</span>
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* CHILDREN ATTENDANCE */}
      {view === "children" && (
        <>
          {/* Group Tabs */}
          <div className="flex flex-wrap gap-2">
            {groups.map((g) => (
              <Link
                key={g.id}
                href={`/app/attendance?groupId=${g.id}&date=${selectedDate}`}
                className={`px-4 py-2.5 rounded-2xl text-sm font-extrabold transition ${
                  activeGroup?.id === g.id
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-white text-brand-text/80 border border-brand-primary/15"
                }`}
              >
                {g.name} ({g.ageRange.split(" ")[0]})
              </Link>
            ))}
          </div>

          <div className="space-y-3">
            {children.map((child) => {
              const todayRec = child.attendances.find((a) => a.date === selectedDate);
              const currentStatus = todayRec?.status || "PRESENT";
              const monthLate = child.attendances.filter((a) => a.status === "LATE").length;
              const monthExcused = child.attendances.filter((a) => a.status === "EXCUSED").length;
              const monthUnexcused = child.attendances.filter((a) => a.status === "UNEXCUSED").length;

              return (
                <div
                  key={child.id}
                  className="bg-white rounded-2xl p-4 sm:p-5 border border-brand-primary/15 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div>
                    <div className="font-heading text-base sm:text-lg font-black text-brand-text">
                      {child.fullName}
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-brand-text/65 mt-0.5">
                      <span>Oy bo&apos;yicha:</span>
                      <span className="text-amber-700 font-semibold">
                        Kechikdi: {monthLate}
                      </span>
                      <span>•</span>
                      <span className="text-brand-primary font-semibold">
                        Sababli: {monthExcused} kun
                      </span>
                      <span>•</span>
                      <span className="text-red-600 font-semibold">
                        Sababsiz: {monthUnexcused} kun
                      </span>
                    </div>
                  </div>

                  {/* Large Mobile One-Tap Buttons */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {[
                      {
                        code: "PRESENT",
                        label: "Keldi",
                        icon: CheckCircle2,
                        activeCls: "bg-emerald-600 text-white border-emerald-600 shadow-sm",
                        idleCls: "bg-emerald-50/60 text-emerald-900 border-emerald-200 hover:bg-emerald-100",
                      },
                      {
                        code: "LATE",
                        label: todayRec?.status === "LATE" && todayRec.arrivalTime ? `Kech (${todayRec.arrivalTime})` : "Kechikdi",
                        icon: Clock,
                        activeCls: "bg-amber-500 text-[#17302D] border-amber-500 shadow-sm",
                        idleCls: "bg-amber-50/60 text-amber-950 border-amber-200 hover:bg-amber-100",
                      },
                      {
                        code: "EXCUSED",
                        label: "Sababli",
                        icon: FileHeart,
                        activeCls: "bg-brand-primary text-white border-brand-primary shadow-sm",
                        idleCls: "bg-brand-bg text-brand-primary border-brand-primary/20 hover:bg-brand-primary/10",
                      },
                      {
                        code: "UNEXCUSED",
                        label: "Sababsiz",
                        icon: XCircle,
                        activeCls: "bg-red-600 text-white border-red-600 shadow-sm",
                        idleCls: "bg-red-50/60 text-red-800 border-red-200 hover:bg-red-100",
                      },
                    ].map((btn) => {
                      const Icon = btn.icon;
                      const isSelected = currentStatus === btn.code;
                      return (
                        <form key={btn.code} action={markChildAttendanceAction}>
                          <input type="hidden" name="childId" value={child.id} />
                          <input type="hidden" name="date" value={selectedDate} />
                          <input type="hidden" name="status" value={btn.code} />
                          <button
                            type="submit"
                            className={`w-full py-3 px-3.5 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                              isSelected ? btn.activeCls : btn.idleCls
                            }`}
                          >
                            <Icon className="w-4 h-4 shrink-0" />
                            <span>{btn.label}</span>
                          </button>
                        </form>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}

      {/* STAFF ATTENDANCE */}
      {view === "staff" && user.role === "DIRECTOR" && (
        <div className="space-y-3">
          {employees.map((emp) => {
            const rec = emp.attendances[0];
            const st = rec?.status || "PRESENT";
            return (
              <div
                key={emp.id}
                className="bg-white rounded-2xl p-4 sm:p-5 border border-brand-primary/15 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div>
                  <div className="font-heading text-lg font-black">{emp.fullName}</div>
                  <div className="text-xs text-brand-text/65">
                    {emp.position} • Ish vaqti: {emp.workingHours}
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { code: "PRESENT", label: "Ishda", active: "bg-emerald-600 text-white" },
                    { code: "LATE", label: "Kechikdi", active: "bg-amber-500 text-[#17302D]" },
                    { code: "ABSENT", label: "Kelmadi", active: "bg-red-600 text-white" },
                  ].map((b) => (
                    <form key={b.code} action={markStaffAttendanceAction}>
                      <input type="hidden" name="employeeId" value={emp.id} />
                      <input type="hidden" name="date" value={selectedDate} />
                      <input type="hidden" name="status" value={b.code} />
                      <button
                        type="submit"
                        className={`w-full py-2.5 px-4 rounded-xl text-xs font-extrabold border transition ${
                          st === b.code
                            ? b.active
                            : "bg-brand-bg text-brand-text/80 border-brand-primary/15"
                        }`}
                      >
                        {b.label}
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
