import Link from "next/link";
import { FileBarChart2 } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser, getSelectedBranchId } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { ExcelExportButton } from "@/components/ExcelExportButton";
import {
  formatSom,
  formatMonthUz,
  formatDateUz,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/format";

export default async function ReportsAndExcelPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; month?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("reports");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;
  const reportType = sp.type || "pnl";
  const month = sp.month || "2026-12";
  const branchId = await getSelectedBranchId(user.organizationId);

  const [transactions, children, attendances, movements] = await Promise.all([
    prisma.financeTransaction.findMany({
      where: {
        organizationId: user.organizationId,
        date: { startsWith: month },
        ...(branchId ? { branchId } : {}),
      },
      orderBy: { date: "desc" },
    }),
    prisma.child.findMany({
      where: {
        organizationId: user.organizationId,
        status: "ACTIVE",
        ...(branchId ? { branchId } : {}),
      },
      include: {
        group: true,
        charges: { where: { month } },
        payments: { where: { month } },
      },
      orderBy: { fullName: "asc" },
    }),
    prisma.childAttendance.findMany({
      where: {
        organizationId: user.organizationId,
        date: { startsWith: month },
      },
      include: { child: { include: { group: true } } },
    }),
    prisma.foodMovement.findMany({
      where: {
        organizationId: user.organizationId,
        date: { startsWith: month },
      },
      include: { foodItem: true },
      orderBy: { date: "desc" },
    }),
  ]);

  // 1. P&L by category
  const catTotals = new Map<string, { type: string; amount: number }>();
  for (const tx of transactions) {
    const prev = catTotals.get(tx.category) || { type: tx.type, amount: 0 };
    catTotals.set(tx.category, { type: tx.type, amount: prev.amount + tx.amount });
  }
  const pnlRows = Array.from(catTotals.entries()).map(([cat, val]) => ({
    Toifa: EXPENSE_CATEGORY_LABELS[cat] || cat,
    "Yo'nalish": val.type === "INCOME" ? "Tushum (Kirim)" : "Xarajat (Chiqim)",
    "Summa (so'm)": val.amount,
  }));

  // 2. Debtors report
  const debtorRows = children
    .map((c) => {
      const charged = c.charges.reduce((s, x) => s + x.totalAmount, 0);
      const paid = c.payments.reduce((s, x) => s + x.amount, 0);
      return {
        "Tarbiyalanuvchi F.I.Sh": c.fullName,
        Guruh: c.group.name,
        "Hisoblandi (so'm)": charged,
        "To'landi (so'm)": paid,
        "Qarzdorlik (so'm)": Math.max(0, charged - paid),
      };
    })
    .filter((r) => r["Qarzdorlik (so'm)"] > 0);

  // 3. Attendance summary report
  const attendanceRows = children.map((c) => {
    const recs = attendances.filter((a) => a.childId === c.id);
    return {
      "Tarbiyalanuvchi F.I.Sh": c.fullName,
      Guruh: c.group.name,
      "Keldi (kun)": recs.filter((r) => r.status === "PRESENT").length,
      "Kechikdi (kun)": recs.filter((r) => r.status === "LATE").length,
      "Sababli kelmadi (kun)": recs.filter((r) => r.status === "EXCUSED").length,
      "Sababsiz kelmadi (kun)": recs.filter((r) => r.status === "UNEXCUSED").length,
    };
  });

  // 4. Inventory movements report
  const inventoryRows = movements.map((m) => ({
    Sana: formatDateUz(m.date),
    Mahsulot: m.foodItem.name,
    Amal: m.type === "IN" ? "Kirim" : "Chiqim",
    Miqdor: `${m.quantity} ${m.foodItem.unit}`,
    "Qiymat (so'm)": m.totalCost,
    "Mas'ul xodim": m.recordedByName,
  }));

  const reportConfig: Record<
    string,
    { title: string; rows: Record<string, string | number>[] }
  > = {
    pnl: { title: "Foyda va zarar (P&L — toifalar bo'yicha)", rows: pnlRows },
    debtors: { title: "Qarzdorlar yig'ma hisoboti", rows: debtorRows },
    attendance: { title: "Bolalar davomati hisoboti", rows: attendanceRows },
    inventory: { title: "Ombor harakati hisoboti", rows: inventoryRows },
  };

  const active = reportConfig[reportType] || reportConfig.pnl;
  const columns = active.rows[0] ? Object.keys(active.rows[0]) : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Moliyaviy va operatsion hisobotlar ({formatMonthUz(month)})
          </h1>
          <p className="text-sm text-brand-text/70">
            Har bir hisobotni bir bosishda haqiqiy Excel (.xlsx) jadvaliga yuklab olishingiz mumkin.
          </p>
        </div>

        <ExcelExportButton
          filename={`Quyoshcha_${reportType}_${month}`}
          sheetName={reportType.toUpperCase()}
          rows={active.rows}
        />
      </div>

      {/* Report Type Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2.5 rounded-2xl border border-brand-primary/15">
        {[
          ["pnl", "Foyda va zarar (P&L)"],
          ["debtors", "Qarzdorlar"],
          ["attendance", "Davomat tahlili"],
          ["inventory", "Ombor harakati"],
        ].map(([key, label]) => (
          <Link
            key={key}
            href={`/app/reports?type=${key}&month=${month}`}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              reportType === key
                ? "bg-brand-primary text-white"
                : "bg-brand-bg text-brand-text/80 hover:bg-brand-primary/10"
            }`}
          >
            {label}
          </Link>
        ))}
      </div>

      {/* Report Data Table */}
      <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
        <h2 className="font-heading text-xl font-black mb-4 flex items-center gap-2">
          <FileBarChart2 className="w-5 h-5 text-brand-primary" />
          <span>{active.title}</span>
        </h2>

        {active.rows.length > 0 ? (
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-brand-bg text-brand-text/60">
                {columns.map((col) => (
                  <th key={col} className="py-3 pr-4">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-bg">
              {active.rows.map((row, idx) => (
                <tr key={idx}>
                  {columns.map((col) => {
                    const val = row[col];
                    const isMoney = col.includes("so'm");
                    return (
                      <td key={col} className="py-3 pr-4 font-medium">
                        {isMoney && typeof val === "number" ? (
                          <strong>{formatSom(val)}</strong>
                        ) : (
                          String(val)
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-brand-text/60 py-8 text-center">
            Tanlangan oy uchun ma&apos;lumot topilmadi.
          </p>
        )}
      </div>
    </div>
  );
}
