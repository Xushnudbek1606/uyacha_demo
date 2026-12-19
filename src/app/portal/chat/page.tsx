import { Send, Shield, Clock, Megaphone } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import { formatDateTimeUz } from "@/lib/format";
import { sendChatMessageAction } from "@/app/actions";

export default async function ParentChatPage() {
  const { user, selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const [messages, announcements] = await Promise.all([
    prisma.chatMessage.findMany({
      where: {
        organizationId: user.organizationId,
        childId: selectedChild.id,
      },
      orderBy: { createdAt: "asc" },
    }),
    prisma.announcement.findMany({
      where: {
        organizationId: user.organizationId,
        OR: [{ groupId: null }, { groupId: selectedChild.groupId }],
      },
      orderBy: { createdAt: "desc" },
      take: 5,
    }),
  ]);

  // Check Tashkent hour for outside-working-hours notice (08:00 - 17:30)
  const tashkentHour = Number(
    new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Tashkent",
      hour: "2-digit",
      hour12: false,
    }).format(new Date())
  );
  const isOutsideHours = tashkentHour < 8 || tashkentHour >= 18;

  return (
    <div className="space-y-4">
      <div>
        <h1 className="font-heading text-xl font-black">
          Tarbiyachi bilan muloqot
        </h1>
        <p className="text-xs text-brand-text/65">
          {selectedChild.group.name} guruhi • Tarbiyachi:{" "}
          <strong>{selectedChild.group.teacherName}</strong>
        </p>
      </div>

      {/* Required Visible Administration Notice */}
      <div className="p-3 rounded-2xl bg-brand-primary/10 border border-brand-primary/20 flex items-center gap-2.5 text-xs text-brand-primary font-semibold">
        <Shield className="w-4 h-4 shrink-0" />
        <span>
          Sifat nazorati uchun bog&apos;cha ma&apos;muriyati (direktor) ushbu chatni ko&apos;ra oladi.
        </span>
      </div>

      {/* Outside Teacher Working Hours Banner */}
      {isOutsideHours && (
        <div className="p-3 rounded-2xl bg-amber-50 border border-amber-300 flex items-center gap-2.5 text-xs text-amber-950 font-bold">
          <Clock className="w-4 h-4 text-brand-orange shrink-0" />
          <span>
            Tarbiyachi ish vaqtida javob beradi (Ish vaqti: 08:00 – 17:30).
          </span>
        </div>
      )}

      {/* 1:1 Chat Box */}
      <div className="bg-white rounded-3xl p-4 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="space-y-2.5 max-h-[340px] overflow-y-auto pr-1">
          {messages.map((msg) => {
            const isMe = msg.senderRole === "PARENT";
            return (
              <div
                key={msg.id}
                className={`p-3.5 rounded-2xl text-xs space-y-1 ${
                  isMe
                    ? "bg-brand-primary text-white ml-8"
                    : "bg-brand-bg text-brand-text mr-8"
                }`}
              >
                <div className="flex items-center justify-between text-[10px] opacity-80">
                  <span className="font-bold">{msg.senderName}</span>
                  <span>{formatDateTimeUz(msg.createdAt)}</span>
                </div>
                <p className="leading-relaxed text-xs sm:text-sm">{msg.text}</p>
              </div>
            );
          })}

          {messages.length === 0 && (
            <p className="text-center text-xs text-brand-text/50 py-8">
              Tarbiyachiga savolingiz bo&apos;lsa, shu yerda yozib qoldiring.
            </p>
          )}
        </div>

        <form action={sendChatMessageAction} className="flex gap-2 pt-2 border-t border-brand-bg">
          <input type="hidden" name="childId" value={selectedChild.id} />
          <input
            name="text"
            required
            placeholder="Tarbiyachiga xabar yozish..."
            className="flex-1 px-3.5 py-2.5 rounded-2xl border border-brand-primary/20 bg-brand-bg text-xs sm:text-sm"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-2xl bg-brand-primary text-white font-bold flex items-center justify-center"
          >
            <Send className="w-4 h-4 text-brand-yellow" />
          </button>
        </form>
      </div>

      {/* Group & General Announcements */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <h2 className="font-heading font-black text-base flex items-center gap-2">
          <Megaphone className="w-4 h-4 text-brand-orange" />
          <span>Bog&apos;cha va guruh e&apos;lonlari</span>
        </h2>
        {announcements.map((a) => (
          <div
            key={a.id}
            className="p-3.5 rounded-2xl bg-brand-bg border border-brand-primary/10 text-xs space-y-1"
          >
            <div className="flex items-center justify-between">
              <span className="px-2 py-0.5 rounded bg-brand-yellow/60 font-bold text-[10px]">
                {a.groupName || "Umumiy"}
              </span>
              <span className="text-[10px] text-brand-text/55">
                {formatDateTimeUz(a.createdAt)}
              </span>
            </div>
            <div className="font-bold text-sm">{a.title}</div>
            <p className="text-brand-text/75 leading-relaxed">{a.body}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
