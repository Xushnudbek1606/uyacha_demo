import { ShieldCheck, Video, Smartphone } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import { ProtectedVideoPlayer } from "@/components/ProtectedVideoPlayer";
import { toggleParentVideoConsentAction } from "@/app/actions";

export default async function ParentProtectedVideosPage() {
  const { user, selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const videos = await prisma.videoClip.findMany({
    where: {
      organizationId: user.organizationId,
      OR: [{ groupId: null }, { groupId: selectedChild.groupId }],
    },
    orderBy: { createdAt: "desc" },
  });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-xl font-black">
          Himoyalangan guruh videolari
        </h1>
        <p className="text-xs text-brand-text/65">
          Faqat {selectedChild.group.name} guruhi ota-onalari uchun • Yuklab olish yopiq
        </p>
      </div>

      {/* Security & Session Limit Notice */}
      <div className="p-3.5 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 text-xs space-y-1">
        <div className="font-bold text-brand-primary flex items-center gap-1.5">
          <Smartphone className="w-4 h-4" />
          <span>Qurilmalar limiti: {user.activeSessions} / 2 ta faol sessiya</span>
        </div>
        <p className="text-brand-text/75 leading-relaxed">
          Bolalar xavfsizligi uchun ekran ustida shaxsiy suv belgingiz ({user.phone}) aks etadi va har bir ko&apos;rish jurnali yozib boriladi.
        </p>
      </div>

      {/* Protected Video Players */}
      <div className="space-y-4">
        {videos.map((v) => (
          <div
            key={v.id}
            className="bg-white rounded-3xl p-4 border border-brand-primary/15 shadow-sm space-y-2.5"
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
            <div>
              <h2 className="font-heading font-extrabold text-base text-brand-text flex items-center gap-1.5">
                <Video className="w-4 h-4 text-brand-primary shrink-0" />
                <span>{v.title}</span>
              </h2>
              <p className="text-xs text-brand-text/70 mt-0.5">{v.description}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Video Consent Confirmation & Withdrawal */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-start gap-2.5">
          <ShieldCheck className="w-5 h-5 text-brand-primary shrink-0 mt-0.5" />
          <div>
            <h3 className="font-heading font-black text-sm">
              Video va fotolavhalarga rozilik sozlamasi
            </h3>
            <p className="text-xs text-brand-text/70 mt-0.5">
              Farzandingiz ({selectedChild.fullName}) guruh mashg&apos;ulotlari videolarida ko&apos;rinishiga rozilik holati:{" "}
              {selectedChild.videoConsent ? (
                <strong className="text-emerald-700">
                  Tasdiqlangan ({selectedChild.videoConsentDate || "05.09.2026"})
                </strong>
              ) : (
                <strong className="text-red-600">Rozilik qaytarib olingan</strong>
              )}
            </p>
          </div>
        </div>

        <form action={toggleParentVideoConsentAction}>
          <input type="hidden" name="childId" value={selectedChild.id} />
          <input
            type="hidden"
            name="consent"
            value={selectedChild.videoConsent ? "false" : "true"}
          />
          <button
            type="submit"
            className={`w-full py-2.5 rounded-2xl text-xs font-extrabold transition ${
              selectedChild.videoConsent
                ? "bg-red-50 hover:bg-red-100 text-red-700 border border-red-200"
                : "bg-emerald-700 hover:bg-emerald-800 text-white"
            }`}
          >
            {selectedChild.videoConsent
              ? "Rozilikni bekor qilish (qaytarib olish)"
              : "Guruh videolariga rozilik berish"}
          </button>
        </form>
      </div>
    </div>
  );
}
