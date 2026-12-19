import {
  Video,
  AlertTriangle,
  Eye,
  UploadCloud,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { ProtectedVideoPlayer } from "@/components/ProtectedVideoPlayer";
import { formatDateTimeUz } from "@/lib/format";
import { uploadDemoVideoAction } from "@/app/actions";

export default async function StaffVideosPage() {
  const { user, allowed } = await requireStaffUser("videos");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const org = user.organization;
  const groups = await prisma.group.findMany({
    where: {
      organizationId: user.organizationId,
      ...(user.role === "TEACHER" ? { teacherUserId: user.id } : {}),
    },
    include: { children: true },
  });

  const allowedGroupIds = groups.map((g) => g.id);

  const [videos, viewLogs] = await Promise.all([
    prisma.videoClip.findMany({
      where: {
        organizationId: user.organizationId,
        ...(user.role === "TEACHER" ? { groupId: { in: allowedGroupIds } } : {}),
      },
      orderBy: { createdAt: "desc" },
    }),
    user.role === "DIRECTOR"
      ? prisma.videoViewLog.findMany({
          where: { organizationId: user.organizationId },
          include: { video: true },
          orderBy: { watchedAt: "desc" },
          take: 25,
        })
      : Promise.resolve([]),
  ]);

  const nonConsentChildren = groups.flatMap((g) =>
    g.children
      .filter((c) => !c.videoConsent)
      .map((c) => ({ groupName: g.name, childName: c.fullName }))
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Guruh videolari, Rozilik va Ko&apos;rishlar jurnali
        </h1>
        <p className="text-sm text-brand-text/70">
          Videolar {org.videoRetentionDays} kundan so&apos;ng avtomatik o&apos;chiriladi. Har bir ota-ona ko&apos;rganda ekran ustida uning suv belgisi (watermark) harakatlanadi.
        </p>
      </div>

      {/* Non-Consent Warning Banner */}
      {nonConsentChildren.length > 0 && (
        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs sm:text-sm">
          <AlertTriangle className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
          <div>
            <div className="font-bold text-amber-950">
              Diqqat! Quyidagi bolalarning ota-onalari ommaviy videoga tushishga rozilik bermagan:
            </div>
            <div className="text-amber-900 mt-1">
              {nonConsentChildren
                .map((nc) => `${nc.childName} (${nc.groupName})`)
                .join(" • ")}
              . Umumiy guruh videosini yuklashda ularning kadrga tushmasligiga e&apos;tibor bering!
            </div>
          </div>
        </div>
      )}

      {/* Upload Video Form */}
      <form
        action={uploadDemoVideoAction}
        className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
      >
        <div className="font-heading text-lg font-black flex items-center gap-2">
          <UploadCloud className="w-5 h-5 text-brand-primary" />
          <span>Telefondan yangi mashg&apos;ulot videosini yuklash (HLS 720p)</span>
        </div>

        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <select
            name="groupId"
            required
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
          >
            {groups.map((g) => {
              const noConsentCount = g.children.filter((c) => !c.videoConsent).length;
              return (
                <option key={g.id} value={g.id}>
                  {g.name} guruhi{" "}
                  {noConsentCount > 0 ? `(⚠ ${noConsentCount} rozilik yo'q)` : "(✓ Barcha rozi)"}
                </option>
              );
            })}
          </select>

          <input
            name="title"
            required
            placeholder="Video sarlavhasi (masalan: Musiqa va raqs darsi)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />

          <input
            name="description"
            placeholder="Qisqa izoh"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-brand-text/65 flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-brand-primary" />
            Yuklangach avtomatik HLS segmentlarga o&apos;giriladi va shaxsiy yopiq chelakda saqlanadi.
          </span>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-sm transition"
          >
            Videoni yuklash va guruhga ulashish
          </button>
        </div>
      </form>

      {/* Video Player Previews */}
      <div className="grid md:grid-cols-2 gap-6">
        {videos.map((v) => (
          <div
            key={v.id}
            className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3"
          >
            <ProtectedVideoPlayer
              videoId={v.id}
              title={v.title}
              groupName={v.groupName}
              durationSec={v.durationSec}
              watermarkName={user.name}
              watermarkPhone={user.phone}
              accentColor={v.thumbnailColor}
            />
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="font-heading font-extrabold text-base text-brand-text">
                  {v.title}
                </h3>
                <p className="text-xs text-brand-text/70">{v.description}</p>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-brand-bg text-brand-primary text-xs font-bold shrink-0">
                {v.groupName}
              </span>
            </div>
            <div className="text-[11px] text-brand-text/60 flex items-center justify-between">
              <span>Yukladi: {v.uploadedByName}</span>
              <span>Avto-o&apos;chish sanasi: {v.expiresAt}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Director-Only View Log */}
      {user.role === "DIRECTOR" && (
        <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
          <h2 className="font-heading text-xl font-black mb-1 flex items-center gap-2">
            <Eye className="w-5 h-5 text-brand-primary" />
            <span>Video ko&apos;rishlar jurnali (Faqat Direktorga ko&apos;rinadi)</span>
          </h2>
          <p className="text-xs text-brand-text/65 mb-4">
            Qaysi ota-ona qaysi videoni qachon va necha soniya tomosha qilgani to&apos;liq qayd etiladi:
          </p>

          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-brand-bg text-brand-text/60">
                <th className="py-2.5 pr-3">Ko&apos;rgan shaxs</th>
                <th className="py-2.5 pr-3">Telefon (Watermark)</th>
                <th className="py-2.5 pr-3">Video lavha</th>
                <th className="py-2.5 pr-3">Ko&apos;rish davomiyligi</th>
                <th className="py-2.5 text-right">Sana va vaqt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-bg">
              {viewLogs.map((log) => (
                <tr key={log.id}>
                  <td className="py-2.5 pr-3 font-bold">{log.viewerName}</td>
                  <td className="py-2.5 pr-3 font-mono text-xs">{log.viewerPhone}</td>
                  <td className="py-2.5 pr-3">
                    <span className="inline-flex items-center gap-1.5">
                      <Video className="w-3.5 h-3.5 text-brand-primary" />
                      {log.video.title}
                    </span>
                  </td>
                  <td className="py-2.5 pr-3 font-semibold text-emerald-700">
                    {log.watchedSeconds} soniya
                  </td>
                  <td className="py-2.5 text-right text-brand-text/65">
                    {formatDateTimeUz(log.watchedAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
