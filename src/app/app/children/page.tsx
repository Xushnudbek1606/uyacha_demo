import Link from "next/link";
import {
  Calculator,
  UserPlus,
  CreditCard,
  AlertCircle,
  Video,
  VideoOff,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser, getSelectedBranchId } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { CopyTextButton } from "@/components/CopyTextButton";
import {
  formatSom,
  formatMonthUz,
  ALLERGEN_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/lib/format";
import {
  createChildAction,
  generateMonthlyChargesAction,
  recordPaymentAction,
} from "@/app/actions";
import type { ChargeLine } from "@/lib/calculations";

export default async function ChildrenAndPaymentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; groupId?: string; minDebt?: string; month?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("children");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;
  const tab = sp.tab || "all";
  const month = sp.month || "2026-12";
  const groupIdFilter = sp.groupId || "";
  const minDebt = Number(sp.minDebt || 0);
  const branchId = await getSelectedBranchId(user.organizationId);

  const [groups, tariffs, discountTypes, children] = await Promise.all([
    prisma.group.findMany({
      where: {
        organizationId: user.organizationId,
        ...(branchId ? { branchId } : {}),
      },
    }),
    prisma.tariff.findMany({ where: { organizationId: user.organizationId } }),
    prisma.discountType.findMany({ where: { organizationId: user.organizationId } }),
    prisma.child.findMany({
      where: {
        organizationId: user.organizationId,
        ...(branchId ? { branchId } : {}),
        ...(groupIdFilter ? { groupId: groupIdFilter } : {}),
      },
      include: {
        group: true,
        tariff: true,
        discountType: true,
        parents: { include: { parent: true } },
        charges: { where: { month } },
        payments: { where: { month }, orderBy: { createdAt: "desc" } },
      },
      orderBy: { fullName: "asc" },
    }),
  ]);

  const enriched = children.map((child) => {
    const charge = child.charges[0] || null;
    const charged = charge ? charge.totalAmount : 0;
    const paid = child.payments.reduce((s, p) => s + p.amount, 0);
    const debt = Math.max(0, charged - paid);
    const lines: ChargeLine[] = charge ? JSON.parse(charge.linesJson || "[]") : [];
    const allergies: string[] = JSON.parse(child.allergiesJson || "[]");
    return { child, charge, charged, paid, debt, lines, allergies };
  });

  const filteredList =
    tab === "debtors"
      ? enriched.filter((item) => item.debt > 0 && item.debt >= minDebt)
      : enriched;

  const totalChargedAll = enriched.reduce((s, i) => s + i.charged, 0);
  const totalPaidAll = enriched.reduce((s, i) => s + i.paid, 0);
  const totalDebtAll = enriched.reduce((s, i) => s + i.debt, 0);

  return (
    <div className="space-y-6">
      {/* Header & Monthly Charge Generator */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Bolalar, oylik hisob-kitob va to&apos;lovlar
          </h1>
          <p className="text-sm text-brand-text/70">
            {formatMonthUz(month)} • Jami hisoblandi:{" "}
            <strong>{formatSom(totalChargedAll)}</strong> • To&apos;landi:{" "}
            <strong className="text-emerald-700">{formatSom(totalPaidAll)}</strong> •
            Qarz: <strong className="text-red-600">{formatSom(totalDebtAll)}</strong>
          </p>
        </div>

        <form action={generateMonthlyChargesAction}>
          <input type="hidden" name="month" value={month} />
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-brand-primary hover:bg-brand-primaryDark text-white font-bold text-sm shadow-md transition"
          >
            <Calculator className="w-4 h-4 text-brand-yellow" />
            <span>{formatMonthUz(month)} uchun to&apos;lovlarni qayta hisoblash</span>
          </button>
        </form>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-brand-primary/15">
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/app/children?tab=all&month=${month}`}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              tab === "all"
                ? "bg-brand-primary text-white"
                : "bg-brand-bg text-brand-text/80 hover:bg-brand-primary/10"
            }`}
          >
            Barcha tarbiyalanuvchilar ({enriched.length})
          </Link>
          <Link
            href={`/app/children?tab=debtors&month=${month}`}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
              tab === "debtors"
                ? "bg-red-600 text-white"
                : "bg-red-50 text-red-700 hover:bg-red-100"
            }`}
          >
            Qarzdorlar ro&apos;yxati ({enriched.filter((i) => i.debt > 0).length})
          </Link>
          <Link
            href={`/app/children?tab=new&month=${month}`}
            className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition inline-flex items-center gap-1.5 ${
              tab === "new"
                ? "bg-brand-orange text-white"
                : "bg-amber-50 text-amber-900 hover:bg-amber-100"
            }`}
          >
            <UserPlus className="w-4 h-4" />
            <span>Yangi bola qo&apos;shish</span>
          </Link>
        </div>

        {/* Group filter */}
        {tab !== "new" && (
          <form method="GET" action="/app/children" className="flex flex-wrap items-center gap-2 text-xs">
            <input type="hidden" name="tab" value={tab} />
            <input type="hidden" name="month" value={month} />
            <select
              name="groupId"
              defaultValue={groupIdFilter}
              className="px-3 py-2 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
            >
              <option value="">Barcha guruhlar</option>
              {groups.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            {tab === "debtors" && (
              <input
                type="number"
                name="minDebt"
                defaultValue={minDebt || ""}
                placeholder="Min. qarz (so'm)"
                className="w-36 px-3 py-2 rounded-xl border border-brand-primary/20 bg-brand-bg"
              />
            )}
            <button
              type="submit"
              className="px-3.5 py-2 rounded-xl bg-brand-primary text-white font-bold"
            >
              Filtrlash
            </button>
          </form>
        )}
      </div>

      {/* Add New Child + Parent Account Form */}
      {tab === "new" && (
        <form
          action={createChildAction}
          className="bg-white rounded-3xl p-6 sm:p-8 border border-brand-primary/15 shadow-sm space-y-5 max-w-3xl"
        >
          <h2 className="font-heading text-xl font-black">
            Yangi tarbiyalanuvchi va ota-ona portal hisobi
          </h2>
          <div className="grid sm:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block font-bold mb-1">Bolaning F.I.Sh *</label>
              <input
                name="fullName"
                required
                placeholder="Masalan: Aliyev Ulug'bek"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Tug&apos;ilgan sanasi (KK.OO.YYYY)</label>
              <input
                name="birthDate"
                defaultValue="15.05.2021"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              />
            </div>
            <div>
              <label className="block font-bold mb-1">Guruh *</label>
              <select
                name="groupId"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              >
                {groups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.name} ({g.ageRange})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Oylik tarif *</label>
              <select
                name="tariffId"
                required
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              >
                {tariffs.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.name} — {formatSom(t.monthlyAmount)}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Chegirma turi</label>
              <select
                name="discountTypeId"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              >
                <option value="">Chegirmasiz</option>
                {discountTypes.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name} ({d.kind === "PERCENT" ? `${d.value}%` : formatSom(d.value)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-bold mb-1">Izoh</label>
              <input
                name="notes"
                placeholder="Qo'shimcha tibbiy yoki oilaviy eslatma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg/50"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-bold mb-2">Allergiyalar (taomnomada ogohlantirish uchun)</label>
            <div className="flex flex-wrap gap-3 text-xs">
              {Object.entries(ALLERGEN_LABELS).map(([code, label]) => (
                <label key={code} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-brand-bg">
                  <input type="checkbox" name="allergies" value={code} />
                  <span>{label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-brand-bg border border-brand-primary/15 space-y-3">
            <div className="font-bold text-sm text-brand-primary">
              Ota-ona uchun portal akkaunti (vaqtinchalik parol: demo1234)
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <input
                name="parentName"
                placeholder="Ota-ona F.I.Sh (masalan: Aliyeva Barno)"
                className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-white"
              />
              <input
                name="parentPhone"
                placeholder="+998901234567"
                className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-white"
              />
            </div>
          </div>

          <button
            type="submit"
            className="px-6 py-3 rounded-xl bg-brand-primary text-white font-bold text-sm hover:bg-brand-primaryDark transition"
          >
            Saqlash va kartochka ochish
          </button>
        </form>
      )}

      {/* Children & Billing Cards */}
      {tab !== "new" && (
        <div className="space-y-4">
          {filteredList.map(({ child, charged, paid, debt, lines, allergies }) => {
            const reminderText = `Assalomu alaykum! «Quyoshcha» bog'chasi ma'muriyati farzandingiz ${child.fullName} uchun ${formatMonthUz(
              month
            )} oyi bo'yicha ${formatSom(
              debt
            )} to'lov qarzdorligi mavjudligini eslatib o'tadi. To'lov tafsilotlarini Uyacha ota-onalar portalida ko'rishingiz mumkin. Rahmat!`;

            return (
              <div
                key={child.id}
                className="bg-white rounded-3xl p-5 sm:p-6 border border-brand-primary/15 shadow-sm grid lg:grid-cols-12 gap-5 items-start"
              >
                {/* Child Profile Info */}
                <div className="lg:col-span-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-heading text-lg font-black text-brand-text">
                      {child.fullName}
                    </h3>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-brand-primary/10 text-brand-primary">
                      {child.group.name}
                    </span>
                  </div>
                  <div className="text-xs text-brand-text/65">
                    Tug&apos;ilgan: {child.birthDate} • Qabul: {child.enrolledDate}
                  </div>

                  {child.parents.length > 0 && (
                    <div className="text-xs text-brand-text/80">
                      Ota-ona:{" "}
                      {child.parents
                        .map((p) => `${p.parent.name} (${p.parent.phone})`)
                        .join(", ")}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    {allergies.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 text-[11px] font-bold"
                      >
                        <AlertCircle className="w-3 h-3" />
                        Allergiya: {ALLERGEN_LABELS[a] || a}
                      </span>
                    ))}

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold ${
                        child.videoConsent
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-100 text-amber-900"
                      }`}
                    >
                      {child.videoConsent ? (
                        <>
                          <Video className="w-3 h-3" /> Video rozilik bor
                        </>
                      ) : (
                        <>
                          <VideoOff className="w-3 h-3" /> Video rozilik yo&apos;q
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Monthly Charge Explained Breakdown */}
                <div className="lg:col-span-4 bg-brand-bg/70 rounded-2xl p-4 space-y-1.5 text-xs">
                  <div className="font-bold text-brand-primary mb-1">
                    {formatMonthUz(month)} hisob-kitob tafsiloti:
                  </div>
                  {lines.map((line, i) => (
                    <div key={i} className="flex items-center justify-between gap-2">
                      <span className="text-brand-text/80">{line.label}</span>
                      <span
                        className={`font-bold whitespace-nowrap ${
                          line.amount < 0 ? "text-emerald-700" : "text-brand-text"
                        }`}
                      >
                        {line.amount > 0 ? `+${formatSom(line.amount)}` : formatSom(line.amount)}
                      </span>
                    </div>
                  ))}
                  <div className="pt-2 mt-2 border-t border-brand-primary/15 flex items-center justify-between text-sm font-black">
                    <span>Jami hisoblandi:</span>
                    <span>{formatSom(charged)}</span>
                  </div>
                </div>

                {/* Payments, Balance & Quick Payment Form */}
                <div className="lg:col-span-4 space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-2xl bg-brand-bg">
                    <div>
                      <div className="text-[11px] text-brand-text/65">To&apos;landi</div>
                      <div className="font-bold text-sm text-emerald-700">
                        {formatSom(paid)}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-[11px] text-brand-text/65">Qolgan qarz</div>
                      <div
                        className={`font-heading text-lg font-black ${
                          debt > 0 ? "text-red-600" : "text-emerald-700"
                        }`}
                      >
                        {debt > 0 ? formatSom(debt) : "To'langan ✓"}
                      </div>
                    </div>
                  </div>

                  {debt > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CopyTextButton text={reminderText} />
                    </div>
                  )}

                  {/* Quick Record Payment */}
                  <form action={recordPaymentAction} className="flex flex-wrap gap-1.5 text-xs">
                    <input type="hidden" name="childId" value={child.id} />
                    <input type="hidden" name="month" value={month} />
                    <input
                      type="number"
                      name="amount"
                      required
                      defaultValue={debt > 0 ? debt : 500000}
                      min={1000}
                      step={1000}
                      className="w-28 px-2.5 py-2 rounded-xl border border-brand-primary/20 bg-white font-bold"
                    />
                    <select
                      name="method"
                      className="px-2.5 py-2 rounded-xl border border-brand-primary/20 bg-white font-semibold"
                    >
                      {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v.split(" ")[0]}
                        </option>
                      ))}
                    </select>
                    <button
                      type="submit"
                      className="flex-1 inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold transition"
                    >
                      <CreditCard className="w-3.5 h-3.5" />
                      <span>To&apos;lov kiritish</span>
                    </button>
                  </form>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
