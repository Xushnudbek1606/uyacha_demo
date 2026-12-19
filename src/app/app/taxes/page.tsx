import Link from "next/link";
import { Calculator, AlertCircle, CalendarClock, Settings } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser, getSelectedBranchId } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { formatSom, formatMonthUz } from "@/lib/format";
import { calculateEstimatedTax } from "@/lib/calculations";

export default async function TaxEstimatePage() {
  const { user, allowed } = await requireStaffUser("taxes");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const month = "2026-12";
  const org = user.organization;
  const branchId = await getSelectedBranchId(user.organizationId);

  const monthTx = await prisma.financeTransaction.findMany({
    where: {
      organizationId: user.organizationId,
      date: { startsWith: month },
      ...(branchId ? { branchId } : {}),
    },
  });

  const totalIncome = monthTx
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + t.amount, 0);
  const totalExpense = monthTx
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + t.amount, 0);

  const currentEst = calculateEstimatedTax({
    taxRegime: org.taxRegime,
    turnoverTaxRate: org.turnoverTaxRate,
    vatRate: org.vatRate,
    profitTaxRate: org.profitTaxRate,
    totalIncome,
    totalExpense,
  });

  const altEst = calculateEstimatedTax({
    taxRegime: org.taxRegime === "TURNOVER" ? "VAT_PROFIT" : "TURNOVER",
    turnoverTaxRate: org.turnoverTaxRate,
    vatRate: org.vatRate,
    profitTaxRate: org.profitTaxRate,
    totalIncome,
    totalExpense,
  });

  const dueDates: { title: string; dueDate: string; status: string }[] =
    JSON.parse(org.taxDueDatesJson || "[]");

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Oylik soliq taxmini ({formatMonthUz(month)})
          </h1>
          <p className="text-sm text-brand-text/70">
            Faol soliq rejimi: <strong>{currentEst.regimeLabel}</strong>
          </p>
        </div>

        {user.role === "DIRECTOR" && (
          <Link
            href="/app/settings"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-brand-primary/20 text-brand-primary font-bold text-xs sm:text-sm hover:bg-brand-bg transition"
          >
            <Settings className="w-4 h-4" />
            <span>Soliq rejimini o&apos;zgartirish</span>
          </Link>
        )}
      </div>

      {/* Required Official Disclaimer */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-300 flex items-start gap-3 text-xs sm:text-sm">
        <AlertCircle className="w-5 h-5 text-brand-orange shrink-0 mt-0.5" />
        <div className="text-amber-950 font-medium">
          <strong>Muhim eslatma:</strong> Bu faqat bog&apos;changizning ichki
          moliyaviy rejalashtirishi uchun taxminiy hisob-kitobdir. Rasmiy soliq
          hisobotlari Davlat soliq qo&apos;mitasi tizimlari (my.soliq.uz) orqali
          topshiriladi.
        </div>
      </div>

      {/* Calculation Summary */}
      <div className="grid md:grid-cols-3 gap-5">
        <div className="p-6 rounded-3xl bg-brand-primary text-white shadow-md space-y-2">
          <div className="text-xs text-white/75 flex items-center gap-1.5">
            <Calculator className="w-4 h-4 text-brand-yellow" />
            <span>{formatMonthUz(month)} uchun taxminiy soliq</span>
          </div>
          <div className="font-heading text-3xl font-black text-brand-yellow">
            {formatSom(currentEst.totalEstimatedTax)}
          </div>
          <div className="pt-2 border-t border-white/15 space-y-1 text-xs">
            {currentEst.breakdown.map((b) => (
              <div key={b.label} className="flex justify-between">
                <span className="text-white/80">{b.label}:</span>
                <span className="font-bold">{formatSom(b.amount)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-brand-primary/15 space-y-2">
          <div className="text-xs text-brand-text/65">Soliq bazasi ({formatMonthUz(month)})</div>
          <div className="space-y-1.5 pt-1 text-sm">
            <div className="flex justify-between">
              <span>Jami tushum:</span>
              <strong className="text-emerald-700">{formatSom(totalIncome)}</strong>
            </div>
            <div className="flex justify-between">
              <span>Jami xarajat:</span>
              <strong className="text-red-600">{formatSom(totalExpense)}</strong>
            </div>
            <div className="flex justify-between pt-2 border-t border-brand-bg">
              <span>Soliqdan keyingi sof qoldiq:</span>
              <strong className="text-brand-primary">
                {formatSom(totalIncome - totalExpense - currentEst.totalEstimatedTax)}
              </strong>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-white border border-brand-primary/15 space-y-2">
          <div className="text-xs text-brand-text/65">Muqobil rejim bilan taqqoslash</div>
          <div className="font-bold text-sm text-brand-primary">{altEst.regimeLabel}</div>
          <div className="font-heading text-2xl font-black text-brand-text pt-1">
            {formatSom(altEst.totalEstimatedTax)}
          </div>
          <p className="text-xs text-brand-text/65">
            Muqobil rejimda soliq yuki shu oy uchun {formatSom(altEst.totalEstimatedTax)} ni tashkil qilgan bo&apos;lar edi.
          </p>
        </div>
      </div>

      {/* Upcoming Due Dates */}
      <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4">
        <h2 className="font-heading text-xl font-black flex items-center gap-2">
          <CalendarClock className="w-5 h-5 text-brand-primary" />
          <span>Yaqinlashib kelayotgan soliq to&apos;lov sanalari</span>
        </h2>

        <div className="grid sm:grid-cols-3 gap-4">
          {dueDates.map((d, i) => (
            <div
              key={i}
              className="p-4 rounded-2xl bg-brand-bg border border-brand-primary/10 space-y-1.5"
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-extrabold text-brand-orange">
                  Muddat: {d.dueDate}
                </span>
                <span className="px-2 py-0.5 rounded-full bg-white text-brand-primary font-bold text-[11px]">
                  {d.status}
                </span>
              </div>
              <div className="font-bold text-sm text-brand-text">{d.title}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
