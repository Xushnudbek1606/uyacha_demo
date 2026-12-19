import {
  UsersRound,
  RefreshCw,
  CheckCircle2,
  UserPlus,
  Clock,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser, canSeeSalaries } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { ExcelExportButton } from "@/components/ExcelExportButton";
import { formatSom, formatMonthUz } from "@/lib/format";
import {
  createEmployeeAction,
  recalculatePayrollAction,
  markPayrollPaidAction,
} from "@/app/actions";

export default async function StaffAndPayrollPage() {
  const { user, allowed } = await requireStaffUser("staff");
  if (!allowed || !canSeeSalaries(user.role)) {
    return <AccessDeniedCard role={user.role} />;
  }

  const month = "2026-12";
  const org = user.organization;

  const [employees, payrollRun] = await Promise.all([
    prisma.employee.findMany({
      where: { organizationId: user.organizationId, isActive: true },
      orderBy: { fullName: "asc" },
    }),
    prisma.payrollRun.findFirst({
      where: { organizationId: user.organizationId, month },
      include: {
        items: {
          include: { employee: true },
        },
      },
    }),
  ]);

  const items = payrollRun?.items || [];
  const totalGross = items.reduce((s, i) => s + i.gross, 0);
  const totalIncomeTax = items.reduce((s, i) => s + i.incomeTax, 0);
  const totalNet = items.reduce((s, i) => s + i.netToHand, 0);
  const totalSocialTax = items.reduce((s, i) => s + i.socialTax, 0);

  const excelRows = items.map((item) => ({
    "Xodim F.I.Sh": item.employee.fullName,
    Lavozimi: item.employee.position,
    "To'lov turi":
      item.employee.payType === "MONTHLY"
        ? "Oylik"
        : item.employee.payType === "DAILY"
        ? "Kunlik"
        : "Soatbay",
    "Ishlagan kun": item.daysWorked,
    "Hisoblandi (Gross)": item.gross,
    [`JShODS (${org.incomeTaxRate}%)`]: item.incomeTax,
    "Berilgan avans": item.advance,
    "Qo'lga tegadigan (Net)": item.netToHand,
    [`Ijtimoiy soliq (${org.socialTaxRate}%)`]: item.socialTax,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Xodimlar va Oylik ish haqi ({formatMonthUz(month)})
          </h1>
          <p className="text-sm text-brand-text/70">
            Sozlamalardagi soliq stavkalari: JShODS <strong>{org.incomeTaxRate}%</strong>{" "}
            (xodimdan ushlanadi), Ijtimoiy soliq <strong>{org.socialTaxRate}%</strong>{" "}
            (ish beruvchi hisobidan). Ish haqlari boshqa rollardan yashirilgan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <ExcelExportButton
            filename={`Quyoshcha_Oylik_Vedomost_${month}`}
            sheetName="Oylik Vedomost"
            rows={excelRows}
          />

          <form action={recalculatePayrollAction}>
            <input type="hidden" name="month" value={month} />
            <button
              type="submit"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-brand-primary/20 text-brand-primary text-sm font-bold hover:bg-brand-bg transition"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Davomatdan qayta hisoblash</span>
            </button>
          </form>

          {payrollRun && payrollRun.status !== "PAID" && (
            <form action={markPayrollPaidAction}>
              <input type="hidden" name="payrollRunId" value={payrollRun.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white text-sm font-bold shadow-sm transition"
              >
                <CheckCircle2 className="w-4 h-4 text-brand-yellow" />
                <span>To&apos;landi (Kassadan chiqim)</span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Summary Totals */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-3xl bg-white border border-brand-primary/15">
          <div className="text-xs text-brand-text/65">Jami hisoblandi (Gross)</div>
          <div className="font-heading text-2xl font-black mt-1">
            {formatSom(totalGross)}
          </div>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-brand-primary/15">
          <div className="text-xs text-brand-text/65">
            JShODS daromad solig&apos;i ({org.incomeTaxRate}%)
          </div>
          <div className="font-heading text-2xl font-black text-amber-700 mt-1">
            {formatSom(totalIncomeTax)}
          </div>
        </div>
        <div className="p-5 rounded-3xl bg-brand-primary text-white">
          <div className="text-xs text-white/75">Qo&apos;lga tegadigan (avansdan so&apos;ng)</div>
          <div className="font-heading text-2xl font-black text-brand-yellow mt-1">
            {formatSom(totalNet)}
          </div>
        </div>
        <div className="p-5 rounded-3xl bg-white border border-brand-primary/15">
          <div className="text-xs text-brand-text/65">
            Ish beruvchi ijtimoiy solig&apos;i ({org.socialTaxRate}%)
          </div>
          <div className="font-heading text-2xl font-black text-brand-primary mt-1">
            {formatSom(totalSocialTax)}
          </div>
        </div>
      </div>

      {/* Payroll Table */}
      <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-heading text-xl font-black flex items-center gap-2">
            <UsersRound className="w-5 h-5 text-brand-primary" />
            <span>Oylik hisob-kitob vedomosti ({org.workingDaysPerMonth} ish kuni me&apos;yori)</span>
          </h2>
          {payrollRun && (
            <span
              className={`px-3 py-1 rounded-full text-xs font-extrabold ${
                payrollRun.status === "PAID"
                  ? "bg-emerald-100 text-emerald-800"
                  : "bg-amber-100 text-amber-900"
              }`}
            >
              {payrollRun.status === "PAID"
                ? `To'langan (${payrollRun.paidAt})`
                : "Tasdiqlash kutilmoqda ( Loyiha )"}
            </span>
          )}
        </div>

        <table className="w-full text-left text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-brand-bg text-brand-text/60">
              <th className="py-3 pr-3">Xodim va lavozim</th>
              <th className="py-3 pr-3">Stavka turi</th>
              <th className="py-3 pr-3">Ish vaqti / Kun</th>
              <th className="py-3 pr-3 text-right">Gross (+Bonus)</th>
              <th className="py-3 pr-3 text-right">JShODS ({org.incomeTaxRate}%)</th>
              <th className="py-3 pr-3 text-right">Avans</th>
              <th className="py-3 pr-3 text-right">Qo&apos;lga (Net)</th>
              <th className="py-3 text-right">Ijtimoiy ({org.socialTaxRate}%)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-brand-bg">
            {items.map((item) => (
              <tr key={item.id}>
                <td className="py-3 pr-3">
                  <div className="font-bold text-brand-text">
                    {item.employee.fullName}
                  </div>
                  <div className="text-xs text-brand-text/65 flex items-center gap-1.5">
                    <span>{item.employee.position}</span>
                    <span>•</span>
                    <Clock className="w-3 h-3" />
                    <span>{item.employee.workingHours}</span>
                  </div>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap">
                  <span className="px-2 py-0.5 rounded-md bg-brand-bg text-xs font-semibold">
                    {item.employee.payType === "MONTHLY"
                      ? `Oylik: ${formatSom(item.employee.baseRate)}`
                      : item.employee.payType === "DAILY"
                      ? `Kunlik: ${formatSom(item.employee.baseRate)}`
                      : `Soatbay: ${formatSom(item.employee.baseRate)}`}
                  </span>
                </td>
                <td className="py-3 pr-3 whitespace-nowrap font-semibold">
                  {item.employee.payType === "HOURLY"
                    ? `${item.hoursWorked} soat`
                    : `${item.daysWorked} / ${org.workingDaysPerMonth} kun`}
                </td>
                <td className="py-3 pr-3 text-right font-bold whitespace-nowrap">
                  {formatSom(item.gross)}
                  {item.bonus > 0 && (
                    <div className="text-[10px] text-emerald-700">
                      +{formatSom(item.bonus)} bonus
                    </div>
                  )}
                </td>
                <td className="py-3 pr-3 text-right text-amber-800 whitespace-nowrap">
                  −{formatSom(item.incomeTax)}
                </td>
                <td className="py-3 pr-3 text-right text-brand-text/70 whitespace-nowrap">
                  −{formatSom(item.advance)}
                </td>
                <td className="py-3 pr-3 text-right font-heading font-black text-emerald-700 whitespace-nowrap">
                  {formatSom(item.netToHand)}
                </td>
                <td className="py-3 text-right text-brand-primary font-semibold whitespace-nowrap">
                  {formatSom(item.socialTax)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Add New Employee Card */}
      <form
        action={createEmployeeAction}
        className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
      >
        <div className="font-heading text-lg font-black flex items-center gap-2">
          <UserPlus className="w-5 h-5 text-brand-primary" />
          <span>Yangi xodim qo&apos;shish ({employees.length} nafar faol xodim)</span>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 text-sm">
          <input
            name="fullName"
            required
            placeholder="F.I.Sh *"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
          <input
            name="position"
            required
            placeholder="Lavozimi (Tarbiyachi, Oshpaz...)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
          <input
            name="phone"
            defaultValue="+99890"
            placeholder="Telefon"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
          <select
            name="payType"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
          >
            <option value="MONTHLY">Oylik maosh</option>
            <option value="DAILY">Kunlik stavka</option>
            <option value="HOURLY">Soatbay stavka</option>
          </select>
          <input
            type="number"
            name="baseRate"
            required
            min={10000}
            step={10000}
            placeholder="Stavka (so'm)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
          />
          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold transition"
          >
            Qo&apos;shish
          </button>
        </div>
      </form>
    </div>
  );
}
