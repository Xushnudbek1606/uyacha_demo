import {
  Wallet,
  Landmark,
  RotateCcw,
  History,
  PlusCircle,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser, getSelectedBranchId } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import {
  formatSom,
  formatDateUz,
  formatDateTimeUz,
  EXPENSE_CATEGORY_LABELS,
} from "@/lib/format";
import { createFinanceTxAction, reverseFinanceTxAction } from "@/app/actions";

export default async function CashAndExpensesPage() {
  const { user, allowed } = await requireStaffUser("finance");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const branchId = await getSelectedBranchId(user.organizationId);

  const [transactions, auditLogs] = await Promise.all([
    prisma.financeTransaction.findMany({
      where: {
        organizationId: user.organizationId,
        ...(branchId ? { branchId } : {}),
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 40,
    }),
    prisma.auditLog.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { createdAt: "desc" },
      take: 20,
    }),
  ]);

  const allOrgTx = await prisma.financeTransaction.findMany({
    where: {
      organizationId: user.organizationId,
      ...(branchId ? { branchId } : {}),
    },
  });

  const cashBalance = allOrgTx
    .filter((t) => t.method === "CASH")
    .reduce((s, t) => (t.type === "INCOME" ? s + t.amount : s - t.amount), 0);

  const bankBalance = allOrgTx
    .filter((t) => t.method === "BANK")
    .reduce((s, t) => (t.type === "INCOME" ? s + t.amount : s - t.amount), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
          Kassa, Xarajatlar va Audit jurnali
        </h1>
        <p className="text-sm text-brand-text/70">
          Moliyaviy yozuvlar hech qachon bazadan o&apos;chirilmaydi — xatolar faqat teskari storno (reversal) yozuvi bilan tuzatiladi.
        </p>
      </div>

      {/* Separate Cash & Bank Balances */}
      <div className="grid sm:grid-cols-2 gap-4">
        <div className="p-6 rounded-3xl bg-white border border-brand-primary/15 shadow-sm flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-brand-text/60">
              Naqd pul kassasi
            </span>
            <div className="font-heading text-3xl font-black text-brand-text mt-1">
              {formatSom(cashBalance)}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-brand-yellow/50 text-brand-text flex items-center justify-center">
            <Wallet className="w-6 h-6" />
          </div>
        </div>

        <div className="p-6 rounded-3xl bg-brand-primary text-white shadow-md flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase text-white/75">
              Bank hisob raqami (Terminal / Click / Payme)
            </span>
            <div className="font-heading text-3xl font-black text-brand-yellow mt-1">
              {formatSom(bankBalance)}
            </div>
          </div>
          <div className="w-12 h-12 rounded-2xl bg-white/15 text-brand-yellow flex items-center justify-center">
            <Landmark className="w-6 h-6" />
          </div>
        </div>
      </div>

      {/* New Transaction Form */}
      <form
        action={createFinanceTxAction}
        className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
      >
        <div className="font-heading text-lg font-black flex items-center gap-2">
          <PlusCircle className="w-5 h-5 text-brand-primary" />
          <span>Yangi kirim yoki xarajat kiritish</span>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-6 gap-3 text-sm">
          <select
            name="type"
            defaultValue="EXPENSE"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
          >
            <option value="EXPENSE">Chiqim (Xarajat)</option>
            <option value="INCOME">Kirim (Tushum)</option>
          </select>

          <select
            name="category"
            defaultValue="KOMMUNAL"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
          >
            {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>

          <input
            type="number"
            name="amount"
            required
            min={1000}
            step={1000}
            placeholder="Summa (so'm)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
          />

          <select
            name="method"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
          >
            <option value="CASH">Naqd kassa</option>
            <option value="BANK">Bank hisobi</option>
          </select>

          <input
            name="comment"
            required
            placeholder="Izoh (masalan: Suv filtr almashtirish)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />

          <button
            type="submit"
            className="px-4 py-2.5 rounded-xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold transition"
          >
            Saqlash
          </button>
        </div>
      </form>

      {/* Ledger & Audit Log */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
          <h2 className="font-heading text-xl font-black mb-4">
            So&apos;nggi pul harakatlari
          </h2>
          <table className="w-full text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-brand-bg text-brand-text/60">
                <th className="py-2.5 pr-3">Sana</th>
                <th className="py-2.5 pr-3">Toifa va izoh</th>
                <th className="py-2.5 pr-3">Usul</th>
                <th className="py-2.5 pr-3 text-right">Summa</th>
                <th className="py-2.5 text-right">Amal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-bg">
              {transactions.map((tx) => (
                <tr key={tx.id} className={tx.isReversal ? "bg-amber-50/50" : ""}>
                  <td className="py-3 pr-3 whitespace-nowrap font-medium">
                    {formatDateUz(tx.date)}
                  </td>
                  <td className="py-3 pr-3">
                    <div className="font-bold text-brand-text">
                      {EXPENSE_CATEGORY_LABELS[tx.category] || tx.category}
                    </div>
                    <div className="text-xs text-brand-text/65">
                      {tx.comment} • {tx.createdByName}
                    </div>
                  </td>
                  <td className="py-3 pr-3">
                    <span className="px-2 py-0.5 rounded-md bg-brand-bg text-xs font-semibold">
                      {tx.method === "CASH" ? "Naqd" : "Bank"}
                    </span>
                  </td>
                  <td
                    className={`py-3 pr-3 text-right font-bold whitespace-nowrap ${
                      tx.type === "INCOME" ? "text-emerald-700" : "text-red-600"
                    }`}
                  >
                    {tx.type === "INCOME" ? "+" : "−"}
                    {formatSom(tx.amount)}
                  </td>
                  <td className="py-3 text-right">
                    {!tx.isReversal ? (
                      <form action={reverseFinanceTxAction}>
                        <input type="hidden" name="txId" value={tx.id} />
                        <button
                          type="submit"
                          title="Yozuvni o'chirmasdan teskari storno bilan bekor qilish"
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-bg hover:bg-red-50 text-brand-text/75 hover:text-red-600 text-xs font-semibold transition"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Storno</span>
                        </button>
                      </form>
                    ) : (
                      <span className="text-[11px] font-bold text-amber-800">
                        Storno yozuvi
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Audit Log */}
        <div className="lg:col-span-4 bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-3">
          <h2 className="font-heading text-xl font-black flex items-center gap-2">
            <History className="w-5 h-5 text-brand-primary" />
            <span>Audit jurnali</span>
          </h2>
          <p className="text-xs text-brand-text/65">
            Moliya, davomat va ombordagi har bir o&apos;zgarish muallifi bilan muhrlanadi:
          </p>
          <div className="space-y-2.5 max-h-[540px] overflow-y-auto pr-1">
            {auditLogs.map((log) => (
              <div
                key={log.id}
                className="p-3 rounded-2xl bg-brand-bg border border-brand-primary/10 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="px-2 py-0.5 rounded bg-brand-primary/10 text-brand-primary font-bold text-[10px]">
                    {log.module}
                  </span>
                  <span className="text-[10px] text-brand-text/55">
                    {formatDateTimeUz(log.createdAt)}
                  </span>
                </div>
                <div className="font-bold text-brand-text">{log.action}</div>
                <div className="text-brand-text/75">{log.details}</div>
                <div className="text-[11px] font-semibold text-brand-primary">
                  Mas&apos;ul: {log.actorName}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
