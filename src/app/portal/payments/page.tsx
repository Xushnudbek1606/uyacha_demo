import { Landmark, CheckCircle2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireParentUser } from "@/lib/auth";
import { PrintReceiptButton } from "@/components/PrintReceiptButton";
import {
  formatSom,
  formatMonthUz,
  formatDateUz,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";
import type { ChargeLine } from "@/lib/calculations";

export default async function ParentPaymentsPage() {
  const { user, selectedChild } = await requireParentUser();
  if (!selectedChild) return null;

  const month = "2026-12";
  const org = user.organization;

  const [charge, payments] = await Promise.all([
    prisma.monthlyCharge.findUnique({
      where: { childId_month: { childId: selectedChild.id, month } },
    }),
    prisma.payment.findMany({
      where: { childId: selectedChild.id },
      orderBy: { date: "desc" },
    }),
  ]);

  const lines: ChargeLine[] = charge ? JSON.parse(charge.linesJson || "[]") : [];
  const totalCharged = charge?.totalAmount || 0;
  const monthPaid = payments
    .filter((p) => p.month === month)
    .reduce((s, p) => s + p.amount, 0);
  const debt = Math.max(0, totalCharged - monthPaid);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h1 className="font-heading text-xl font-black">
            To&apos;lovlar va Kvitansiya
          </h1>
          <p className="text-xs text-brand-text/65">
            {selectedChild.fullName} • {formatMonthUz(month)}
          </p>
        </div>
        <PrintReceiptButton />
      </div>

      {/* Printable Receipt / Monthly Breakdown */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <div className="flex items-center justify-between pb-3 border-b border-brand-bg">
          <div>
            <div className="font-heading font-black text-base text-brand-primary">
              {org.name}
            </div>
            <div className="text-[11px] text-brand-text/60">
              To&apos;lov muddati: {charge?.dueDate || "10.12.2026"} gacha
            </div>
          </div>
          <span
            className={`px-3 py-1 rounded-full text-xs font-extrabold ${
              debt > 0
                ? "bg-red-100 text-red-700"
                : "bg-emerald-100 text-emerald-800"
            }`}
          >
            {debt > 0 ? `Qarz: ${formatSom(debt)}` : "To'liq to'langan"}
          </span>
        </div>

        <div className="space-y-2 text-xs sm:text-sm">
          {lines.map((line, idx) => (
            <div key={idx} className="flex items-center justify-between">
              <span className="text-brand-text/80">{line.label}</span>
              <span
                className={`font-bold ${
                  line.amount < 0 ? "text-emerald-700" : "text-brand-text"
                }`}
              >
                {line.amount > 0 ? `+${formatSom(line.amount)}` : formatSom(line.amount)}
              </span>
            </div>
          ))}

          <div className="pt-2.5 mt-2 border-t border-brand-primary/15 flex items-center justify-between text-base font-black">
            <span>Jami hisoblandi:</span>
            <span>{formatSom(totalCharged)}</span>
          </div>
          <div className="flex items-center justify-between text-sm font-bold text-emerald-700">
            <span>To&apos;langan summa:</span>
            <span>{formatSom(monthPaid)}</span>
          </div>
          <div className="flex items-center justify-between text-sm font-black text-red-600">
            <span>To&apos;lanishi kerak:</span>
            <span>{formatSom(debt)}</span>
          </div>
        </div>
      </div>

      {/* Bank Requisites Placeholder */}
      <div className="no-print bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-2 text-xs">
        <div className="font-heading font-black text-sm flex items-center gap-2 text-brand-primary">
          <Landmark className="w-4 h-4" />
          <span>Bank o&apos;tkazmasi uchun rekvizitlar</span>
        </div>
        <div className="p-3 rounded-2xl bg-brand-bg space-y-1 font-mono text-[11px]">
          <div>Qabul qiluvchi: {org.name}</div>
          <div>STIR (INN): {org.inn} • MFO: {org.mfo}</div>
          <div>H/R: {org.bankAccount}</div>
          <div>Bank: {org.bankName}</div>
          <div className="text-brand-primary font-sans font-bold pt-1">
            To&apos;lov maqsadi: &laquo;{selectedChild.fullName} uchun bog&apos;cha badali&raquo;
          </div>
        </div>
      </div>

      {/* Payment History */}
      <div className="bg-white rounded-3xl p-5 border border-brand-primary/15 shadow-sm space-y-3">
        <h2 className="font-heading font-black text-base">To&apos;lovlar tarixi</h2>
        <div className="space-y-2">
          {payments.map((p) => (
            <div
              key={p.id}
              className="p-3.5 rounded-2xl bg-brand-bg flex items-center justify-between text-xs"
            >
              <div>
                <div className="font-bold text-brand-text flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{formatSom(p.amount)}</span>
                </div>
                <div className="text-brand-text/65 mt-0.5">
                  {PAYMENT_METHOD_LABELS[p.method] || p.method} • {p.comment}
                </div>
              </div>
              <span className="font-semibold text-brand-text/70">
                {formatDateUz(p.date)}
              </span>
            </div>
          ))}

          {payments.length === 0 && (
            <p className="text-xs text-brand-text/55 text-center py-4">
              Hozircha to&apos;lovlar qayd etilmagan.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
