import Link from "next/link";
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Landmark,
  AlertTriangle,
  Utensils,
  Users,
  BellRing,
  MessageSquare,
  ArrowUpRight,
} from "lucide-react";
import { prisma } from "@/lib/db";
import {
  requireStaffUser,
  getSelectedBranchId,
  canSeeSalaries,
  getDefaultRouteForRole,
} from "@/lib/auth";
import { redirect } from "next/navigation";
import {
  formatSom,
  formatMonthUz,
  formatDateUz,
} from "@/lib/format";
import { calculateEstimatedTax } from "@/lib/calculations";

export default async function OwnerDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("dashboard");
  if (!allowed) {
    redirect(getDefaultRouteForRole(user.role));
  }

  const sp = await searchParams;
  const selectedMonth = sp.month || "2026-12";
  const branchId = await getSelectedBranchId(user.organizationId);
  const org = user.organization;
  const showSalaries = canSeeSalaries(user.role);

  const txWhere = {
    organizationId: user.organizationId,
    ...(branchId ? { branchId } : {}),
  };

  const allTransactions = await prisma.financeTransaction.findMany({
    where: txWhere,
  });

  // Month Income & Expense
  const monthTx = allTransactions.filter((t) => t.date.startsWith(selectedMonth));
  const monthIncome = monthTx
    .filter((t) => t.type === "INCOME")
    .reduce((s, t) => s + t.amount, 0);
  const monthExpense = monthTx
    .filter((t) => t.type === "EXPENSE")
    .reduce((s, t) => s + t.amount, 0);

  const taxEst = calculateEstimatedTax({
    taxRegime: org.taxRegime,
    turnoverTaxRate: org.turnoverTaxRate,
    vatRate: org.vatRate,
    profitTaxRate: org.profitTaxRate,
    totalIncome: monthIncome,
    totalExpense: monthExpense,
  });

  const netProfitAfterTax =
    monthIncome - monthExpense - taxEst.totalEstimatedTax;

  // Overall Cash & Bank balances
  const cashBalance = allTransactions
    .filter((t) => t.method === "CASH")
    .reduce((s, t) => (t.type === "INCOME" ? s + t.amount : s - t.amount), 0);
  const bankBalance = allTransactions
    .filter((t) => t.method === "BANK")
    .reduce((s, t) => (t.type === "INCOME" ? s + t.amount : s - t.amount), 0);

  // Debt & Debtors
  const childrenWithBilling = await prisma.child.findMany({
    where: {
      organizationId: user.organizationId,
      status: "ACTIVE",
      ...(branchId ? { branchId } : {}),
    },
    include: {
      charges: { where: { month: selectedMonth } },
      payments: { where: { month: selectedMonth } },
    },
  });

  let totalDebt = 0;
  let debtorsCount = 0;
  for (const ch of childrenWithBilling) {
    const charged = ch.charges.reduce((s, c) => s + c.totalAmount, 0);
    const paid = ch.payments.reduce((s, p) => s + p.amount, 0);
    const debt = Math.max(0, charged - paid);
    if (debt > 0) {
      totalDebt += debt;
      debtorsCount += 1;
    }
  }

  // Daily Food Cost per Child
  const mealMovements = await prisma.foodMovement.findMany({
    where: {
      organizationId: user.organizationId,
      type: "OUT",
      reason: "DAILY_MEALS",
      date: { startsWith: selectedMonth },
    },
  });
  const totalMealCost = mealMovements.reduce((s, m) => s + m.totalCost, 0);
  const presentAttendanceCount = await prisma.childAttendance.count({
    where: {
      organizationId: user.organizationId,
      date: { startsWith: selectedMonth },
      status: { in: ["PRESENT", "LATE"] },
    },
  });
  const foodCostPerChildDay =
    presentAttendanceCount > 0
      ? Math.round(totalMealCost / Math.max(1, mealMovements.length > 0 ? 22 : presentAttendanceCount))
      : 19450;

  // Payroll total
  const payrollRun = await prisma.payrollRun.findFirst({
    where: { organizationId: user.organizationId, month: selectedMonth },
    include: { items: true },
  });
  const payrollTotal = payrollRun
    ? payrollRun.items.reduce((s, i) => s + i.gross + i.socialTax, 0)
    : 0;

  // Inventory alerts (Low stock & Expiring batches)
  const foodItems = await prisma.foodItem.findMany({
    where: { organizationId: user.organizationId },
    include: { batches: { where: { remainingQty: { gt: 0 } } } },
  });

  const lowStockItems = foodItems.filter((item) => {
    const rem = item.batches.reduce((s, b) => s + b.remainingQty, 0);
    return rem < item.minLevel;
  });

  const todayDate = new Date("2026-12-19");
  const alertCutoff = new Date(todayDate);
  alertCutoff.setDate(alertCutoff.getDate() + org.expiryAlertDays);

  const expiringBatches = foodItems.flatMap((item) =>
    item.batches
      .filter((b) => new Date(b.expiryDate) <= alertCutoff)
      .map((b) => ({ itemName: item.name, unit: item.unit, ...b }))
  );

  // Pending absence reports & Unread chats
  const pendingAbsences = await prisma.absenceNotice.count({
    where: { organizationId: user.organizationId, status: "PENDING" },
  });
  const unreadChats = await prisma.chatMessage.count({
    where: { organizationId: user.organizationId, isReadByStaff: false },
  });

  // 6-Month Bar Chart Data
  const chartMonths = [
    "2026-07",
    "2026-08",
    "2026-09",
    "2026-10",
    "2026-11",
    "2026-12",
  ];
  const chartSeries = chartMonths.map((ym) => {
    const inc = allTransactions
      .filter((t) => t.date.startsWith(ym) && t.type === "INCOME")
      .reduce((s, t) => s + t.amount, 0);
    const exp = allTransactions
      .filter((t) => t.date.startsWith(ym) && t.type === "EXPENSE")
      .reduce((s, t) => s + t.amount, 0);
    return { ym, label: formatMonthUz(ym).split(" ")[0], inc, exp };
  });
  const maxBarValue = Math.max(
    1,
    ...chartSeries.flatMap((s) => [s.inc, s.exp])
  );

  return (
    <div className="space-y-6">
      {/* Top Header & Month Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-extrabold uppercase tracking-wider text-brand-orange">
            KUNLIK MOLIYAVIY NAZORAT
          </span>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            {formatMonthUz(selectedMonth)} — Boshqaruv paneli
          </h1>
        </div>

        <div className="flex items-center gap-1.5 bg-white p-1.5 rounded-2xl border border-brand-primary/15 shadow-sm">
          {["2026-10", "2026-11", "2026-12"].map((m) => (
            <Link
              key={m}
              href={`/app?month=${m}`}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition ${
                selectedMonth === m
                  ? "bg-brand-primary text-white"
                  : "text-brand-text/75 hover:bg-brand-bg"
              }`}
            >
              {formatMonthUz(m)}
            </Link>
          ))}
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* Net Profit after Tax */}
        <div className="p-5 rounded-3xl bg-brand-primary text-white shadow-md">
          <div className="flex items-center justify-between text-xs text-white/80 font-semibold">
            <span>Sof foyda (soliqdan keyin)</span>
            <TrendingUp className="w-4 h-4 text-brand-yellow" />
          </div>
          <div className="font-heading text-2xl sm:text-3xl font-black text-brand-yellow mt-2">
            {formatSom(netProfitAfterTax)}
          </div>
          <div className="text-[11px] text-white/75 mt-2">
            Taxminiy soliq ({taxEst.regimeLabel.split(" ")[0]}):{" "}
            {formatSom(taxEst.totalEstimatedTax)}
          </div>
        </div>

        {/* Income vs Expenses */}
        <div className="p-5 rounded-3xl bg-white border border-brand-primary/15 shadow-sm">
          <div className="flex items-center justify-between text-xs text-brand-text/65 font-semibold">
            <span>Oylik tushum va xarajat</span>
            <TrendingDown className="w-4 h-4 text-brand-orange" />
          </div>
          <div className="font-heading text-xl font-black text-emerald-700 mt-2">
            +{formatSom(monthIncome)}
          </div>
          <div className="text-xs font-bold text-red-600 mt-1">
            −{formatSom(monthExpense)} xarajat
          </div>
        </div>

        {/* Cash & Bank Balances */}
        <div className="p-5 rounded-3xl bg-white border border-brand-primary/15 shadow-sm">
          <div className="flex items-center justify-between text-xs text-brand-text/65 font-semibold">
            <span>Kassa va Bank qoldig&apos;i</span>
            <Landmark className="w-4 h-4 text-brand-primary" />
          </div>
          <div className="mt-2 space-y-1">
            <div className="flex items-center justify-between text-sm">
              <span className="text-brand-text/70 flex items-center gap-1.5">
                <Wallet className="w-3.5 h-3.5 text-brand-amber" /> Naqd kassa:
              </span>
              <span className="font-bold">{formatSom(cashBalance)}</span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-brand-text/70 flex items-center gap-1.5">
                <Landmark className="w-3.5 h-3.5 text-brand-primary" /> Bank hisobi:
              </span>
              <span className="font-bold">{formatSom(bankBalance)}</span>
            </div>
          </div>
        </div>

        {/* Debt & Debtors */}
        <Link
          href="/app/children?tab=debtors"
          className="p-5 rounded-3xl bg-white border border-red-200 hover:border-red-400 shadow-sm transition group"
        >
          <div className="flex items-center justify-between text-xs text-red-700 font-bold">
            <span>Ota-onalar qarzdorligi</span>
            <ArrowUpRight className="w-4 h-4 group-hover:translate-x-0.5 transition" />
          </div>
          <div className="font-heading text-2xl font-black text-red-600 mt-2">
            {formatSom(totalDebt)}
          </div>
          <div className="text-xs text-brand-text/70 mt-2">
            Qarzdorlar soni: <strong>{debtorsCount} nafar bola</strong>
          </div>
        </Link>
      </div>

      {/* Secondary KPIs: Food Cost per Child, Payroll, Pending Absences, Unread Chats */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Link
          href="/app/inventory"
          className="p-4 rounded-2xl bg-white border border-brand-primary/10 flex items-center gap-3.5 hover:shadow-sm transition"
        >
          <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-brand-text/65">1 bolaga kunlik ovqat</div>
            <div className="font-heading text-lg font-black">
              {formatSom(foodCostPerChildDay)}
            </div>
          </div>
        </Link>

        {showSalaries && (
          <Link
            href="/app/staff"
            className="p-4 rounded-2xl bg-white border border-brand-primary/10 flex items-center gap-3.5 hover:shadow-sm transition"
          >
            <div className="w-11 h-11 rounded-xl bg-brand-primary/10 text-brand-primary flex items-center justify-center shrink-0">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs text-brand-text/65">Ish haqi fondi (+soliq)</div>
              <div className="font-heading text-lg font-black">
                {formatSom(payrollTotal)}
              </div>
            </div>
          </Link>
        )}

        <Link
          href="/app/attendance"
          className="p-4 rounded-2xl bg-white border border-brand-primary/10 flex items-center gap-3.5 hover:shadow-sm transition"
        >
          <div className="w-11 h-11 rounded-xl bg-orange-100 text-brand-orange flex items-center justify-center shrink-0">
            <BellRing className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-brand-text/65">Kutilayotgan sababli xabar</div>
            <div className="font-heading text-lg font-black">
              {pendingAbsences} ta so&apos;rov
            </div>
          </div>
        </Link>

        <Link
          href="/app/chat"
          className="p-4 rounded-2xl bg-white border border-brand-primary/10 flex items-center gap-3.5 hover:shadow-sm transition"
        >
          <div className="w-11 h-11 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
            <MessageSquare className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-brand-text/65">Ota-onalar chati</div>
            <div className="font-heading text-lg font-black">
              {unreadChats} ta yangi xabar
            </div>
          </div>
        </Link>
      </div>

      {/* 6-Month Bar Chart + Inventory Alerts */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-heading text-xl font-black">
                6 oylik Tushum va Xarajatlar dinamikasi
              </h2>
              <p className="text-xs text-brand-text/65">
                Iyul 2026 – Dekabr 2026 (so&apos;mda)
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs font-bold">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-brand-primary inline-block" />
                Tushum
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-sm bg-brand-orange inline-block" />
                Xarajat
              </span>
            </div>
          </div>

          <div className="grid grid-cols-6 gap-3 items-end h-56 pt-6 border-b border-brand-bg">
            {chartSeries.map((col) => {
              const incPct = Math.max(8, Math.round((col.inc / maxBarValue) * 100));
              const expPct = Math.max(8, Math.round((col.exp / maxBarValue) * 100));
              return (
                <div key={col.ym} className="flex flex-col items-center h-full justify-end">
                  <div className="w-full flex items-end justify-center gap-1.5 h-44">
                    <div
                      title={`Tushum: ${formatSom(col.inc)}`}
                      style={{ height: `${incPct}%` }}
                      className="w-4 sm:w-6 rounded-t-lg bg-brand-primary hover:opacity-90 transition"
                    />
                    <div
                      title={`Xarajat: ${formatSom(col.exp)}`}
                      style={{ height: `${expPct}%` }}
                      className="w-4 sm:w-6 rounded-t-lg bg-brand-orange hover:opacity-90 transition"
                    />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="grid grid-cols-6 gap-3 pt-2.5 text-center">
            {chartSeries.map((col) => (
              <div key={col.ym}>
                <div className="text-xs font-extrabold text-brand-text">{col.label}</div>
                <div className="text-[10px] text-emerald-700 font-semibold">
                  +{Math.round(col.inc / 1000000)}m
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Low-stock & Expiry Alerts */}
        <div className="lg:col-span-5 bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-heading text-xl font-black flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-brand-orange" />
              <span>Ombor ogohlantirishlari</span>
            </h2>
            <Link
              href="/app/inventory"
              className="text-xs font-bold text-brand-primary hover:underline"
            >
              Omborga o&apos;tish →
            </Link>
          </div>

          <div className="space-y-2.5">
            {lowStockItems.map((item) => {
              const rem = item.batches.reduce((s, b) => s + b.remainingQty, 0);
              return (
                <div
                  key={item.id}
                  className="p-3.5 rounded-2xl bg-amber-50 border border-amber-200 flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-amber-950 block">{item.name}</span>
                    <span className="text-amber-800">
                      Me&apos;yor: kamida {item.minLevel} {item.unit}
                    </span>
                  </div>
                  <span className="px-2.5 py-1 rounded-lg bg-amber-200/80 text-amber-950 font-extrabold">
                    Qoldi: {rem} {item.unit}
                  </span>
                </div>
              );
            })}

            {expiringBatches.map((b) => (
              <div
                key={b.id}
                className="p-3.5 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-between text-xs"
              >
                <div>
                  <span className="font-bold text-red-950 block">
                    Muddati yaqin: {b.itemName}
                  </span>
                  <span className="text-red-700">
                    Partiya: {b.remainingQty} {b.unit} ({b.supplier})
                  </span>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-red-200/70 text-red-950 font-extrabold">
                  {formatDateUz(b.expiryDate)} gacha
                </span>
              </div>
            ))}

            {lowStockItems.length === 0 && expiringBatches.length === 0 && (
              <p className="text-sm text-brand-text/60 py-6 text-center">
                Barcha oziq-ovqat zaxiralari yetarli va yaroqli.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
