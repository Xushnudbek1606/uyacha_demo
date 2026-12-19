import Link from "next/link";
import {
  MessageCircle,
  Megaphone,
  Send,
  Flag,
  ShieldAlert,
  CheckCheck,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { formatDateTimeUz } from "@/lib/format";
import {
  sendChatMessageAction,
  flagChatMessageAction,
  createAnnouncementAction,
} from "@/app/actions";

export default async function StaffChatAndAnnouncementsPage({
  searchParams,
}: {
  searchParams: Promise<{ childId?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("chat");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;

  const groups = await prisma.group.findMany({
    where: {
      organizationId: user.organizationId,
      ...(user.role === "TEACHER" ? { teacherUserId: user.id } : {}),
    },
  });
  const allowedGroupIds = groups.map((g) => g.id);

  const children = await prisma.child.findMany({
    where: {
      organizationId: user.organizationId,
      groupId: { in: allowedGroupIds },
      status: "ACTIVE",
    },
    include: { group: true },
    orderBy: { fullName: "asc" },
  });

  const activeChild =
    children.find((c) => c.id === sp.childId) || children[0] || null;

  const [messages, announcements] = await Promise.all([
    activeChild
      ? prisma.chatMessage.findMany({
          where: {
            organizationId: user.organizationId,
            childId: activeChild.id,
          },
          orderBy: { createdAt: "asc" },
        })
      : Promise.resolve([]),
    prisma.announcement.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 10,
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Ota-onalar bilan 1:1 Chat va E&apos;lonlar
        </h1>
        <p className="text-sm text-brand-text/70">
          Xabarlarni o&apos;chirib bo&apos;lmaydi. Sifat nazorati va nizolarni hal qilish uchun Direktor barcha yozishmalarni ko&apos;ra oladi.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Children Conversations List */}
        <div className="lg:col-span-3 bg-white rounded-3xl p-4 border border-brand-primary/15 shadow-sm space-y-2 max-h-[600px] overflow-y-auto">
          <div className="text-xs font-extrabold uppercase text-brand-primary px-2 pb-1">
            Bolalar bo&apos;yicha suhbatlar ({children.length})
          </div>
          {children.map((ch) => {
            const isSelected = activeChild?.id === ch.id;
            return (
              <Link
                key={ch.id}
                href={`/app/chat?childId=${ch.id}`}
                className={`block p-3 rounded-2xl text-xs transition ${
                  isSelected
                    ? "bg-brand-primary text-white shadow-sm"
                    : "bg-brand-bg/60 hover:bg-brand-primary/10 text-brand-text"
                }`}
              >
                <div className="font-bold text-sm truncate">{ch.fullName}</div>
                <div
                  className={`text-[11px] ${
                    isSelected ? "text-brand-yellow" : "text-brand-text/60"
                  }`}
                >
                  {ch.group.name} guruhi
                </div>
              </Link>
            );
          })}
        </div>

        {/* Center: 1:1 Conversation Thread */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm flex flex-col justify-between min-h-[520px]">
          {activeChild ? (
            <>
              <div className="pb-3 mb-3 border-b border-brand-bg flex items-center justify-between">
                <div>
                  <h2 className="font-heading text-lg font-black flex items-center gap-2">
                    <MessageCircle className="w-5 h-5 text-brand-primary" />
                    <span>{activeChild.fullName}</span>
                  </h2>
                  <div className="text-xs text-brand-text/60">
                    {activeChild.group.name} • Tarbiyachi: {activeChild.group.teacherName}
                  </div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-brand-bg text-[11px] font-bold text-brand-primary">
                  Ish vaqti: 08:00–17:30
                </span>
              </div>

              <div className="flex-1 space-y-3 overflow-y-auto max-h-[360px] pr-1">
                {messages.map((msg) => {
                  const isStaff = msg.senderRole !== "PARENT";
                  return (
                    <div
                      key={msg.id}
                      className={`p-3.5 rounded-2xl text-xs sm:text-sm space-y-1 ${
                        isStaff
                          ? "bg-brand-primary text-white ml-6"
                          : "bg-brand-bg text-brand-text mr-6"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-[11px] opacity-80">
                        <span className="font-bold">{msg.senderName}</span>
                        <span>{formatDateTimeUz(msg.createdAt)}</span>
                      </div>
                      <p className="leading-relaxed">{msg.text}</p>
                      <div className="flex items-center justify-between pt-1 text-[10px]">
                        <span className="inline-flex items-center gap-1 opacity-75">
                          <CheckCheck className="w-3 h-3" />
                          {msg.isReadByParent ? "O'qildi" : "Yuborildi"}
                          {msg.isEdited && " • (Tahrirlangan)"}
                        </span>

                        {msg.isFlagged ? (
                          <span className="px-2 py-0.5 rounded bg-red-500 text-white font-bold inline-flex items-center gap-1">
                            <ShieldAlert className="w-3 h-3" /> Shikoyat belgilangan
                          </span>
                        ) : (
                          <form action={flagChatMessageAction}>
                            <input type="hidden" name="messageId" value={msg.id} />
                            <button
                              type="submit"
                              title="Rahbariyatga belgilash"
                              className="opacity-70 hover:opacity-100 inline-flex items-center gap-1 underline"
                            >
                              <Flag className="w-2.5 h-2.5" /> Belgilash
                            </button>
                          </form>
                        )}
                      </div>
                    </div>
                  );
                })}

                {messages.length === 0 && (
                  <div className="text-center text-xs text-brand-text/50 py-12">
                    Ushbu tarbiyalanuvchi bo&apos;yicha hozircha yozishmalar yo&apos;q. Birinchi xabarni yozing.
                  </div>
                )}
              </div>

              <form action={sendChatMessageAction} className="pt-3 mt-3 border-t border-brand-bg flex gap-2">
                <input type="hidden" name="childId" value={activeChild.id} />
                <input
                  name="text"
                  required
                  placeholder="Ota-onaga xabar yozish..."
                  className="flex-1 px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg text-sm"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-sm flex items-center gap-1.5 transition"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
            </>
          ) : (
            <div className="text-sm text-brand-text/60 p-8 text-center">
              Guruhda bolalar topilmadi.
            </div>
          )}
        </div>

        {/* Right: Announcements */}
        <div className="lg:col-span-4 space-y-4">
          <form
            action={createAnnouncementAction}
            className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3"
          >
            <h2 className="font-heading text-lg font-black flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-brand-orange" />
              <span>E&apos;lon joylash (Ota-onalar uchun)</span>
            </h2>

            {user.role === "DIRECTOR" && (
              <select
                name="groupId"
                className="w-full px-3 py-2 rounded-xl border border-brand-primary/20 bg-brand-bg text-xs font-bold"
              >
                <option value="ALL">Barcha guruhlarga (Umumiy)</option>
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    Faqat {g.name} guruhiga
                  </option>
                ))}
              </select>
            )}

            <input
              name="title"
              required
              placeholder="E'lon sarlavhasi *"
              className="w-full px-3.5 py-2 rounded-xl border border-brand-primary/20 bg-brand-bg text-sm font-semibold"
            />
            <textarea
              name="body"
              required
              rows={3}
              placeholder="E'lon matni..."
              className="w-full px-3.5 py-2 rounded-xl border border-brand-primary/20 bg-brand-bg text-sm"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-brand-orange hover:bg-[#d6732c] text-white font-bold text-xs sm:text-sm transition"
            >
              E&apos;lonni yuborish
            </button>
          </form>

          <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
            <h3 className="font-heading font-black text-base">
              So&apos;nggi e&apos;lonlar
            </h3>
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-3.5 rounded-2xl bg-brand-bg border border-brand-primary/10 space-y-1 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-brand-yellow/60 text-brand-text font-bold text-[10px]">
                    {a.groupName || "Barcha guruhlar"}
                  </span>
                  <span className="text-[10px] text-brand-text/55">
                    {formatDateTimeUz(a.createdAt)}
                  </span>
                </div>
                <div className="font-bold text-sm text-brand-text">{a.title}</div>
                <p className="text-brand-text/75 leading-relaxed">{a.body}</p>
                <div className="text-[11px] font-semibold text-brand-primary">
                  Muallif: {a.authorName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
