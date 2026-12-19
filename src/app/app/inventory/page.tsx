import Link from "next/link";
import {
  PackagePlus,
  PackageMinus,
  AlertTriangle,
  Utensils,
  ClipboardCheck,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import {
  formatSom,
  formatDateUz,
  CONDITION_LABELS,
} from "@/lib/format";
import {
  foodStockInAction,
  foodStockOutAction,
  updateAssetCountAction,
} from "@/app/actions";

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("inventory");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;
  const isCook = user.role === "COOK";
  const tab = isCook ? "food" : sp.tab || "food";
  const org = user.organization;

  const [foodItems, recentMovements, assets, todayPresentCount] =
    await Promise.all([
      prisma.foodItem.findMany({
        where: { organizationId: user.organizationId },
        include: {
          batches: {
            where: { remainingQty: { gt: 0 } },
            orderBy: { dateIn: "asc" },
          },
        },
        orderBy: { name: "asc" },
      }),
      prisma.foodMovement.findMany({
        where: { organizationId: user.organizationId },
        include: { foodItem: true },
        orderBy: { createdAt: "desc" },
        take: 15,
      }),
      prisma.assetItem.findMany({
        where: { organizationId: user.organizationId },
        orderBy: { roomOrGroup: "asc" },
      }),
      prisma.childAttendance.count({
        where: {
          organizationId: user.organizationId,
          date: "2026-12-19",
          status: { in: ["PRESENT", "LATE"] },
        },
      }),
    ]);

  // Calculate today's meal food cost per present child
  const todayMealCost = recentMovements
    .filter((m) => m.type === "OUT" && m.reason === "DAILY_MEALS" && m.date === "2026-12-19")
    .reduce((s, m) => s + m.totalCost, 0);

  const dailyCostPerChild =
    todayPresentCount > 0 ? Math.round(todayMealCost / todayPresentCount) : 0;

  const alertCutoff = new Date("2026-12-19");
  alertCutoff.setDate(alertCutoff.getDate() + org.expiryAlertDays);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Ombor va Oshxona hisobi (FIFO)
          </h1>
          <p className="text-sm text-brand-text/70">
            Har bir mahsulot partiyasi kirgan sanasi bo&apos;yicha FIFO tartibida sarflanadi va bola boshiga kunlik tannarx chiqariladi.
          </p>
        </div>

        {!isCook && (
          <div className="flex gap-2 bg-white p-1.5 rounded-2xl border border-brand-primary/15">
            <Link
              href="/app/inventory?tab=food"
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                tab === "food"
                  ? "bg-brand-primary text-white"
                  : "text-brand-text/75 hover:bg-brand-bg"
              }`}
            >
              A) Oziq-ovqat (FIFO)
            </Link>
            <Link
              href="/app/inventory?tab=assets"
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition ${
                tab === "assets"
                  ? "bg-brand-primary text-white"
                  : "text-brand-text/75 hover:bg-brand-bg"
              }`}
            >
              B) Jihozlar va buyumlar ({assets.length})
            </Link>
          </div>
        )}
      </div>

      {/* FOOD INVENTORY */}
      {tab === "food" && (
        <>
          {/* Daily Food Cost per Child KPI */}
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="p-5 rounded-3xl bg-brand-primary text-white">
              <div className="text-xs text-white/75 flex items-center gap-1.5">
                <Utensils className="w-4 h-4 text-brand-yellow" />
                <span>Bugungi 1 bolaga ovqat tannarxi</span>
              </div>
              <div className="font-heading text-2xl sm:text-3xl font-black text-brand-yellow mt-1">
                {formatSom(dailyCostPerChild)}
              </div>
              <div className="text-[11px] text-white/75 mt-1">
                Bugungi oshxona sarfi ({formatSom(todayMealCost)}) ÷ {todayPresentCount} nafar kelgan bola
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-brand-primary/15">
              <div className="text-xs text-brand-text/65">Oylik o&apos;rtacha (1 bolaga/kun)</div>
              <div className="font-heading text-2xl font-black mt-1">
                19 450 so&apos;m
              </div>
              <div className="text-xs text-emerald-700 font-semibold mt-1">
                Rejadagi me&apos;yor (22 000 so&apos;m) ichida ✓
              </div>
            </div>

            <div className="p-5 rounded-3xl bg-white border border-brand-primary/15">
              <div className="text-xs text-brand-text/65">Yaroqlilik ogohlantirishi</div>
              <div className="font-heading text-2xl font-black text-brand-orange mt-1">
                {org.expiryAlertDays} kun oldin
              </div>
              <div className="text-xs text-brand-text/65 mt-1">
                Sozlamalar orqali o&apos;zgartiriladi
              </div>
            </div>
          </div>

          {/* Stock-In & Stock-Out Mobile-Friendly Forms */}
          <div className="grid lg:grid-cols-2 gap-6">
            {/* Stock-In (Hidden for Cook) */}
            {!isCook && (
              <form
                action={foodStockInAction}
                className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
              >
                <div className="font-heading text-lg font-black flex items-center gap-2 text-emerald-800">
                  <PackagePlus className="w-5 h-5" />
                  <span>Omborga kirim qilish (Avtomatik xarajat yaratadi)</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <select
                    name="foodItemId"
                    required
                    className="sm:col-span-2 px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
                  >
                    {foodItems.map((fi) => (
                      <option key={fi.id} value={fi.id}>
                        {fi.name} ({fi.unit})
                      </option>
                    ))}
                  </select>
                  <input
                    type="number"
                    step="0.1"
                    min="0.1"
                    name="quantity"
                    required
                    placeholder="Miqdori (kg/l/dona)"
                    className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
                  />
                  <input
                    type="number"
                    step="100"
                    min="100"
                    name="unitPrice"
                    required
                    placeholder="1 birlik narxi (so'm)"
                    className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
                  />
                  <input
                    name="supplier"
                    placeholder="Ta'minotchi nomi"
                    defaultValue="Halol Ta'minot MChJ"
                    className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg"
                  />
                  <input
                    type="date"
                    name="expiryDate"
                    defaultValue="2027-01-25"
                    className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg"
                  />
                </div>
                <button
                  type="submit"
                  className="w-full py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm transition"
                >
                  Kirim qilish va kassadan chiqim yozish
                </button>
              </form>
            )}

            {/* Stock-Out (Available to Cook, Storekeeper, Director) */}
            <form
              action={foodStockOutAction}
              className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
            >
              <div className="font-heading text-lg font-black flex items-center gap-2 text-brand-orange">
                <PackageMinus className="w-5 h-5" />
                <span>Oshxonaga mahsulot chiqimi (FIFO hisobida)</span>
              </div>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <select
                  name="foodItemId"
                  required
                  className="sm:col-span-2 px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
                >
                  {foodItems.map((fi) => {
                    const rem = fi.batches.reduce((s, b) => s + b.remainingQty, 0);
                    return (
                      <option key={fi.id} value={fi.id}>
                        {fi.name} — Qoldiq: {rem} {fi.unit}
                      </option>
                    );
                  })}
                </select>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  name="quantity"
                  required
                  placeholder="Sarflangan miqdor"
                  className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-bold"
                />
                <select
                  name="reason"
                  className="px-3.5 py-3 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
                >
                  <option value="DAILY_MEALS">Kunlik taom pishirish</option>
                  <option value="SPOILED">Yaroqsiz / Buzilgan</option>
                  <option value="OTHER">Boshqa sabab</option>
                </select>
              </div>
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-brand-orange hover:bg-[#d6732c] text-white font-bold text-sm transition"
              >
                Ombordan chiqim qilish (FIFO)
              </button>
            </form>
          </div>

          {/* Current Stock & FIFO Batches Table */}
          <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
            <h2 className="font-heading text-xl font-black mb-4">
              Oziq-ovqat qoldiqlari va FIFO partiyalari
            </h2>
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-brand-bg text-brand-text/60">
                  <th className="py-2.5 pr-3">Mahsulot</th>
                  <th className="py-2.5 pr-3">Jami qoldiq</th>
                  <th className="py-2.5 pr-3">Min. me&apos;yor</th>
                  <th className="py-2.5 pr-3">FIFO Partiyalar (Narx va yaroqlilik)</th>
                  <th className="py-2.5 text-right">Jami qiymat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-brand-bg">
                {foodItems.map((item) => {
                  const totalRem = Number(
                    item.batches.reduce((s, b) => s + b.remainingQty, 0).toFixed(2)
                  );
                  const totalValue = item.batches.reduce(
                    (s, b) => s + Math.round(b.remainingQty * b.unitPrice),
                    0
                  );
                  const isLow = totalRem < item.minLevel;

                  return (
                    <tr key={item.id}>
                      <td className="py-3 pr-3 font-bold">
                        {item.name}
                        <div className="text-xs font-normal text-brand-text/60">
                          {item.category}
                        </div>
                      </td>
                      <td className="py-3 pr-3">
                        <span
                          className={`px-2.5 py-1 rounded-lg font-extrabold text-xs ${
                            isLow
                              ? "bg-amber-100 text-amber-950 border border-amber-300"
                              : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          {totalRem} {item.unit}
                          {isLow && " (Kam!)"}
                        </span>
                      </td>
                      <td className="py-3 pr-3 text-brand-text/70">
                        {item.minLevel} {item.unit}
                      </td>
                      <td className="py-3 pr-3 space-y-1">
                        {item.batches.map((b) => {
                          const expSoon = new Date(b.expiryDate) <= alertCutoff;
                          return (
                            <div
                              key={b.id}
                              className="flex flex-wrap items-center gap-2 text-xs"
                            >
                              <span className="px-2 py-0.5 rounded bg-brand-bg font-semibold">
                                {b.remainingQty} {item.unit} × {formatSom(b.unitPrice)}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 font-semibold ${
                                  expSoon ? "text-red-600" : "text-brand-text/65"
                                }`}
                              >
                                {expSoon && <AlertTriangle className="w-3 h-3" />}
                                Muddati: {formatDateUz(b.expiryDate)}
                              </span>
                            </div>
                          );
                        })}
                      </td>
                      <td className="py-3 text-right font-bold whitespace-nowrap">
                        {formatSom(totalValue)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}

      {/* ASSETS & SUPPLIES INVENTORY SHEET */}
      {tab === "assets" && !isCook && (
        <div className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4">
          <div className="flex items-center gap-2">
            <ClipboardCheck className="w-6 h-6 text-brand-primary" />
            <div>
              <h2 className="font-heading text-xl font-black">
                Jihozlar va buyumlar inventarizatsiya varaqasi
              </h2>
              <p className="text-xs text-brand-text/65">
                Guruhlar kesimida kutilgan soni va haqiqiy sanalgan soni hamda tafovutlar:
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {assets.map((asset) => {
              const diff = asset.countedQty - asset.expectedQty;
              return (
                <form
                  key={asset.id}
                  action={updateAssetCountAction}
                  className="p-4 rounded-2xl bg-brand-bg/60 border border-brand-primary/10 grid md:grid-cols-12 gap-3 items-center text-xs sm:text-sm"
                >
                  <input type="hidden" name="assetId" value={asset.id} />
                  <div className="md:col-span-4">
                    <div className="font-bold text-brand-text">{asset.name}</div>
                    <div className="text-xs text-brand-primary font-semibold">
                      {asset.roomOrGroup}
                    </div>
                  </div>

                  <div className="md:col-span-2 text-xs">
                    Kutilgan: <strong>{asset.expectedQty} dona</strong>
                    <div
                      className={`font-bold ${
                        diff < 0 ? "text-red-600" : "text-emerald-700"
                      }`}
                    >
                      Farq: {diff === 0 ? "0 (To'g'ri)" : `${diff} dona`}
                    </div>
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] text-brand-text/60">
                      Sanalgan soni
                    </label>
                    <input
                      type="number"
                      name="countedQty"
                      defaultValue={asset.countedQty}
                      min={0}
                      className="w-24 px-2.5 py-1.5 rounded-xl border border-brand-primary/20 bg-white font-bold"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-[10px] text-brand-text/60">Holati</label>
                    <select
                      name="condition"
                      defaultValue={asset.condition}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-brand-primary/20 bg-white font-semibold"
                    >
                      {Object.entries(CONDITION_LABELS).map(([k, v]) => (
                        <option key={k} value={k}>
                          {v}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="md:col-span-2 flex items-end justify-end">
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl bg-brand-primary text-white text-xs font-bold hover:bg-brand-primaryDark transition"
                    >
                      Yangilash
                    </button>
                  </div>

                  {asset.writeOffNote && (
                    <div className="md:col-span-12 text-xs text-amber-900 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200">
                      Hisobdan chiqarish izohi: {asset.writeOffNote}
                    </div>
                  )}
                </form>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
