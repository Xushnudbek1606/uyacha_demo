import { LogOut, Smartphone, Baby } from "lucide-react";
import { requireParentUser, getCurrentLang } from "@/lib/auth";
import { DemoRoleBar } from "@/components/DemoRoleBar";
import { PortalBottomNav } from "@/components/PortalBottomNav";
import { logoutAction, switchActiveChildAction } from "@/app/actions";

export default async function ParentPortalLayout({
  children: pageContent,
}: {
  children: React.ReactNode;
}) {
  const { user, children, selectedChild } = await requireParentUser();
  const lang = await getCurrentLang();

  return (
    <div className="min-h-screen flex flex-col bg-[#e5efed]">
      <DemoRoleBar currentRole={user.role} currentPhone={user.phone} lang={lang} />

      {/* Centered Mobile-First App Container */}
      <div className="flex-1 w-full max-w-xl mx-auto bg-brand-bg shadow-xl flex flex-col justify-between border-x border-brand-primary/10">
        {/* Top App Bar + Child Switcher */}
        <header className="no-print bg-brand-primary text-white p-4 rounded-b-3xl shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img src="/logo.svg" alt="Uyacha" className="w-9 h-9 rounded-xl bg-white p-0.5" />
              <div>
                <div className="font-heading font-black text-base leading-tight">
                  Uyacha Ota-ona
                </div>
                <div className="text-[11px] text-white/80 flex items-center gap-1.5">
                  <span>{user.name}</span>
                  <span>•</span>
                  <span className="inline-flex items-center gap-0.5 text-brand-yellow">
                    <Smartphone className="w-3 h-3" />
                    {user.activeSessions}/2 qurilma
                  </span>
                </div>
              </div>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                title="Chiqish"
                className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </form>
          </div>

          {/* Multi-Child Switcher */}
          {children.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {children.map((ch) => {
                const isSelected = selectedChild?.id === ch.id;
                return (
                  <form key={ch.id} action={switchActiveChildAction} className="shrink-0">
                    <input type="hidden" name="childId" value={ch.id} />
                    <button
                      type="submit"
                      className={`px-3.5 py-2 rounded-2xl text-xs font-extrabold flex items-center gap-1.5 transition ${
                        isSelected
                          ? "bg-brand-yellow text-[#17302D] shadow-sm"
                          : "bg-white/12 text-white/90 hover:bg-white/20"
                      }`}
                    >
                      <Baby className="w-3.5 h-3.5" />
                      <span>{ch.fullName.split(" ")[1] || ch.fullName}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                          isSelected ? "bg-[#17302D]/15" : "bg-white/15"
                        }`}
                      >
                        {ch.group.name}
                      </span>
                    </button>
                  </form>
                );
              })}
            </div>
          )}
        </header>

        {/* Active Screen Content */}
        <main className="flex-1 p-4 space-y-4">{pageContent}</main>

        {/* Mobile Bottom Tab Bar */}
        <PortalBottomNav />
      </div>
    </div>
  );
}
