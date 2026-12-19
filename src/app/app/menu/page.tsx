import Link from "next/link";
import { UtensilsCrossed, CheckCircle2, AlertCircle, Plus } from "lucide-react";
import { prisma } from "@/lib/db";
import { requireStaffUser } from "@/lib/auth";
import { AccessDeniedCard } from "@/components/AccessDeniedCard";
import { ALLERGEN_LABELS } from "@/lib/format";
import {
  createDishAction,
  updateMenuCellAction,
  togglePublishMenuAction,
} from "@/app/actions";

export default async function WeeklyMenuEditorPage({
  searchParams,
}: {
  searchParams: Promise<{ week?: string }>;
}) {
  const { user, allowed } = await requireStaffUser("menu");
  if (!allowed) return <AccessDeniedCard role={user.role} />;

  const sp = await searchParams;
  const org = user.organization;
  const workingDays: string[] = JSON.parse(org.workingDaysJson || "[]");
  const mealTypes: string[] = JSON.parse(org.mealTypesJson || "[]");

  const [menus, dishes] = await Promise.all([
    prisma.weeklyMenu.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { weekStart: "asc" },
    }),
    prisma.dish.findMany({
      where: { organizationId: user.organizationId },
      orderBy: { name: "asc" },
    }),
  ]);

  const activeMenu =
    menus.find((m) => m.weekStart === sp.week) || menus[0] || null;
  const cells: Record<string, Record<string, string[]>> = activeMenu
    ? JSON.parse(activeMenu.cellsJson || "{}")
    : {};

  const dishMap = new Map(dishes.map((d) => [d.id, d]));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="font-heading text-2xl sm:text-3xl font-black text-brand-text">
            Haftalik taomnoma va Allergenlar
          </h1>
          <p className="text-sm text-brand-text/70">
            Ota-onalar faqat &laquo;E&apos;lon qilingan&raquo; haftalarni ko&apos;radi. Taom tarkibidagi allergenlar bolaning kartasi bilan avtomatik solishtiriladi.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {menus.map((m) => (
            <Link
              key={m.id}
              href={`/app/menu?week=${m.weekStart}`}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                activeMenu?.id === m.id
                  ? "bg-brand-primary text-white border-brand-primary"
                  : "bg-white text-brand-text border-brand-primary/15"
              }`}
            >
              {m.title.split("(")[0]}
            </Link>
          ))}

          {activeMenu && (
            <form action={togglePublishMenuAction}>
              <input type="hidden" name="menuId" value={activeMenu.id} />
              <button
                type="submit"
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-extrabold transition ${
                  activeMenu.isPublished
                    ? "bg-emerald-100 text-emerald-900 border border-emerald-300"
                    : "bg-brand-orange text-white"
                }`}
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {activeMenu.isPublished
                    ? "Ota-onalarga e'lon qilingan ✓"
                    : "Haftani e'lon qilish"}
                </span>
              </button>
            </form>
          )}
        </div>
      </div>

      {/* Menu Grid: Working Days x Meals */}
      {activeMenu && (
        <div className="bg-white rounded-3xl p-5 sm:p-6 border border-brand-primary/15 shadow-sm overflow-x-auto">
          <h2 className="font-heading text-xl font-black mb-4 flex items-center gap-2">
            <UtensilsCrossed className="w-5 h-5 text-brand-primary" />
            <span>{activeMenu.title}</span>
          </h2>

          <table className="w-full text-left text-xs border-collapse min-w-[780px]">
            <thead>
              <tr className="border-b border-brand-primary/15 text-brand-primary">
                <th className="py-3 pr-3 w-32 font-extrabold">Kun / Mahal</th>
                {mealTypes.map((mt) => (
                  <th key={mt} className="py-3 px-2 font-extrabold">
                    {mt}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-brand-bg">
              {workingDays.map((day) => (
                <tr key={day} className="align-top">
                  <td className="py-3.5 pr-3 font-heading font-black text-sm text-brand-text">
                    {day}
                  </td>
                  {mealTypes.map((mt) => {
                    const currentDishIds = cells[day]?.[mt] || [];
                    const selectedDish = currentDishIds[0]
                      ? dishMap.get(currentDishIds[0])
                      : null;
                    const allergens: string[] = selectedDish
                      ? JSON.parse(selectedDish.allergensJson || "[]")
                      : [];

                    return (
                      <td key={mt} className="py-3 px-2">
                        <div className="p-3 rounded-2xl bg-brand-bg/70 border border-brand-primary/10 space-y-2">
                          {selectedDish ? (
                            <>
                              <div className="font-bold text-brand-text leading-snug">
                                {selectedDish.name}
                              </div>
                              {allergens.length > 0 && (
                                <div className="flex flex-wrap gap-1">
                                  {allergens.map((alg) => (
                                    <span
                                      key={alg}
                                      className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-100 text-amber-950 text-[10px] font-bold"
                                    >
                                      <AlertCircle className="w-2.5 h-2.5" />
                                      {ALLERGEN_LABELS[alg]?.split(" ")[0] || alg}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="text-brand-text/45 italic">Tanlanmagan</div>
                          )}

                          <form action={updateMenuCellAction} className="flex gap-1 pt-1">
                            <input type="hidden" name="menuId" value={activeMenu.id} />
                            <input type="hidden" name="day" value={day} />
                            <input type="hidden" name="mealType" value={mt} />
                            <select
                              name="dishId"
                              defaultValue={selectedDish?.id || ""}
                              className="w-full px-2 py-1 rounded-lg bg-white border border-brand-primary/15 text-[11px]"
                            >
                              <option value="">— Taom tanlash —</option>
                              {dishes.map((d) => (
                                <option key={d.id} value={d.id}>
                                  {d.name}
                                </option>
                              ))}
                            </select>
                            <button
                              type="submit"
                              className="px-2 py-1 rounded-lg bg-brand-primary text-white font-bold text-[10px]"
                            >
                              OK
                            </button>
                          </form>
                        </div>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Dish Library Addition */}
      <form
        action={createDishAction}
        className="bg-white rounded-3xl p-6 border border-brand-primary/15 shadow-sm space-y-4"
      >
        <div className="font-heading text-lg font-black flex items-center gap-2">
          <Plus className="w-5 h-5 text-brand-primary" />
          <span>Taomlar kutubxonasiga yangi taom qo&apos;shish ({dishes.length} ta taom)</span>
        </div>
        <div className="grid sm:grid-cols-3 gap-3 text-sm">
          <input
            name="name"
            required
            placeholder="Taom nomi (masalan: Qovoqli manti)"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
          <select
            name="mealType"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg font-semibold"
          >
            {mealTypes.map((mt) => (
              <option key={mt} value={mt}>
                {mt}
              </option>
            ))}
          </select>
          <input
            name="description"
            placeholder="Qisqa tavsif"
            className="px-3.5 py-2.5 rounded-xl border border-brand-primary/20 bg-brand-bg"
          />
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-2 text-xs">
            <span className="font-bold py-1">Allergenlar:</span>
            {Object.entries(ALLERGEN_LABELS).map(([k, v]) => (
              <label
                key={k}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-brand-bg"
              >
                <input type="checkbox" name="allergens" value={k} />
                <span>{v}</span>
              </label>
            ))}
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 rounded-xl bg-brand-primary text-white text-sm font-bold hover:bg-brand-primaryDark transition"
          >
            Taomni kutubxonaga qo&apos;shish
          </button>
        </div>
      </form>
    </div>
  );
}
