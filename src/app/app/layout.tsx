import Link from "next/link";
import { LogOut, Building2 } from "lucide-react";
import { prisma } from "@/lib/db";
import {
  requireStaffUser,
  ROLE_MODULES,
  getSelectedBranchId,
  getCurrentLang,
  type RoleType,
} from "@/lib/auth";
import { ROLE_LABELS } from "@/lib/format";
import { DemoRoleBar } from "@/components/DemoRoleBar";
import { StaffSidebarNav } from "@/components/StaffSidebarNav";
import { logoutAction, switchBranchAction } from "@/app/actions";

export default async function StaffAppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = await requireStaffUser();
  const lang = await getCurrentLang();
  const selectedBranchId = await getSelectedBranchId(user.organizationId);
  const branches = await prisma.branch.findMany({
    where: { organizationId: user.organizationId },
    orderBy: { isMain: "desc" },
  });

  const allowedModules = ROLE_MODULES[user.role as RoleType] || [];

  return (
    <div className="min-h-screen flex flex-col bg-brand-bg">
      <DemoRoleBar currentRole={user.role} currentPhone={user.phone} lang={lang} />

      <div className="flex-1 flex flex-col lg:flex-row max-w-[1440px] w-full mx-auto">
        {/* Sidebar (Desktop) & Horizontal Scroll Nav (Mobile) */}
        <aside className="no-print lg:w-64 shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-brand-primary/10 p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between lg:justify-start gap-3 pb-4 mb-4 border-b border-brand-bg">
              <Link href="/app" className="flex items-center gap-2.5">
                <img src="/logo.svg" alt="Uyacha" className="w-9 h-9 rounded-xl" />
                <div>
                  <div className="font-heading font-black text-lg text-brand-primary leading-none">
                    Uyacha
                  </div>
                  <div className="text-[11px] text-brand-text/65 mt-0.5 truncate max-w-[155px]">
                    Quyoshcha NTM (Demo)
                  </div>
                </div>
              </Link>

              <form action={logoutAction} className="lg:hidden">
                <button
                  type="submit"
                  className="p-2 rounded-lg text-brand-text/60 hover:text-red-600 hover:bg-red-50"
                  title="Chiqish"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </form>
            </div>

            {/* Branch selector for Director & Accountant */}
            {(user.role === "DIRECTOR" || user.role === "ACCOUNTANT") && (
              <div className="mb-4 p-2.5 rounded-xl bg-brand-bg border border-brand-primary/10">
                <div className="flex items-center gap-1.5 text-[11px] font-bold text-brand-primary mb-1.5">
                  <Building2 className="w-3.5 h-3.5" />
                  <span>Filial bo&apos;yicha filtr:</span>
                </div>
                <div className="flex flex-wrap gap-1">
                  <form action={switchBranchAction}>
                    <input type="hidden" name="branchId" value="ALL" />
                    <button
                      type="submit"
                      className={`px-2 py-1 rounded-lg text-[11px] font-semibold ${
                        !selectedBranchId
                          ? "bg-brand-primary text-white"
                          : "bg-white text-brand-text/75 hover:bg-white/80"
                      }`}
                    >
                      Barchasi ({branches.length})
                    </button>
                  </form>
                  {branches.map((b) => (
                    <form key={b.id} action={switchBranchAction}>
                      <input type="hidden" name="branchId" value={b.id} />
                      <button
                        type="submit"
                        className={`px-2 py-1 rounded-lg text-[11px] font-semibold truncate max-w-[115px] ${
                          selectedBranchId === b.id
                            ? "bg-brand-primary text-white"
                            : "bg-white text-brand-text/75 hover:bg-white/80"
                        }`}
                      >
                        {b.name.split(" ")[0]}
                      </button>
                    </form>
                  ))}
                </div>
              </div>
            )}

            <StaffSidebarNav allowedModules={allowedModules} lang={lang} />
          </div>

          <div className="hidden lg:block pt-4 mt-6 border-t border-brand-bg">
            <div className="p-3 rounded-2xl bg-brand-bg">
              <div className="font-bold text-sm text-brand-text truncate">
                {user.name}
              </div>
              <div className="text-xs font-semibold text-brand-primary">
                {ROLE_LABELS[user.role] || user.role}
              </div>
              <div className="text-[11px] text-brand-text/60 mt-0.5">
                {user.phone}
              </div>
              <form action={logoutAction} className="mt-2.5">
                <button
                  type="submit"
                  className="w-full py-1.5 px-3 rounded-lg bg-white hover:bg-red-50 text-xs font-semibold text-brand-text/80 hover:text-red-600 border border-brand-primary/10 transition flex items-center justify-center gap-1.5"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Hisobdan chiqish</span>
                </button>
              </form>
            </div>
          </div>
        </aside>

        {/* Main Workspace */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
