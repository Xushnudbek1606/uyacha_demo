import { Settings, Building2, Users, Save } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { formatSom, ROLE_LABELS } from "@/lib/format";
import { updateOrganizationSettingsAction } from "@/app/actions";

export default async function SettingsPage() {
  const { user, allowed } = await requireStaffUser("settings");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const org = user.organization;

  const [branches, groups, tariffs, discounts, users] = await Promise.all([
    prisma.branch.findMany({ where: { organizationId: org.id } }),
    prisma.group.findMany({ where: { organizationId: org.id }, include: { branch: true } }),
    prisma.tariff.findMany({ where: { organizationId: org.id } }),
    prisma.discountType.findMany({ where: { organizationId: org.id } }),
    prisma.user.findMany({
      where: { organizationId: org.id },
      orderBy: { role: "asc" },
    }),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Bog&apos;cha sozlamalari va qoidalar
        </h1>
        <p className="text-sm text-brand-text/70">
          Sababli kunlar qayta hisobi, soliq stavkalari, video saqlash muddati va foydalanuvchi rollari shu yerdan boshqariladi.
        </p>
      </div>

      {/* Main Editable Rules Form */}
      <form
        action={updateOrganizationSettingsAction}
        className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-primary/15 shadow-sm space-y-6"
      >
        <div className="flex items-center justify-between border-b border-brand-bg pb-4">
          <h2 className="font-heading text-xl font-black flex items-center gap-2">
            <Settings className="w-5 h-5 text-brand-primary" />
            <span>Tashkilot profili, Moliya va Soliq qoidalari</span>
          </h2>
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-sm shadow-sm transition"
          >
            <Save className="w-4 h-4 text-brand-yellow" />
            <span>O&apos;zgarishlarni saqlash</span>
          </button>
        </div>

        <div className="grid sm:grid-cols-3 gap-4 text-sm">
          <div>
            <label className="block font-bold mb-1">Bog&apos;cha nomi</label>
            <input
              name="name"
              defaultValue={org.name}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Telefon raqam</label>
            <input
              name="phone"
              defaultValue={org.phone}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Manzil</label>
            <input
              name="address"
              defaultValue={org.address}
              className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
            />
          </div>
        </div>

        {/* Attendance & Excused-Days Reduction Rules */}
        <div className="p-5 rounded-2xl bg-brand-bg space-y-3">
          <h3 className="font-heading font-extrabold text-base text-brand-primary">
            Davomat va Sababli kunlar uchun to&apos;lovni kamaytirish qoidalari (4.3)
          </h3>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-bold mb-1">Oydagi ish kunlari soni</label>
              <input
                type="number"
                name="workingDaysPerMonth"
                defaultValue={org.workingDaysPerMonth}
                className="w-full px-3 py-2 rounded-xl border border-brand-primary/20 bg-white font-bold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Qayta hisoblash rejimi</label>
              <select
                name="excusedMode"
                defaultValue={org.excusedMode}
                className="w-full px-3 py-2 rounded-xl border border-brand-primary/20 bg-white font-semibold"
              >
                <option value="DAILY_RATE">Rejim A: Kunlik stavka (Tarif ÷ Ish kuni)</option>
                <option value="FIXED_PERCENT">Rejim B: Har kun uchun qat&apos;iy %</option>
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Min. ketma-ket sababli kun</label>
              <input
                type="number"
                name="minConsecutiveExcused"
                defaultValue={org.minConsecutiveExcused}
                className="w-full px-3 py-2 rounded-xl border border-brand-primary/20 bg-white font-bold"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Maksimal oylik chegirma (%)</label>
              <input
                type="number"
                name="maxMonthlyReductionPct"
                defaultValue={org.maxMonthlyReductionPct}
                className="w-full px-3 py-2 rounded-xl border border-brand-primary/20 bg-white font-bold"
              />
            </div>
          </div>
        </div>

        {/* Tax & Payroll Settings */}
        <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4 text-xs sm:text-sm">
          <div>
            <label className="block font-bold mb-1">Soliq rejimi (4.10)</label>
            <select
              name="taxRegime"
              defaultValue={org.taxRegime}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            >
              <option value="TURNOVER">Aylanmadan soliq (4%)</option>
              <option value="VAT_PROFIT">QQS + Foyda solig&apos;i</option>
            </select>
          </div>
          <div>
            <label className="block font-bold mb-1">Aylanma soliq (%)</label>
            <input
              type="number"
              step="0.5"
              name="turnoverTaxRate"
              defaultValue={org.turnoverTaxRate}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">JShODS ish haqi (%)</label>
            <input
              type="number"
              step="0.5"
              name="incomeTaxRate"
              defaultValue={org.incomeTaxRate}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Ijtimoiy soliq (%)</label>
            <input
              type="number"
              step="0.5"
              name="socialTaxRate"
              defaultValue={org.socialTaxRate}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            />
          </div>
          <div>
            <label className="block font-bold mb-1">Video saqlash (kun)</label>
            <select
              name="videoRetentionDays"
              defaultValue={org.videoRetentionDays}
              className="w-full px-3 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
            >
              <option value={30}>30 kun</option>
              <option value={60}>60 kun</option>
              <option value={90}>90 kun</option>
            </select>
          </div>
        </div>
      </form>

      {/* Branches, Groups, Tariffs & Users Overview */}
      <div className="grid lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4">
          <h2 className="font-heading text-lg font-black flex items-center gap-2">
            <Building2 className="w-5 h-5 text-brand-primary" />
            <span>Filiallar ({branches.length}), Guruhlar ({groups.length}) va Tariflar</span>
          </h2>

          <div className="space-y-2 text-xs">
            {groups.map((g) => (
              <div
                key={g.id}
                className="p-3 rounded-xl bg-brand-bg flex items-center justify-between"
              >
                <div>
                  <strong className="text-sm">{g.name}</strong> ({g.ageRange})
                  <div className="text-brand-text/65">
                    {g.branch.name} • Tarbiyachi: {g.teacherName}
                  </div>
                </div>
                <span className="font-bold text-brand-primary">Sig&apos;im: {g.capacity}</span>
              </div>
            ))}
          </div>

          <div className="pt-2 border-t border-brand-bg space-y-1.5 text-xs">
            <div className="font-bold text-brand-primary">Oylik tariflar va chegirmalar:</div>
            {tariffs.map((t) => (
              <div key={t.id} className="flex justify-between">
                <span>{t.name}</span>
                <strong>{formatSom(t.monthlyAmount)}</strong>
              </div>
            ))}
            {discounts.map((d) => (
              <div key={d.id} className="flex justify-between text-emerald-700">
                <span>{d.name}</span>
                <strong>
                  {d.kind === "PERCENT" ? `−${d.value}%` : `−${formatSom(d.value)}`}
                </strong>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4">
          <h2 className="font-heading text-lg font-black flex items-center gap-2">
            <Users className="w-5 h-5 text-brand-primary" />
            <span>Tizim foydalanuvchilari va rollar ({users.length})</span>
          </h2>
          <div className="space-y-2 max-h-80 overflow-y-auto text-xs">
            {users.map((u) => (
              <div
                key={u.id}
                className="p-3 rounded-xl bg-brand-bg flex items-center justify-between"
              >
                <div>
                  <div className="font-bold text-sm">{u.name}</div>
                  <div className="font-mono text-brand-text/65">{u.phone}</div>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-white text-brand-primary font-bold">
                  {ROLE_LABELS[u.role] || u.role}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
